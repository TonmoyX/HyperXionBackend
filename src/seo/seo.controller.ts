import { Controller, Get, Injectable, Module } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';
import { CacheService } from '../cache/cache.service';
import { missionPublishedNow, publishedNow } from '../common/utils/dates';

/** Sitemap inputs: every publicly visible URL with its last modification time. */
@Injectable()
export class SeoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  sitemap() {
    return this.cache.wrap('public:sitemap:entries', 600, async () => {
      const sel = { slug: true, updatedAt: true } as const;
      const [pages, bodies, missions, articles, quizzes, craft, docs] = await Promise.all([
        this.prisma.page.findMany({ where: publishedNow(), select: { ...sel, pageType: true } }),
        this.prisma.celestialBody.findMany({ where: publishedNow(), select: sel }),
        this.prisma.mission.findMany({ where: missionPublishedNow(), select: { ...sel, _count: { select: { updates: { where: publishedNow() }, roadmap: { where: { isPublic: true } } } } } }),
        this.prisma.article.findMany({ where: publishedNow(), select: { ...sel, kind: true } }),
        this.prisma.quiz.findMany({ where: publishedNow(), select: sel }),
        this.prisma.spacecraft.findMany({ where: publishedNow(), select: sel }),
        this.prisma.document.findMany({ where: { ...publishedNow(), collection: 'rocket-science' }, select: sel }),
      ]);
      const STATIC_PAGE_ROUTES: Record<string, string> = { home: '/', about: '/about', explore: '/explore', contact: '/contact', privacy: '/privacy', terms: '/terms', discoveries: '/discoveries', 'black-holes': '/black-holes', stars: '/stars', galaxies: '/galaxies', comets: '/comets', spacecraft: '/spacecraft', 'rocket-science': '/rocket-science', 'solar-system': '/solar-system', missions: '/missions', articles: '/articles', quiz: '/quiz' };
      return [
        ...pages.map((p) => ({ path: STATIC_PAGE_ROUTES[p.slug] ?? `/p/${p.slug}`, lastModified: p.updatedAt })),
        { path: '/solar-system', lastModified: bodies.reduce<Date | null>((m, b) => (!m || b.updatedAt > m ? b.updatedAt : m), null) },
        { path: '/missions', lastModified: null },
        { path: '/articles', lastModified: null },
        { path: '/quiz', lastModified: null },
        { path: '/discoveries', lastModified: null },
        ...['/black-holes', '/stars', '/galaxies', '/comets', '/spacecraft', '/rocket-science'].map((path) => ({ path, lastModified: null })),
        ...bodies.map((b) => ({ path: `/celestial-bodies/${b.slug}`, lastModified: b.updatedAt })),
        // Sub-pages are listed only when they have something on them; empty pages are thin content.
        ...missions.flatMap((m) => [
          { path: `/missions/${m.slug}`, lastModified: m.updatedAt },
          ...(m._count.updates ? [{ path: `/missions/${m.slug}/updates`, lastModified: m.updatedAt }] : []),
          ...(m._count.roadmap ? [{ path: `/missions/${m.slug}/roadmap`, lastModified: m.updatedAt }] : []),
        ]),
        ...articles.map((a) => ({ path: `/articles/${a.slug}`, lastModified: a.updatedAt })),
        ...quizzes.map((q) => ({ path: `/quiz/${q.slug}`, lastModified: q.updatedAt })),
        ...craft.map((c) => ({ path: `/spacecraft/${c.slug}`, lastModified: c.updatedAt })),
        ...docs.map((d) => ({ path: `/rocket-science/${d.slug}`, lastModified: d.updatedAt })),
      ];
    });
  }
}

@ApiTags('public: site')
@Controller('seo')
export class SeoController {
  constructor(private readonly seo: SeoService) {}

  @Get('sitemap')
  sitemap() {
    return this.seo.sitemap();
  }
}

@Module({ controllers: [SeoController], providers: [SeoService] })
export class SeoModule {}
