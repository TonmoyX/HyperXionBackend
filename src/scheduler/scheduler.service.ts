import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { ContentEventsService, type ContentDomain } from '../cache/content-events.service';
import { SessionService } from '../auth/session.service';

/**
 * Scheduled publishing: content published with a future `publishedAt` becomes visible
 * automatically (public queries filter on it); this task invalidates caches when that moment passes.
 */
@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);
  private lastRun = new Date();

  constructor(
    private readonly prisma: PrismaService,
    private readonly events: ContentEventsService,
    private readonly sessions: SessionService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async releaseScheduled() {
    const from = this.lastRun;
    const to = new Date();
    this.lastRun = to;
    const window = { gt: from, lte: to };
    const [bodies, missions, articles, quizzes, pages, updates] = await Promise.all([
      this.prisma.celestialBody.findMany({ where: { status: 'published', publishedAt: window }, select: { slug: true } }),
      this.prisma.mission.findMany({ where: { publishingStatus: 'published', publishedAt: window }, select: { slug: true } }),
      this.prisma.article.findMany({ where: { status: 'published', publishedAt: window }, select: { slug: true } }),
      this.prisma.quiz.findMany({ where: { status: 'published', publishedAt: window }, select: { slug: true } }),
      this.prisma.page.findMany({ where: { status: 'published', publishedAt: window }, select: { slug: true } }),
      this.prisma.missionUpdate.findMany({ where: { status: 'published', publishedAt: window }, select: { mission: { select: { slug: true } } } }),
    ]);
    const emit = async (domain: ContentDomain, slugs: string[]) => {
      for (const slug of slugs) await this.events.changed({ domain, wasPublic: false, isPublic: true, slug });
    };
    await emit('celestial-bodies', bodies.map((b) => b.slug));
    await emit('missions', [...missions.map((m) => m.slug), ...updates.map((u) => u.mission.slug)]);
    await emit('articles', articles.map((a) => a.slug));
    await emit('quizzes', quizzes.map((q) => q.slug));
    await emit('pages', pages.map((p) => p.slug));
    const n = bodies.length + missions.length + articles.length + quizzes.length + pages.length + updates.length;
    if (n) this.logger.log(`Released ${n} scheduled publication(s)`);
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async purgeSessions() {
    await this.sessions.purgeExpired();
  }
}
