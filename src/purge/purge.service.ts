import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit-logs/audit.service';
import { ContentEventsService, type ContentDomain } from '../cache/content-events.service';
import { MediaService } from '../media/media.service';
import { AppError } from '../common/http/app-error';

export const PURGE_ENTITIES = ['celestial-body', 'mission', 'mission-update', 'spacecraft', 'document', 'quiz', 'quiz-category', 'article', 'page'] as const;
export type PurgeEntity = (typeof PURGE_ENTITIES)[number];

interface Plan {
  label: string;
  domain: ContentDomain;
  slug?: string;
  /** Rows removed together with the record (by database cascade). */
  related: Record<string, number>;
  /** Media referenced by the record — deleted afterwards when nothing else uses them. */
  mediaIds: string[];
  remove: () => Promise<unknown>;
}

/**
 * Permanently deletes a content record with everything that belongs to it: child rows (cascade)
 * and — optionally — media files that no other item uses, from the database and from storage
 * (local disk / Cloudflare R2). Every deletion is audited; the public site is revalidated.
 */
@Injectable()
export class PurgeService {
  private readonly logger = new Logger(PurgeService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly events: ContentEventsService,
    private readonly media: MediaService,
  ) {}

  /** What a permanent delete would remove (shown in the confirmation dialog). */
  async preview(entity: PurgeEntity, id: string) {
    const plan = await this.plan(entity, id);
    const exclusive = await this.exclusiveMedia(plan.mediaIds, entity, id);
    return { entity, id, label: plan.label, related: plan.related, media: { total: plan.mediaIds.length, onlyUsedHere: exclusive.length } };
  }

  async purge(entity: PurgeEntity, id: string, opts: { deleteMedia: boolean }) {
    const plan = await this.plan(entity, id);
    const candidates = opts.deleteMedia ? await this.exclusiveMedia(plan.mediaIds, entity, id) : [];
    await plan.remove();
    this.logger.log(`Deleted ${entity} “${plan.label}” (${id}) permanently`);
    // Refresh caches and the public site immediately — storage cleanup below can take a while.
    await this.refreshSite(entity, plan);
    await this.audit.record({ action: `${entity}.deleted_permanently`, entityType: entity, entityId: id, before: { label: plan.label, related: plan.related, mediaIds: plan.mediaIds } });
    // After the record is gone its media are unreferenced; MediaService re-checks usage before deleting.
    const mediaDeleted: string[] = [];
    const mediaKept: { id: string; reason: string }[] = [];
    for (const mid of candidates) {
      try {
        await this.media.deletePermanently(mid);
        mediaDeleted.push(mid);
      } catch (e) {
        mediaKept.push({ id: mid, reason: (e as Error).message });
        this.logger.warn(`Kept media ${mid} after deleting ${entity} ${id}: ${(e as Error).message}`);
      }
    }
    if (mediaDeleted.length) await this.refreshSite(entity, plan);
    return { deleted: true, entity, id, label: plan.label, related: plan.related, mediaDeleted: mediaDeleted.length, mediaKept };
  }

  private async refreshSite(entity: PurgeEntity, plan: Plan) {
    try {
      await this.events.changed({ domain: plan.domain, wasPublic: true, isPublic: false, slug: plan.slug });
      if (entity === 'mission' || entity === 'celestial-body') await this.events.invalidateAll();
    } catch (e) {
      this.logger.error(`Could not refresh the public site after deleting ${entity}: ${(e as Error).message}`);
    }
  }

  /** Media from the list that are not used anywhere except by this record. */
  private async exclusiveMedia(ids: string[], entity: PurgeEntity, id: string) {
    const out: string[] = [];
    for (const mid of [...new Set(ids)]) {
      const u = await this.media.usage(mid);
      const others =
        u.celestialBodies.filter((x) => !(entity === 'celestial-body' && x.id === id)).length +
        u.missions.filter((x) => !(entity === 'mission' && x.id === id)).length +
        u.spacecraft.filter((x) => !(entity === 'spacecraft' && x.id === id)).length +
        u.articles.filter((x) => !(entity === 'article' && x.id === id)).length +
        u.quizzes.filter((x) => !(entity === 'quiz' && x.id === id)).length +
        u.pages.filter((x) => !(entity === 'page' && x.id === id)).length +
        u.documents.filter((x) => !(entity === 'document' && x.id === id)).length +
        u.settings.length;
      if (others === 0) out.push(mid);
    }
    return out;
  }

  private notFound(what: string): never {
    throw AppError.notFound(what);
  }

