import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { HealthService } from '../health/health.service';

type StatusCounts = { draft: number; published: number; archived: number; scheduled: number };

/** Aggregated content, publishing and quiz metrics for the Control Center. */
@Injectable()
export class AnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly health: HealthService,
  ) {}

  private async statusCounts(table: 'celestial_bodies' | 'spacecraft' | 'documents' | 'articles' | 'quizzes' | 'mission_updates' | 'pages', statusCol = 'status'): Promise<StatusCounts> {
    const rows = await this.prisma.$queryRawUnsafe<{ status: string; scheduled: boolean; n: bigint }[]>(
      `SELECT ${statusCol}::text AS status, (published_at > now()) AS scheduled, count(*)::bigint AS n FROM "${table}" GROUP BY 1, 2`,
    );
    return fold(rows);
  }

  async dashboard() {
    const [bodies, craft, docs, articles, quizzes, updates, pages, missionRows, bodiesByType, attempts, health, media] = await Promise.all([
      this.statusCounts('celestial_bodies'),
      this.statusCounts('spacecraft'),
      this.statusCounts('documents'),
      this.statusCounts('articles'),
      this.statusCounts('quizzes'),
      this.statusCounts('mission_updates'),
      this.statusCounts('pages'),
      this.prisma.$queryRaw<{ status: string; scheduled: boolean; n: bigint }[]>`SELECT publishing_status::text AS status, (published_at > now()) AS scheduled, count(*)::bigint AS n FROM missions GROUP BY 1, 2`,
      this.prisma.celestialBody.groupBy({ by: ['bodyType'], where: { status: 'published' }, _count: { _all: true } }),
      this.quizStats(30),
      this.health.check(),
      this.prisma.mediaAsset.groupBy({ by: ['status'], _count: { _all: true } }),
    ]);
    const missions = fold(missionRows);
    const sum = (k: keyof StatusCounts) => [bodies, craft, docs, articles, quizzes, updates, pages, missions].reduce((s, c) => s + c[k], 0);
    return {
      content: {
        celestialBodies: bodies,
        spacecraft: craft,
        documents: docs,
        publishedByType: Object.fromEntries(bodiesByType.map((b) => [b.bodyType, b._count._all])),
        missions,
        missionUpdates: updates,
        quizzes,
        articles,
        pages,
      },
      publishing: { drafts: sum('draft'), scheduled: sum('scheduled'), published: sum('published'), archived: sum('archived') },
      quiz: attempts,
      media: Object.fromEntries(media.map((m) => [m.status, m._count._all])),
      system: health,
    };
  }

  async activity(limit = 20) {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: Math.min(100, Math.max(1, limit)),
      select: { id: true, action: true, entityType: true, entityId: true, createdAt: true, actor: { select: { displayName: true } } },
    });
  }

  async quizStats(days: number) {
    const since = new Date(Date.now() - days * 86400_000);
    const [total, submitted, avg] = await Promise.all([
      this.prisma.quizAttempt.count({ where: { startedAt: { gte: since } } }),
      this.prisma.quizAttempt.count({ where: { startedAt: { gte: since }, status: 'submitted' } }),
      this.prisma.quizAttempt.aggregate({ where: { startedAt: { gte: since }, status: 'submitted' }, _avg: { percentage: true } }),
    ]);
    return {
      periodDays: days,
      attempts: total,
      submitted,
      completionRate: total ? Math.round((submitted / total) * 1000) / 10 : null,
      averageScore: avg._avg.percentage ? Math.round(Number(avg._avg.percentage) * 10) / 10 : null,
    };
  }

  async analytics(days = 30) {
    const d = Math.min(365, Math.max(7, days));
    const since = new Date(Date.now() - d * 86400_000);
    const [daily, topQuizzes, missionStatus, publishedDaily, summary] = await Promise.all([
      this.prisma.$queryRaw<{ day: Date; started: bigint; submitted: bigint; avg_score: Prisma.Decimal | null }[]>`
        SELECT date_trunc('day', started_at) AS day,
               count(*)::bigint AS started,
               count(*) FILTER (WHERE status = 'submitted')::bigint AS submitted,
               avg(percentage) FILTER (WHERE status = 'submitted') AS avg_score
        FROM quiz_attempts WHERE started_at >= ${since}
        GROUP BY 1 ORDER BY 1`,
      this.prisma.$queryRaw<{ id: string; title: string; slug: string; attempts: bigint; submitted: bigint; avg_score: Prisma.Decimal | null; pass_rate: Prisma.Decimal | null }[]>`
        SELECT q.id, q.title, q.slug,
               count(a.id)::bigint AS attempts,
               count(a.id) FILTER (WHERE a.status = 'submitted')::bigint AS submitted,
               avg(a.percentage) FILTER (WHERE a.status = 'submitted') AS avg_score,
               (avg(CASE WHEN a.percentage >= q.passing_percentage THEN 1.0 ELSE 0.0 END) FILTER (WHERE a.status = 'submitted')) * 100 AS pass_rate
        FROM quizzes q LEFT JOIN quiz_attempts a ON a.quiz_id = q.id AND a.started_at >= ${since}
        GROUP BY q.id ORDER BY attempts DESC LIMIT 10`,
      this.prisma.mission.groupBy({ by: ['operationalStatus'], where: { publishingStatus: { not: 'archived' } }, _count: { _all: true } }),
      this.prisma.$queryRaw<{ day: Date; n: bigint }[]>`
        SELECT date_trunc('day', created_at) AS day, count(*)::bigint AS n FROM audit_logs
        WHERE created_at >= ${since} AND action LIKE '%.published' GROUP BY 1 ORDER BY 1`,
      this.quizStats(d),
    ]);
    return {
      periodDays: d,
      quizSummary: summary,
      quizAttemptsDaily: daily.map((r) => ({ day: r.day, started: Number(r.started), submitted: Number(r.submitted), averageScore: r.avg_score ? Math.round(Number(r.avg_score) * 10) / 10 : null })),
      topQuizzes: topQuizzes.map((r) => ({ ...r, attempts: Number(r.attempts), submitted: Number(r.submitted), avgScore: r.avg_score ? Math.round(Number(r.avg_score) * 10) / 10 : null, passRate: r.pass_rate ? Math.round(Number(r.pass_rate) * 10) / 10 : null })),
      missionStatus: Object.fromEntries(missionStatus.map((m) => [m.operationalStatus, m._count._all])),
      publicationsDaily: publishedDaily.map((r) => ({ day: r.day, count: Number(r.n) })),
    };
  }
}

function fold(rows: { status: string; scheduled: boolean | null; n: bigint }[]): StatusCounts {
  const c: StatusCounts = { draft: 0, published: 0, archived: 0, scheduled: 0 };
  for (const r of rows) {
    const n = Number(r.n);
    if (r.status === 'published' && r.scheduled) c.scheduled += n;
    else if (r.status in c) c[r.status as keyof StatusCounts] += n;
  }
  return c;
}
