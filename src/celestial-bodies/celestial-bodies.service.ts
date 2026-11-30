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
import { missionPublishedNow, publishedNow } from '../common/utils/dates';
import { isPublic, publishData } from '../common/utils/publishing';
import {
  AttachBodyMediaDto,
  BodyAdminQueryDto,
  BodyPublicQueryDto,
  CreateCelestialBodyDto,
  UpdateCelestialBodyDto,
} from './dto/celestial-body.dto';

const mediaInclude = { media: { include: { mediaAsset: true }, orderBy: [{ role: 'asc' as const }, { sortOrder: 'asc' as const }] } };

type BodyWithMedia = Prisma.CelestialBodyGetPayload<{ include: typeof mediaInclude }>;

@Injectable()
export class CelestialBodiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly cache: CacheService,
    private readonly events: ContentEventsService,
    private readonly media: MediaService,
  ) {}

  // ── Admin ────────────────────────────────────────────────

  async adminList(q: BodyAdminQueryDto) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const where: Prisma.CelestialBodyWhereInput = {
      ...(q.status && { status: q.status }),
      ...(q.bodyType && { bodyType: q.bodyType }),
      ...(q.solarSystem !== undefined && { isSolarSystem: q.solarSystem }),
      ...(q.q && { OR: [{ name: { contains: q.q, mode: 'insensitive' } }, { slug: { contains: q.q, mode: 'insensitive' } }] }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.celestialBody.findMany({
        where,
        skip,
        take,
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: { parent: { select: { id: true, name: true } }, ...mediaInclude, _count: { select: { children: true } } },
      }),
      this.prisma.celestialBody.count({ where }),
    ]);
    return new Paginated(items.map((b) => this.presentAdmin(b)), total, page, limit);
  }

  async adminGet(id: string) {
    const body = await this.prisma.celestialBody.findUnique({
      where: { id },
      include: { parent: { select: { id: true, name: true, slug: true } }, children: { select: { id: true, name: true, slug: true, status: true } }, ...mediaInclude },
    });
    if (!body) throw AppError.notFound('Celestial body');
    return this.presentAdmin(body);
  }

  async create(dto: CreateCelestialBodyDto, userId: string) {
    const data = this.toData(dto);
    const body = await this.prisma.$transaction(async (tx) => {
      const created = await tx.celestialBody.create({
        data: { ...data, name: dto.name, bodyType: dto.bodyType, slug: dto.slug ?? slugify(dto.name), createdBy: userId, updatedBy: userId, status: 'draft' } as Prisma.CelestialBodyUncheckedCreateInput,
      });
      await this.audit.record({ action: 'celestial_body.created', entityType: 'celestial_body', entityId: created.id, after: created }, tx);
      return created;
    });
    return this.adminGet(body.id);
  }

  async update(id: string, dto: UpdateCelestialBodyDto, userId: string) {
    const before = await this.prisma.celestialBody.findUnique({ where: { id } });
    if (!before) throw AppError.notFound('Celestial body');
    if (dto.parentBodyId) await this.assertValidParent(id, dto.parentBodyId);
    const after = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.celestialBody.update({ where: { id }, data: { ...this.toData(dto), updatedBy: userId } as Prisma.CelestialBodyUncheckedUpdateInput });
      await this.audit.record({ action: 'celestial_body.updated', entityType: 'celestial_body', entityId: id, before, after: updated }, tx);
      return updated;
    });
    await this.events.changed({ domain: 'celestial-bodies', wasPublic: isPublic(before), isPublic: isPublic(after), slug: after.slug, extraTags: before.slug !== after.slug ? [`celestial-bodies:${before.slug}`] : [] });
    return this.adminGet(id);
  }

  async publish(id: string, userId: string, at?: Date) {
    const before = await this.prisma.celestialBody.findUnique({ where: { id } });
    if (!before) throw AppError.notFound('Celestial body');
    const missing = (['shortDescription'] as const).filter((f) => !before[f]);
    if (missing.length) throw AppError.validation('Complete the required fields before publishing.', missing);
    const after = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.celestialBody.update({ where: { id }, data: { ...publishData(before, at), updatedBy: userId } });
      await this.audit.record({ action: 'celestial_body.published', entityType: 'celestial_body', entityId: id, before: { status: before.status, publishedAt: before.publishedAt }, after: { status: updated.status, publishedAt: updated.publishedAt } }, tx);
      return updated;
    });
    await this.events.changed({ domain: 'celestial-bodies', wasPublic: isPublic(before), isPublic: isPublic(after), slug: after.slug });
    return this.adminGet(id);
  }

  async archive(id: string, userId: string) {
    const before = await this.prisma.celestialBody.findUnique({ where: { id } });
    if (!before) throw AppError.notFound('Celestial body');
    const after = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.celestialBody.update({ where: { id }, data: { status: 'archived', updatedBy: userId } });
      await this.audit.record({ action: 'celestial_body.archived', entityType: 'celestial_body', entityId: id, before: { status: before.status }, after: { status: 'archived' } }, tx);
      return updated;
    });
    await this.events.changed({ domain: 'celestial-bodies', wasPublic: isPublic(before), isPublic: false, slug: after.slug });
    return this.adminGet(id);
  }

  async unpublish(id: string, userId: string) {
    const before = await this.prisma.celestialBody.findUnique({ where: { id } });
    if (!before) throw AppError.notFound('Celestial body');
    await this.prisma.$transaction(async (tx) => {
      await tx.celestialBody.update({ where: { id }, data: { status: 'draft', updatedBy: userId } });
      await this.audit.record({ action: 'celestial_body.unpublished', entityType: 'celestial_body', entityId: id, before: { status: before.status }, after: { status: 'draft' } }, tx);
    });
    await this.events.changed({ domain: 'celestial-bodies', wasPublic: isPublic(before), isPublic: false, slug: before.slug });
    return this.adminGet(id);
  }

  async attachMedia(id: string, dto: AttachBodyMediaDto) {
    const body = await this.prisma.celestialBody.findUnique({ where: { id } });
    if (!body) throw AppError.notFound('Celestial body');
    const asset = await this.media.assertAttachable(dto.mediaAssetId, 'image');
    await this.prisma.$transaction(async (tx) => {
      // One cover and one thumbnail per body: replace the existing one for that role.
      if (dto.role !== 'gallery') await tx.bodyMedia.deleteMany({ where: { bodyId: id, role: dto.role } });
      const link = await tx.bodyMedia.create({
        data: {
          bodyId: id,
          mediaAssetId: asset.id,
          role: dto.role,
          altText: dto.altText ?? asset.altText,
          caption: dto.caption ?? asset.caption,
          credit: dto.credit ?? asset.credit,
          sortOrder: dto.sortOrder ?? 0,
        },
      });
      await this.audit.record({ action: 'celestial_body.media_attached', entityType: 'celestial_body', entityId: id, after: link }, tx);
    });
    await this.events.changed({ domain: 'celestial-bodies', wasPublic: isPublic(body), isPublic: isPublic(body), slug: body.slug });
    return this.adminGet(id);
  }

  async detachMedia(id: string, linkOrMediaId: string) {
    const body = await this.prisma.celestialBody.findUnique({ where: { id } });
    if (!body) throw AppError.notFound('Celestial body');
    const removed = await this.prisma.$transaction(async (tx) => {
      const links = await tx.bodyMedia.findMany({ where: { bodyId: id, OR: [{ id: linkOrMediaId }, { mediaAssetId: linkOrMediaId }] } });
      if (!links.length) throw AppError.notFound('Media attachment');
      await tx.bodyMedia.deleteMany({ where: { id: { in: links.map((l) => l.id) } } });
      await this.audit.record({ action: 'celestial_body.media_detached', entityType: 'celestial_body', entityId: id, before: links }, tx);
      return links.length;
    });
    await this.events.changed({ domain: 'celestial-bodies', wasPublic: isPublic(body), isPublic: isPublic(body), slug: body.slug });
    return { removed };
  }

  // ── Public ───────────────────────────────────────────────

  async publicList(q: BodyPublicQueryDto) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const key = `public:celestial-bodies:list:${JSON.stringify({ ...q, page, limit })}`;
    const result = await this.cache.wrap(key, 120, async () => {
      const where: Prisma.CelestialBodyWhereInput = {
        ...publishedNow(),
        ...(q.bodyType && { bodyType: q.bodyType }),
        ...(q.featured !== undefined && { isFeatured: q.featured }),
        ...(q.solarSystem !== undefined && { isSolarSystem: q.solarSystem }),
        ...(q.parent && { parent: { slug: q.parent } }),
        ...(q.q && { name: { contains: q.q, mode: 'insensitive' } }),
      };
      const [items, total] = await this.prisma.$transaction([
        this.prisma.celestialBody.findMany({ where, skip, take, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], include: mediaInclude }),
        this.prisma.celestialBody.count({ where }),
      ]);
      return { items: items.map((b) => this.presentCard(b)), total };
    });
    return new Paginated(result.items, result.total, page, limit);
  }

  async publicGet(slug: string) {
    return this.cache.wrap(`public:celestial-bodies:detail:${slug}`, 120, async () => {
      const body = await this.prisma.celestialBody.findFirst({
        where: { slug, ...publishedNow() },
        include: {
          ...mediaInclude,
          parent: { select: { slug: true, name: true, bodyType: true, status: true, publishedAt: true } },
          children: { where: publishedNow(), orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], include: mediaInclude },
        },
      });
      if (!body) throw AppError.notFound('Celestial body');
      const related = await this.related(body.name, body.slug);
      return {
        ...this.presentDetail(body),
        parent: body.parent && isPublic(body.parent) ? { slug: body.parent.slug, name: body.parent.name, bodyType: body.parent.bodyType } : null,
        children: body.children.map((c) => this.presentCard(c)),
        related,
      };
    });
  }

  /** Solar System overview: the star(s), planets and dwarf planets in display order, plus counts. */
  async solarSystem() {
    return this.cache.wrap('public:solar-system:overview', 120, async () => {
      const bodies = await this.prisma.celestialBody.findMany({
        where: { ...publishedNow(), isSolarSystem: true, bodyType: { in: ['star', 'planet', 'dwarf_planet'] } },
        orderBy: [{ sortOrder: 'asc' }, { meanDistanceFromSunKm: 'asc' }],
        include: { ...mediaInclude, _count: { select: { children: { where: publishedNow() } } } },
      });
      const counts = await this.prisma.celestialBody.groupBy({ by: ['bodyType'], where: { ...publishedNow(), isSolarSystem: true }, _count: { _all: true } });
      return {
        star: bodies.filter((b) => b.bodyType === 'star').map((b) => this.presentCard(b))[0] ?? null,
        planets: bodies.filter((b) => b.bodyType === 'planet').map((b) => ({ ...this.presentCard(b), publishedMoonCount: b._count.children })),
        dwarfPlanets: bodies.filter((b) => b.bodyType === 'dwarf_planet').map((b) => this.presentCard(b)),
        counts: Object.fromEntries(counts.map((c) => [c.bodyType, c._count._all])),
      };
    });
  }

  private async related(name: string, slug: string) {
    const [missions, articles, quizzes] = await Promise.all([
      this.prisma.mission.findMany({
        where: { ...missionPublishedNow(), destination: { contains: name, mode: 'insensitive' } },
        select: { slug: true, title: true, summary: true, operationalStatus: true, missionType: true },
        take: 6,
      }),
      this.prisma.article.findMany({
        where: { ...publishedNow(), OR: [{ tags: { has: slug } }, { title: { contains: name, mode: 'insensitive' } }] },
        select: { slug: true, title: true, summary: true, kind: true },
        take: 6,
        orderBy: { publishedAt: 'desc' },
      }),
      this.prisma.quiz.findMany({
        where: { ...publishedNow(), OR: [{ title: { contains: name, mode: 'insensitive' } }, { summary: { contains: name, mode: 'insensitive' } }] },
        select: { slug: true, title: true, difficulty: true },
        take: 4,
      }),
    ]);
    return { missions, articles, quizzes };
  }

  // ── Mapping ──────────────────────────────────────────────

  private toData(dto: UpdateCelestialBodyDto): Record<string, unknown> {
    const d: Record<string, unknown> = { ...dto };
    if (dto.descriptionMd !== undefined) d.descriptionMd = cleanMarkdown(dto.descriptionMd);
    if (dto.massKg !== undefined) {
      if (dto.massKg !== null && dto.massKg !== '' && !/^\d+(\.\d+)?([eE]\+?\d+)?$/.test(dto.massKg)) throw AppError.validation('massKg must be a positive number.', ['massKg']);
      d.massKg = dto.massKg === '' || dto.massKg === null ? null : new Prisma.Decimal(dto.massKg);
    }
    if (dto.interestingFacts !== undefined) d.interestingFacts = dto.interestingFacts as Prisma.InputJsonValue;
    if (dto.scientificSources !== undefined) d.scientificSources = dto.scientificSources as unknown as Prisma.InputJsonValue;
    return d;
  }

  private async assertValidParent(id: string, parentId: string) {
    if (parentId === id) throw AppError.validation('A body cannot be its own parent.');
    let cursor: string | null = parentId;
    for (let depth = 0; cursor && depth < 10; depth++) {
      if (cursor === id) throw AppError.validation('Parent relationship would create a cycle.');
      const p: { parentBodyId: string | null } | null = await this.prisma.celestialBody.findUnique({ where: { id: cursor }, select: { parentBodyId: true } });
      if (!p) throw AppError.validation('Parent body does not exist.');
      cursor = p.parentBodyId;
    }
  }

  private mediaParts(b: BodyWithMedia) {
    const asItem = (m: BodyWithMedia['media'][number]) => {
      const p = presentMedia(m.mediaAsset);
      return p ? { ...p, linkId: m.id, role: m.role, altText: m.altText ?? p.altText, caption: m.caption ?? p.caption, credit: m.credit ?? p.credit } : null;
    };
    const cover = b.media.find((m) => m.role === 'cover');
    const thumb = b.media.find((m) => m.role === 'thumbnail');
    return {
      coverImage: cover ? asItem(cover) : null,
      thumbnail: thumb ? asItem(thumb) : cover ? asItem(cover) : null,
      gallery: b.media.filter((m) => m.role === 'gallery').map(asItem).filter(Boolean),
    };
  }

  private presentCard(b: BodyWithMedia) {
    const { coverImage, thumbnail } = this.mediaParts(b);
    return {
      id: b.id,
      slug: b.slug,
      name: b.name,
      bodyType: b.bodyType,
      shortDescription: b.shortDescription,
      diameterKm: b.diameterKm,
      meanDistanceFromSunKm: b.meanDistanceFromSunKm,
      numberOfMoons: b.numberOfMoons,
      massKg: b.massKg,
      orbitalPeriodDays: b.orbitalPeriodDays,
      isSolarSystem: b.isSolarSystem,
      distanceFromEarthLy: b.distanceFromEarthLy,
      diameterLy: b.diameterLy,
      classification: b.classification,
      constellation: b.constellation,
      spectralType: b.spectralType,
      isFeatured: b.isFeatured,
      sortOrder: b.sortOrder,
      thumbnail,
      coverImage,
    };
  }

  private presentDetail(b: BodyWithMedia) {
    const { createdBy, updatedBy, media, ...rest } = b;
    void createdBy;
    void updatedBy;
    void media;
    return { ...rest, ...this.mediaParts(b) };
  }

  private presentAdmin(b: BodyWithMedia & Record<string, unknown>) {
    return { ...b, ...this.mediaParts(b), media: b.media.map((m) => ({ ...m, mediaAsset: this.media.toAdmin(m.mediaAsset) })) };
  }
}