  private async plan(entity: PurgeEntity, id: string): Promise<Plan> {
    const p = this.prisma;
    switch (entity) {
      case 'celestial-body': {
        const b = (await p.celestialBody.findUnique({ where: { id }, include: { media: { select: { mediaAssetId: true } }, _count: { select: { children: true } } } })) ?? this.notFound('Celestial body');
        return { label: b.name, domain: 'celestial-bodies', slug: b.slug, related: { mediaLinks: b.media.length, childBodiesDetached: b._count.children }, mediaIds: b.media.map((m) => m.mediaAssetId), remove: () => p.celestialBody.delete({ where: { id } }) };
      }
      case 'mission': {
        const m = (await p.mission.findUnique({ where: { id }, include: { media: { select: { mediaAssetId: true } }, _count: { select: { updates: true, roadmap: true, milestones: true, spacecraft: true } } } })) ?? this.notFound('Mission');
        return {
          label: m.title,
          domain: 'missions',
          slug: m.slug,
          related: { updates: m._count.updates, roadmapItems: m._count.roadmap, milestones: m._count.milestones, mediaLinks: m.media.length, spacecraftDetached: m._count.spacecraft },
          mediaIds: m.media.map((x) => x.mediaAssetId),
          remove: () => p.mission.delete({ where: { id } }),
        };
      }
      case 'mission-update': {
        const u = (await p.missionUpdate.findUnique({ where: { id }, include: { mission: { select: { slug: true } } } })) ?? this.notFound('Mission update');
        return { label: u.title, domain: 'missions', slug: u.mission.slug, related: {}, mediaIds: [], remove: () => p.missionUpdate.delete({ where: { id } }) };
      }
      case 'spacecraft': {
        const s = (await p.spacecraft.findUnique({ where: { id }, include: { media: { select: { mediaAssetId: true } } } })) ?? this.notFound('Spacecraft');
        return { label: s.name, domain: 'spacecraft', slug: s.slug, related: { mediaLinks: s.media.length }, mediaIds: s.media.map((x) => x.mediaAssetId), remove: () => p.spacecraft.delete({ where: { id } }) };
      }
      case 'document': {
        const d = (await p.document.findUnique({ where: { id } })) ?? this.notFound('Document');
        return { label: d.title, domain: 'documents', slug: d.slug, related: {}, mediaIds: [d.fileMediaId, d.coverMediaId].filter((x): x is string => !!x), remove: () => p.document.delete({ where: { id } }) };
      }
      case 'quiz': {
        const q = (await p.quiz.findUnique({ where: { id }, include: { questions: { select: { mediaAssetId: true, options: { select: { mediaAssetId: true } } } }, _count: { select: { questions: true, attempts: true } } } })) ?? this.notFound('Quiz');
        const options = q.questions.reduce((n, x) => n + x.options.length, 0);
        const mediaIds = q.questions.flatMap((x) => [x.mediaAssetId, ...x.options.map((o) => o.mediaAssetId)]).filter((x): x is string => !!x);
        return { label: q.title, domain: 'quizzes', slug: q.slug, related: { questions: q._count.questions, answerOptions: options, attempts: q._count.attempts }, mediaIds, remove: () => p.quiz.delete({ where: { id } }) };
      }
      case 'quiz-category': {
        const c = (await p.quizCategory.findUnique({ where: { id }, include: { _count: { select: { quizzes: true } } } })) ?? this.notFound('Quiz category');
        return { label: c.name, domain: 'quizzes', related: { quizzesUncategorised: c._count.quizzes }, mediaIds: [], remove: () => p.quizCategory.delete({ where: { id } }) };
      }
      case 'article': {
        const a = (await p.article.findUnique({ where: { id } })) ?? this.notFound('Article');
        return { label: a.title, domain: 'articles', slug: a.slug, related: {}, mediaIds: a.coverMediaId ? [a.coverMediaId] : [], remove: () => p.article.delete({ where: { id } }) };
      }
      case 'page': {
        const pg = (await p.page.findUnique({ where: { id }, include: { sections: { select: { contentJson: true } } } })) ?? this.notFound('Page');
        if (pg.pageType === 'home' || pg.slug === 'home') throw AppError.invalidState('The homepage cannot be deleted.');
        const mediaIds = pg.sections.flatMap((s) => {
          const c = (s.contentJson ?? {}) as Record<string, unknown>;
          return ['backgroundMediaId', 'imageMediaId', 'mediaId'].map((k) => c[k]).filter((x): x is string => typeof x === 'string');
        });
        return { label: pg.title, domain: 'pages', slug: pg.slug, related: { sections: pg.sections.length }, mediaIds, remove: () => p.page.delete({ where: { id } }) };
      }
    }
  }
}
