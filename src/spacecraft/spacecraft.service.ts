import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit-logs/audit.service';
import { CacheService } from '../cache/cache.service';
import { ContentEventsService } from '../cache/content-events.service';
import { MediaService } from '../media/media.service';
import { presentMedia } from '../media/media.presenter';
import { AppError } from '../common/http/app-error';
import { Paginated, pageArgs } from '../common/http/paginated';
import { slugify } from '../common/utils/slug';
import { cleanMarkdown } from '../common/utils/markdown';
import { publishedNow, toDate } from '../common/utils/dates';
import { isPublic, publishData } from '../common/utils/publishing';
import { missionIsPublic } from '../missions/missions.service';
import { AttachSpacecraftMediaDto, CreateSpacecraftDto, SpacecraftAdminQueryDto, SpacecraftPublicQueryDto, UpdateSpacecraftDto } from './dto/spacecraft.dto';

const mediaInclude = { media: { include: { mediaAsset: true }, orderBy: [{ role: 'asc' as const }, { sortOrder: 'asc' as const }] } };
type CraftWithMedia = Prisma.SpacecraftGetPayload<{ include: typeof mediaInclude }>;

/** Spacecraft catalogue: probes, orbiters, rovers, telescopes and stations. */
@Injectable()
export class SpacecraftService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly cache: CacheService,
    private readonly events: ContentEventsService,
    private readonly media: MediaService,
  ) {}

  // ── Admin ────────────────────────────────────────────────

  async adminList(q: SpacecraftAdminQueryDto) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const where: Prisma.SpacecraftWhereInput = {
      ...(q.status && { status: q.status }),
      ...(q.spacecraftType && { spacecraftType: q.spacecraftType }),
      ...(q.q && { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { operator: { contains: q.q, mode: 'insensitive' } }, { slug: { contains: q.q, mode: 'insensitive' } }] }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.spacecraft.findMany({ where, skip, take, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], include: { ...mediaInclude, mission: { select: { id: true, title: true } } } }),
      this.prisma.spacecraft.count({ where }),
    ]);
    return new Paginated(items.map((c) => this.presentAdmin(c)), total, page, limit);
  }

  async adminGet(id: string) {
    const c = await this.prisma.spacecraft.findUnique({ where: { id }, include: { ...mediaInclude, mission: { select: { id: true, title: true, slug: true } } } });
    if (!c) throw AppError.notFound('Spacecraft');
    return this.presentAdmin(c);
  }

  private async findOrThrow(id: string) {
    const c = await this.prisma.spacecraft.findUnique({ where: { id } });
    if (!c) throw AppError.notFound('Spacecraft');
    return c;
  }

  async create(dto: CreateSpacecraftDto, userId: string) {
    if (dto.missionId) await this.assertMission(dto.missionId);
    const created = await this.prisma.$transaction(async (tx) => {
      const c = await tx.spacecraft.create({
        data: { ...this.toData(dto), name: dto.name, slug: dto.slug ?? slugify(dto.name), status: 'draft', createdBy: userId, updatedBy: userId } as Prisma.SpacecraftUncheckedCreateInput,
      });
      await this.audit.record({ action: 'spacecraft.created', entityType: 'spacecraft', entityId: c.id, after: c }, tx);
      return c;
    });
    return this.adminGet(created.id);
  }

  async update(id: string, dto: UpdateSpacecraftDto, userId: string) {
    const before = await this.findOrThrow(id);
    if (dto.missionId) await this.assertMission(dto.missionId);
    const after = await this.prisma.$transaction(async (tx) => {
      const c = await tx.spacecraft.update({ where: { id }, data: { ...this.toData(dto), updatedBy: userId } as Prisma.SpacecraftUncheckedUpdateInput });
      await this.audit.record({ action: 'spacecraft.updated', entityType: 'spacecraft', entityId: id, before, after: c }, tx);
      return c;
    });
    await this.events.changed({ domain: 'spacecraft', wasPublic: isPublic(before), isPublic: isPublic(after), slug: after.slug, extraTags: before.slug !== after.slug ? [`spacecraft:${before.slug}`] : [] });
    return this.adminGet(id);
  }

  async setStatus(id: string, userId: string, status: 'published' | 'draft' | 'archived', at?: Date) {
    const before = await this.findOrThrow(id);
    if (status === 'published' && !before.shortDescription) throw AppError.validation('Add a short description before publishing.', ['shortDescription']);
    const after = await this.prisma.$transaction(async (tx) => {
      const c = await tx.spacecraft.update({ where: { id }, data: { ...(status === 'published' ? publishData(before, at) : { status }), updatedBy: userId } });
      await this.audit.record({ action: `spacecraft.${status === 'draft' ? 'unpublished' : status}`, entityType: 'spacecraft', entityId: id, before: { status: before.status }, after: { status: c.status, publishedAt: c.publishedAt } }, tx);
      return c;
    });
    await this.events.changed({ domain: 'spacecraft', wasPublic: isPublic(before), isPublic: isPublic(after), slug: after.slug });
    return this.adminGet(id);
  }

  async attachMedia(id: string, dto: AttachSpacecraftMediaDto) {
    const craft = await this.findOrThrow(id);
    const asset = await this.media.assertAttachable(dto.mediaAssetId);
    await this.prisma.$transaction(async (tx) => {
      if (dto.role !== 'gallery') await tx.spacecraftMedia.deleteMany({ where: { spacecraftId: id, role: dto.role } });
      const link = await tx.spacecraftMedia.create({ data: { spacecraftId: id, mediaAssetId: asset.id, role: dto.role, caption: dto.caption ?? asset.caption, sortOrder: dto.sortOrder ?? 0 } });
      await this.audit.record({ action: 'spacecraft.media_attached', entityType: 'spacecraft', entityId: id, after: link }, tx);
    });
    await this.events.changed({ domain: 'spacecraft', wasPublic: isPublic(craft), isPublic: isPublic(craft), slug: craft.slug });
    return this.adminGet(id);
  }

  async detachMedia(id: string, linkOrMediaId: string) {
    const craft = await this.findOrThrow(id);
    const removed = await this.prisma.$transaction(async (tx) => {
      const links = await tx.spacecraftMedia.findMany({ where: { spacecraftId: id, OR: [{ id: linkOrMediaId }, { mediaAssetId: linkOrMediaId }] } });
      if (!links.length) throw AppError.notFound('Media attachment');
      await tx.spacecraftMedia.deleteMany({ where: { id: { in: links.map((l) => l.id) } } });
      await this.audit.record({ action: 'spacecraft.media_detached', entityType: 'spacecraft', entityId: id, before: links }, tx);
      return links.length;
    });
    await this.events.changed({ domain: 'spacecraft', wasPublic: isPublic(craft), isPublic: isPublic(craft), slug: craft.slug });
    return { removed };
  }

  // ── Public ───────────────────────────────────────────────

  async publicList(q: SpacecraftPublicQueryDto) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const r = await this.cache.wrap(`public:spacecraft:list:${JSON.stringify({ ...q, page, limit })}`, 120, async () => {
      const where: Prisma.SpacecraftWhereInput = {
        ...publishedNow(),
        ...(q.type && { spacecraftType: q.type }),
        ...(q.status && { missionStatus: q.status }),
        ...(q.featured !== undefined && { isFeatured: q.featured }),
        ...(q.q && { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { operator: { contains: q.q, mode: 'insensitive' } }] }),
      };
      const [items, total] = await this.prisma.$transaction([
        this.prisma.spacecraft.findMany({ where, skip, take, orderBy: [{ sortOrder: 'asc' }, { launchDate: 'desc' }], include: mediaInclude }),
        this.prisma.spacecraft.count({ where }),
      ]);
      return { items: items.map((c) => this.presentCard(c)), total };
    });
    return new Paginated(r.items, r.total, page, limit);
  }

  async publicGet(slug: string) {
    return this.cache.wrap(`public:spacecraft:detail:${slug}`, 120, async () => {
      const c = await this.prisma.spacecraft.findFirst({ where: { slug, ...publishedNow() }, include: { ...mediaInclude, mission: true } });
      if (!c) throw AppError.notFound('Spacecraft');
      const { createdBy, updatedBy, media, mission, ...rest } = c;
      void createdBy;
      void updatedBy;
      void media;
      const related = await this.prisma.spacecraft.findMany({
        where: { ...publishedNow(), id: { not: c.id }, spacecraftType: c.spacecraftType },
        take: 3,
        orderBy: { sortOrder: 'asc' },
        include: mediaInclude,
      });
      return {
        ...rest,
        ...this.mediaParts(c),
        mission: mission && missionIsPublic(mission) ? { slug: mission.slug, title: mission.title, operationalStatus: mission.operationalStatus, progressPercent: mission.progressPercent } : null,
        related: related.map((x) => this.presentCard(x)),
      };
    });
  }

  // ── Mapping ──────────────────────────────────────────────

  private async assertMission(id: string) {
    const m = await this.prisma.mission.findUnique({ where: { id }, select: { id: true } });
    if (!m) throw AppError.validation('Linked mission does not exist.', ['missionId']);
  }

  private toData(dto: UpdateSpacecraftDto): Record<string, unknown> {
    const d: Record<string, unknown> = { ...dto };
    if (dto.descriptionMd !== undefined) d.descriptionMd = cleanMarkdown(dto.descriptionMd);
    for (const k of ['launchDate', 'endDate'] as const) if (dto[k] !== undefined) d[k] = toDate(dto[k]);
    for (const k of ['specs', 'interestingFacts', 'scientificSources'] as const) if (dto[k] !== undefined) d[k] = dto[k] as unknown as Prisma.InputJsonValue;
    return d;
  }

  private mediaParts(c: CraftWithMedia) {
    const asItem = (x: CraftWithMedia['media'][number]) => {
      const p = presentMedia(x.mediaAsset);
      return p ? { ...p, linkId: x.id, role: x.role, caption: x.caption ?? p.caption } : null;
    };
    const cover = c.media.find((x) => x.role === 'cover');
    const thumb = c.media.find((x) => x.role === 'thumbnail');
    return {
      coverImage: cover ? asItem(cover) : null,
      thumbnail: thumb ? asItem(thumb) : cover ? asItem(cover) : null,
      gallery: c.media.filter((x) => x.role === 'gallery').map(asItem).filter(Boolean),
    };
  }

  private presentCard(c: CraftWithMedia) {
    const { coverImage, thumbnail } = this.mediaParts(c);
    return {
      id: c.id,
      slug: c.slug,
      name: c.name,
      spacecraftType: c.spacecraftType,
      operator: c.operator,
      missionStatus: c.missionStatus,
      destination: c.destination,
      shortDescription: c.shortDescription,
      launchDate: c.launchDate,
      isFeatured: c.isFeatured,
      thumbnail,
      coverImage,
    };
  }

  private presentAdmin(c: CraftWithMedia & Record<string, unknown>) {
    return { ...c, ...this.mediaParts(c), media: c.media.map((x) => ({ ...x, mediaAsset: this.media.toAdmin(x.mediaAsset) })) };
  }
}

