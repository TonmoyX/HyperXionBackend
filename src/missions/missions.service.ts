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
import { missionPublishedNow, publishedNow, toDate } from '../common/utils/dates';
import { canTransition, statusSideEffects } from './mission-status';
import { AttachMissionMediaDto, CreateMissionDto, MissionAdminQueryDto, MissionPublicQueryDto, UpdateMissionDto } from './dto/mission.dto';

const mediaInclude = { media: { include: { mediaAsset: true }, orderBy: [{ role: 'asc' as const }, { sortOrder: 'asc' as const }] } };
type MissionWithMedia = Prisma.MissionGetPayload<{ include: typeof mediaInclude }>;

export function missionIsPublic(m: { publishingStatus: string; publishedAt: Date | null } | null | undefined) {
  return !!m && m.publishingStatus === 'published' && (!m.publishedAt || m.publishedAt <= new Date());
}

@Injectable()
export class MissionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly cache: CacheService,
    private readonly events: ContentEventsService,
    private readonly media: MediaService,
  ) {}

  // ── Admin ────────────────────────────────────────────────

  async adminList(q: MissionAdminQueryDto) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const where: Prisma.MissionWhereInput = {
      ...(q.status && { publishingStatus: q.status }),
      ...(q.operationalStatus && { operationalStatus: q.operationalStatus }),
      ...(q.category && { category: q.category }),
      ...(q.q && {
        OR: [
          { title: { contains: q.q, mode: 'insensitive' } },
          { missionCode: { contains: q.q, mode: 'insensitive' } },
          { destination: { contains: q.q, mode: 'insensitive' } },
        ],
      }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.mission.findMany({
        where,
        skip,
        take,
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
        include: { ...mediaInclude, _count: { select: { updates: true, roadmap: true, milestones: true } } },
      }),
      this.prisma.mission.count({ where }),
    ]);
    return new Paginated(items.map((m) => this.presentAdmin(m)), total, page, limit);
  }

  async categories() {
    const rows = await this.prisma.mission.findMany({ where: { category: { not: null } }, distinct: ['category'], select: { category: true }, orderBy: { category: 'asc' } });
    return rows.map((r) => r.category);
  }

  async adminGet(id: string) {
    const m = await this.prisma.mission.findUnique({ where: { id }, include: { ...mediaInclude, _count: { select: { updates: true, roadmap: true, milestones: true } } } });
    if (!m) throw AppError.notFound('Mission');
    return this.presentAdmin(m);
  }

  async findOrThrow(id: string) {
    const m = await this.prisma.mission.findUnique({ where: { id } });
    if (!m) throw AppError.notFound('Mission');
    return m;
  }

  async create(dto: CreateMissionDto, userId: string) {
    const created = await this.prisma.$transaction(async (tx) => {
      const m = await tx.mission.create({
        data: {
          ...this.toData(dto),
          missionCode: dto.missionCode,
          title: dto.title,
          slug: dto.slug ?? slugify(dto.title),
          publishingStatus: 'draft',
          ...(dto.operationalStatus === 'completed' ? statusSideEffects('completed', { completionDate: toDate(dto.completionDate) ?? null, progressPercent: dto.progressPercent ?? 0 }) : {}),
          createdBy: userId,
          updatedBy: userId,
        } as Prisma.MissionUncheckedCreateInput,
      });
      await this.audit.record({ action: 'mission.created', entityType: 'mission', entityId: m.id, after: m }, tx);
      return m;
    });
    return this.adminGet(created.id);
  }

  async update(id: string, dto: UpdateMissionDto, userId: string) {
    const before = await this.findOrThrow(id);
    let effects = {};
    if (dto.operationalStatus && dto.operationalStatus !== before.operationalStatus) {
      if (!canTransition(before.operationalStatus, dto.operationalStatus)) {
        throw AppError.invalidState(`Mission status cannot change from ${before.operationalStatus} to ${dto.operationalStatus}.`);
      }
      effects = statusSideEffects(dto.operationalStatus, before);
    }
    const after = await this.prisma.$transaction(async (tx) => {
      const m = await tx.mission.update({ where: { id }, data: { ...this.toData(dto), ...effects, updatedBy: userId } as Prisma.MissionUncheckedUpdateInput });
      await this.audit.record({ action: 'mission.updated', entityType: 'mission', entityId: id, before, after: m }, tx);
      if (before.operationalStatus !== m.operationalStatus) {
        await this.audit.record({ action: 'mission.status_changed', entityType: 'mission', entityId: id, before: { operationalStatus: before.operationalStatus }, after: { operationalStatus: m.operationalStatus } }, tx);
      }
      return m;
    });
    await this.events.changed({ domain: 'missions', wasPublic: missionIsPublic(before), isPublic: missionIsPublic(after), slug: after.slug, extraTags: before.slug !== after.slug ? [`missions:${before.slug}`] : [] });
    return this.adminGet(id);
  }

  async setPublishing(id: string, userId: string, status: 'published' | 'archived' | 'draft', at?: Date) {
    const before = await this.findOrThrow(id);
    if (status === 'published' && !before.summary) throw AppError.validation('Add a summary before publishing.', ['summary']);
    const after = await this.prisma.$transaction(async (tx) => {
      const m = await tx.mission.update({
        where: { id },
        data: { publishingStatus: status, ...(status === 'published' && { publishedAt: at ?? before.publishedAt ?? new Date() }), updatedBy: userId },
      });
      await this.audit.record({ action: `mission.${status === 'draft' ? 'unpublished' : status}`, entityType: 'mission', entityId: id, before: { publishingStatus: before.publishingStatus }, after: { publishingStatus: m.publishingStatus, publishedAt: m.publishedAt } }, tx);
      return m;
    });
    await this.events.changed({ domain: 'missions', wasPublic: missionIsPublic(before), isPublic: missionIsPublic(after), slug: after.slug });
    return this.adminGet(id);
  }

  async attachMedia(id: string, dto: AttachMissionMediaDto) {
    const mission = await this.findOrThrow(id);
    const asset = await this.media.assertAttachable(dto.mediaAssetId);
    await this.prisma.$transaction(async (tx) => {
      if (dto.role !== 'gallery') await tx.missionMedia.deleteMany({ where: { missionId: id, role: dto.role } });
      const link = await tx.missionMedia.create({ data: { missionId: id, mediaAssetId: asset.id, role: dto.role, caption: dto.caption ?? asset.caption, sortOrder: dto.sortOrder ?? 0 } });
      await this.audit.record({ action: 'mission.media_attached', entityType: 'mission', entityId: id, after: link }, tx);
    });
    await this.events.changed({ domain: 'missions', wasPublic: missionIsPublic(mission), isPublic: missionIsPublic(mission), slug: mission.slug });
    return this.adminGet(id);
  }

  async detachMedia(id: string, linkOrMediaId: string) {
    const mission = await this.findOrThrow(id);
    const removed = await this.prisma.$transaction(async (tx) => {
      const links = await tx.missionMedia.findMany({ where: { missionId: id, OR: [{ id: linkOrMediaId }, { mediaAssetId: linkOrMediaId }] } });
      if (!links.length) throw AppError.notFound('Media attachment');
      await tx.missionMedia.deleteMany({ where: { id: { in: links.map((l) => l.id) } } });
      await this.audit.record({ action: 'mission.media_detached', entityType: 'mission', entityId: id, before: links }, tx);
      return links.length;
    });
    await this.events.changed({ domain: 'missions', wasPublic: missionIsPublic(mission), isPublic: missionIsPublic(mission), slug: mission.slug });
    return { removed };
  }

  // ── Public ───────────────────────────────────────────────

  async publicList(q: MissionPublicQueryDto) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const result = await this.cache.wrap(`public:missions:list:${JSON.stringify({ ...q, page, limit })}`, 120, async () => {
      const where: Prisma.MissionWhereInput = {
        ...missionPublishedNow(),
        ...(q.status && { operationalStatus: q.status }),
        ...(q.missionType && { missionType: q.missionType }),
        ...(q.category && { category: q.category }),
        ...(q.featured !== undefined && { isFeatured: q.featured }),
        ...(q.q && { OR: [{ title: { contains: q.q, mode: 'insensitive' } }, { destination: { contains: q.q, mode: 'insensitive' } }] }),
      };
      const [items, total] = await this.prisma.$transaction([
        this.prisma.mission.findMany({ where, skip, take, orderBy: [{ sortOrder: 'asc' }, { launchDate: 'desc' }], include: mediaInclude }),
        this.prisma.mission.count({ where }),
      ]);
      return { items: items.map((m) => this.presentCard(m)), total };
    });
    return new Paginated(result.items, result.total, page, limit);
  }

  async publicBySlug(slug: string) {
    const m = await this.prisma.mission.findFirst({ where: { slug, ...missionPublishedNow() }, include: mediaInclude });
    if (!m) throw AppError.notFound('Mission');
    return m;
  }

  async publicGet(slug: string) {
    return this.cache.wrap(`public:missions:detail:${slug}`, 120, async () => {
      const m = await this.publicBySlug(slug);
      const [updates, roadmap, milestones, articles] = await Promise.all([
        this.prisma.missionUpdate.findMany({ where: { missionId: m.id, ...publishedNow() }, orderBy: [{ eventDate: 'desc' }, { publishedAt: 'desc' }], take: 5 }),
        this.prisma.roadmapItem.findMany({ where: { missionId: m.id, isPublic: true }, orderBy: [{ sortOrder: 'asc' }, { targetDate: 'asc' }] }),
        this.prisma.missionMilestone.findMany({ where: { missionId: m.id, isPublic: true }, orderBy: [{ sortOrder: 'asc' }, { targetDate: 'asc' }] }),
        this.prisma.article.findMany({
          where: { ...publishedNow(), OR: [{ tags: { has: m.slug } }, ...(m.destination ? [{ tags: { has: slugify(m.destination) } }] : [])] },
          select: { slug: true, title: true, summary: true, kind: true },
          take: 6,
        }),
      ]);
      return { ...this.presentDetail(m), latestUpdates: updates.map(publicUpdate), roadmap, milestones, relatedArticles: articles };
    });
  }

  // ── Mapping ──────────────────────────────────────────────

  private toData(dto: UpdateMissionDto): Record<string, unknown> {
    const d: Record<string, unknown> = { ...dto };
    if (dto.descriptionMd !== undefined) d.descriptionMd = cleanMarkdown(dto.descriptionMd);
    for (const k of ['plannedStartDate', 'launchDate', 'targetCompletionDate', 'completionDate'] as const) {
      if (dto[k] !== undefined) d[k] = toDate(dto[k]);
    }
    if (dto.objectives !== undefined) d.objectives = dto.objectives as Prisma.InputJsonValue;
    return d;
  }

  private mediaParts(m: MissionWithMedia) {
    const asItem = (x: MissionWithMedia['media'][number]) => {
      const p = presentMedia(x.mediaAsset);
      return p ? { ...p, linkId: x.id, role: x.role, caption: x.caption ?? p.caption } : null;
    };
    const cover = m.media.find((x) => x.role === 'cover');
    const thumb = m.media.find((x) => x.role === 'thumbnail');
    return {
      coverImage: cover ? asItem(cover) : null,
      thumbnail: thumb ? asItem(thumb) : cover ? asItem(cover) : null,
      gallery: m.media.filter((x) => x.role === 'gallery').map(asItem).filter(Boolean),
    };
  }

  private presentCard(m: MissionWithMedia) {
    const { coverImage, thumbnail } = this.mediaParts(m);
    return {
      id: m.id,
      slug: m.slug,
      missionCode: m.missionCode,
      title: m.title,
      missionType: m.missionType,
      organization: m.organization,
      category: m.category,
      destination: m.destination,
      summary: m.summary,
      operationalStatus: m.operationalStatus,
      progressPercent: m.progressPercent,
      launchDate: m.launchDate,
      targetCompletionDate: m.targetCompletionDate,
      isFeatured: m.isFeatured,
      thumbnail,
      coverImage,
    };
  }

  private presentDetail(m: MissionWithMedia) {
    const { createdBy, updatedBy, media, publishingStatus, ...rest } = m;
    void createdBy;
    void updatedBy;
    void media;
    void publishingStatus;
    return { ...rest, ...this.mediaParts(m) };
  }

  private presentAdmin(m: MissionWithMedia & Record<string, unknown>) {
    return { ...m, ...this.mediaParts(m), media: m.media.map((x) => ({ ...x, mediaAsset: this.media.toAdmin(x.mediaAsset) })) };
  }
}

export function publicUpdate(u: { id: string; title: string; summary: string | null; contentMd: string | null; updateType: string; eventDate: Date | null; publishedAt: Date | null }) {
  return { id: u.id, title: u.title, summary: u.summary, contentMd: u.contentMd, updateType: u.updateType, eventDate: u.eventDate, publishedAt: u.publishedAt };
}
