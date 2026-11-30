import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit-logs/audit.service';
import { CacheService } from '../cache/cache.service';
import { ContentEventsService } from '../cache/content-events.service';
import { MissionsService, missionIsPublic, publicUpdate } from '../missions/missions.service';
import { AppError } from '../common/http/app-error';
import { Paginated, pageArgs } from '../common/http/paginated';
import { cleanMarkdown } from '../common/utils/markdown';
import { missionPublishedNow, publishedNow, toDate } from '../common/utils/dates';
import { isPublic } from '../common/utils/publishing';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { CreateMissionUpdateDto, MissionUpdateAdminQueryDto, UpdateMissionUpdateDto } from './dto/mission-update.dto';

@Injectable()
export class MissionUpdatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly cache: CacheService,
    private readonly events: ContentEventsService,
    private readonly missions: MissionsService,
  ) {}

  async adminListForMission(missionId: string, q: MissionUpdateAdminQueryDto) {
    await this.missions.findOrThrow(missionId);
    return this.adminList({ ...q }, missionId);
  }

  async adminList(q: MissionUpdateAdminQueryDto, missionId?: string) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const where: Prisma.MissionUpdateWhereInput = {
      ...(missionId && { missionId }),
      ...(q.status && { status: q.status }),
      ...(q.q && { title: { contains: q.q, mode: 'insensitive' } }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.missionUpdate.findMany({
        where,
        skip,
        take,
        orderBy: [{ eventDate: 'desc' }, { createdAt: 'desc' }],
        include: { mission: { select: { id: true, title: true, slug: true } }, author: { select: { id: true, displayName: true } } },
      }),
      this.prisma.missionUpdate.count({ where }),
    ]);
    return new Paginated(items, total, page, limit);
  }

  async adminGet(id: string) {
    const u = await this.prisma.missionUpdate.findUnique({ where: { id }, include: { mission: { select: { id: true, title: true, slug: true } } } });
    if (!u) throw AppError.notFound('Mission update');
    return u;
  }

  async create(missionId: string, dto: CreateMissionUpdateDto, userId: string) {
    await this.missions.findOrThrow(missionId);
    return this.prisma.$transaction(async (tx) => {
      const u = await tx.missionUpdate.create({
        data: { missionId, title: dto.title, summary: dto.summary, contentMd: cleanMarkdown(dto.contentMd), updateType: dto.updateType, eventDate: toDate(dto.eventDate) ?? new Date(), status: 'draft', authorId: userId },
      });
      await this.audit.record({ action: 'mission_update.created', entityType: 'mission_update', entityId: u.id, after: u }, tx);
      return u;
    });
  }

  async update(id: string, dto: UpdateMissionUpdateDto) {
    const before = await this.adminGet(id);
    const after = await this.prisma.$transaction(async (tx) => {
      const u = await tx.missionUpdate.update({
        where: { id },
        data: { ...dto, ...(dto.contentMd !== undefined && { contentMd: cleanMarkdown(dto.contentMd) }), ...(dto.eventDate !== undefined && { eventDate: toDate(dto.eventDate) }) },
      });
      await this.audit.record({ action: 'mission_update.updated', entityType: 'mission_update', entityId: id, before, after: u }, tx);
      return u;
    });
    await this.notify(before.missionId, isPublic(before), isPublic(after));
    return after;
  }

  async setStatus(id: string, status: 'published' | 'archived' | 'draft', at?: Date) {
    const before = await this.adminGet(id);
    const after = await this.prisma.$transaction(async (tx) => {
      const u = await tx.missionUpdate.update({ where: { id }, data: { status, ...(status === 'published' && { publishedAt: at ?? before.publishedAt ?? new Date() }) } });
      await this.audit.record({ action: `mission_update.${status === 'draft' ? 'unpublished' : status}`, entityType: 'mission_update', entityId: id, before: { status: before.status }, after: { status: u.status, publishedAt: u.publishedAt } }, tx);
      return u;
    });
    await this.notify(before.missionId, isPublic(before), isPublic(after));
    return after;
  }

  private async notify(missionId: string, wasPublic: boolean, nowPublic: boolean) {
    const mission = await this.prisma.mission.findUnique({ where: { id: missionId } });
    if (!missionIsPublic(mission)) return;
    await this.cache.invalidate('public:mission-updates');
    await this.events.changed({ domain: 'missions', wasPublic, isPublic: nowPublic, slug: mission!.slug, extraTags: ['mission-updates'] });
  }

  // ── Public ───────────────────────────────────────────────

  async publicForMission(slug: string, q: ListQueryDto) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const r = await this.cache.wrap(`public:mission-updates:${slug}:${page}:${limit}`, 120, async () => {
      const mission = await this.missions.publicBySlug(slug);
      const where = { missionId: mission.id, ...publishedNow() };
      const [items, total] = await this.prisma.$transaction([
        this.prisma.missionUpdate.findMany({ where, skip, take, orderBy: [{ eventDate: 'desc' }, { publishedAt: 'desc' }] }),
        this.prisma.missionUpdate.count({ where }),
      ]);
      return { items: items.map(publicUpdate), total, mission: { slug: mission.slug, title: mission.title } };
    });
    return new Paginated(r.items.map((i) => ({ ...i, mission: r.mission })), r.total, page, limit);
  }

  /** Latest published updates across all published missions (homepage feed). */
  async latest(limit = 6) {
    const take = Math.min(20, Math.max(1, limit));
    return this.cache.wrap(`public:mission-updates:latest:${take}`, 120, async () => {
      const items = await this.prisma.missionUpdate.findMany({
        where: { ...publishedNow(), mission: missionPublishedNow() },
        orderBy: [{ eventDate: 'desc' }, { publishedAt: 'desc' }],
        take,
        include: { mission: { select: { slug: true, title: true } } },
      });
      return items.map((u) => ({ ...publicUpdate(u), mission: u.mission }));
    });
  }
}
