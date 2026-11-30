import { Injectable } from '@nestjs/common';
import { Prisma, RoadmapStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit-logs/audit.service';
import { CacheService } from '../cache/cache.service';
import { ContentEventsService } from '../cache/content-events.service';
import { MissionsService, missionIsPublic } from '../missions/missions.service';
import { AppError } from '../common/http/app-error';
import { cleanMarkdown } from '../common/utils/markdown';
import { missionPublishedNow, toDate } from '../common/utils/dates';
import { CreateMilestoneDto, CreateRoadmapItemDto, UpdateMilestoneDto, UpdateRoadmapItemDto } from './dto/roadmap.dto';

/** Completion stamps completedAt (and 100% for roadmap items); leaving completion clears it. */
function completionEffects(status: RoadmapStatus | undefined, prev: { status: RoadmapStatus; completedAt: Date | null } | null, withProgress: boolean) {
  if (!status) return {};
  if (status === 'completed') return { completedAt: prev?.completedAt ?? new Date(), ...(withProgress && { progressPercent: 100 }) };
  if (prev?.status === 'completed') return { completedAt: null };
  return {};
}

/** Roadmap items and mission milestones share visibility and invalidation rules. */
@Injectable()
export class RoadmapsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly cache: CacheService,
    private readonly events: ContentEventsService,
    private readonly missions: MissionsService,
  ) {}

  // ── Roadmap items ────────────────────────────────────────

  async listRoadmap(missionId: string) {
    await this.missions.findOrThrow(missionId);
    return this.prisma.roadmapItem.findMany({ where: { missionId }, orderBy: [{ sortOrder: 'asc' }, { targetDate: 'asc' }] });
  }

  async createRoadmap(missionId: string, dto: CreateRoadmapItemDto) {
    const mission = await this.missions.findOrThrow(missionId);
    const item = await this.prisma.$transaction(async (tx) => {
      const created = await tx.roadmapItem.create({
        data: { ...this.roadmapData(dto), missionId, title: dto.title, ...completionEffects(dto.status, null, true) } as Prisma.RoadmapItemUncheckedCreateInput,
      });
      await this.audit.record({ action: 'roadmap_item.created', entityType: 'roadmap_item', entityId: created.id, after: created }, tx);
      return created;
    });
    await this.notify(mission, item.isPublic);
    return item;
  }

  async updateRoadmap(id: string, dto: UpdateRoadmapItemDto) {
    const before = await this.prisma.roadmapItem.findUnique({ where: { id }, include: { mission: true } });
    if (!before) throw AppError.notFound('Roadmap item');
    const after = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.roadmapItem.update({ where: { id }, data: { ...this.roadmapData(dto), ...completionEffects(dto.status, before, true) } });
      const { mission, ...plain } = before;
      void mission;
      await this.audit.record({ action: 'roadmap_item.updated', entityType: 'roadmap_item', entityId: id, before: plain, after: updated }, tx);
      return updated;
    });
    await this.notify(before.mission, before.isPublic || after.isPublic);
    return after;
  }

  async deleteRoadmap(id: string) {
    const before = await this.prisma.roadmapItem.findUnique({ where: { id }, include: { mission: true } });
    if (!before) throw AppError.notFound('Roadmap item');
    await this.prisma.$transaction(async (tx) => {
      await tx.roadmapItem.delete({ where: { id } });
      const { mission, ...plain } = before;
      void mission;
      await this.audit.record({ action: 'roadmap_item.deleted', entityType: 'roadmap_item', entityId: id, before: plain }, tx);
    });
    await this.notify(before.mission, before.isPublic);
    return { deleted: true };
  }

  // ── Milestones ───────────────────────────────────────────

  async listMilestones(missionId: string) {
    await this.missions.findOrThrow(missionId);
    return this.prisma.missionMilestone.findMany({ where: { missionId }, orderBy: [{ sortOrder: 'asc' }, { targetDate: 'asc' }] });
  }

  async createMilestone(missionId: string, dto: CreateMilestoneDto) {
    const mission = await this.missions.findOrThrow(missionId);
    const m = await this.prisma.$transaction(async (tx) => {
      const created = await tx.missionMilestone.create({
        data: { ...dto, missionId, targetDate: toDate(dto.targetDate), ...completionEffects(dto.status, null, false) } as Prisma.MissionMilestoneUncheckedCreateInput,
      });
      await this.audit.record({ action: 'milestone.created', entityType: 'milestone', entityId: created.id, after: created }, tx);
      return created;
    });
    await this.notify(mission, m.isPublic);
    return m;
  }

  async updateMilestone(id: string, dto: UpdateMilestoneDto) {
    const before = await this.prisma.missionMilestone.findUnique({ where: { id }, include: { mission: true } });
    if (!before) throw AppError.notFound('Milestone');
    const after = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.missionMilestone.update({
        where: { id },
        data: { ...dto, ...(dto.targetDate !== undefined && { targetDate: toDate(dto.targetDate) }), ...completionEffects(dto.status, before, false) },
      });
      const { mission, ...plain } = before;
      void mission;
      await this.audit.record({ action: 'milestone.updated', entityType: 'milestone', entityId: id, before: plain, after: updated }, tx);
      return updated;
    });
    await this.notify(before.mission, before.isPublic || after.isPublic);
    return after;
  }

  async deleteMilestone(id: string) {
    const before = await this.prisma.missionMilestone.findUnique({ where: { id }, include: { mission: true } });
    if (!before) throw AppError.notFound('Milestone');
    await this.prisma.$transaction(async (tx) => {
      await tx.missionMilestone.delete({ where: { id } });
      const { mission, ...plain } = before;
      void mission;
      await this.audit.record({ action: 'milestone.deleted', entityType: 'milestone', entityId: id, before: plain }, tx);
    });
    await this.notify(before.mission, before.isPublic);
    return { deleted: true };
  }

  // ── Public ───────────────────────────────────────────────

  async publicRoadmap(slug: string) {
    return this.cache.wrap(`public:missions:roadmap:${slug}`, 120, async () => {
      const mission = await this.missions.publicBySlug(slug);
      const items = await this.prisma.roadmapItem.findMany({ where: { missionId: mission.id, isPublic: true }, orderBy: [{ sortOrder: 'asc' }, { targetDate: 'asc' }] });
      return { mission: { slug: mission.slug, title: mission.title, progressPercent: mission.progressPercent, operationalStatus: mission.operationalStatus }, items };
    });
  }

  async publicMilestones(slug: string) {
    return this.cache.wrap(`public:missions:milestones:${slug}`, 120, async () => {
      const mission = await this.missions.publicBySlug(slug);
      const items = await this.prisma.missionMilestone.findMany({ where: { missionId: mission.id, isPublic: true }, orderBy: [{ sortOrder: 'asc' }, { targetDate: 'asc' }] });
      return { mission: { slug: mission.slug, title: mission.title }, items };
    });
  }

  /** Public roadmap highlights across published missions (homepage). */
  async highlights(limit = 6) {
    return this.cache.wrap(`public:missions:roadmap-highlights:${limit}`, 120, async () => {
      const items = await this.prisma.roadmapItem.findMany({
        where: { isPublic: true, status: { in: ['in_progress', 'planned'] }, mission: missionPublishedNow() },
        orderBy: [{ status: 'asc' }, { targetDate: 'asc' }],
        take: Math.min(20, limit),
        include: { mission: { select: { slug: true, title: true } } },
      });
      return items;
    });
  }

  private roadmapData(dto: UpdateRoadmapItemDto) {
    return {
      ...dto,
      ...(dto.descriptionMd !== undefined && { descriptionMd: cleanMarkdown(dto.descriptionMd) }),
      ...(dto.plannedStartDate !== undefined && { plannedStartDate: toDate(dto.plannedStartDate) }),
      ...(dto.targetDate !== undefined && { targetDate: toDate(dto.targetDate) }),
    };
  }

  private async notify(mission: { slug: string; publishingStatus: string; publishedAt: Date | null }, affectsPublic: boolean) {
    if (!missionIsPublic(mission) || !affectsPublic) return;
    await this.events.changed({ domain: 'missions', wasPublic: true, isPublic: true, slug: mission.slug, extraTags: ['roadmap'] });
  }
}
