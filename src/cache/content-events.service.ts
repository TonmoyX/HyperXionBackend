import { Injectable, Logger } from '@nestjs/common';
import { CacheService } from './cache.service';
import { JobsService } from '../jobs/jobs.service';

export type ContentDomain =
  | 'site'
  | 'navigation'
  | 'pages'
  | 'celestial-bodies'
  | 'spacecraft'
  | 'documents'
  | 'missions'
  | 'articles'
  | 'quizzes'
  | 'media';

export interface ContentChange {
  domain: ContentDomain;
  /** Was the record publicly visible before the change? */
  wasPublic: boolean;
  /** Is the record publicly visible after the change? */
  isPublic: boolean;
  slug?: string | null;
  extraTags?: string[];
}

/**
 * Emitted after a successful commit. Draft-only edits (not public before or after) do NOT
 * invalidate public caches. Otherwise related cache keys are dropped and the public site
 * is asked to revalidate affected tags (via a background job).
 */
@Injectable()
export class ContentEventsService {
  private readonly logger = new Logger(ContentEventsService.name);

  constructor(
    private readonly cache: CacheService,
    private readonly jobs: JobsService,
  ) {}

  /** Drops every public cache entry and asks the site to refresh all pages (e.g. after media URLs change). */
  async invalidateAll(): Promise<void> {
    await this.cache.invalidate('public:');
    await this.jobs.enqueue('revalidate', { tags: ['home', 'site', 'navigation', 'pages', 'celestial-bodies', 'spacecraft', 'documents', 'rocket-science', 'missions', 'mission-updates', 'roadmap', 'articles', 'quizzes', 'sitemap'] });
  }

  async changed(change: ContentChange): Promise<void> {
    if (!change.wasPublic && !change.isPublic) return;
    const tags = new Set<string>([change.domain, ...(change.extraTags ?? [])]);
    if (change.slug) tags.add(`${change.domain}:${change.slug}`);
    // Homepage aggregates bodies, missions, updates, articles and quizzes.
    if (['celestial-bodies', 'spacecraft', 'missions', 'articles', 'quizzes', 'pages', 'site', 'navigation'].includes(change.domain)) tags.add('home');
    tags.add('sitemap');

    await this.cache.invalidate(`public:${change.domain}`, 'public:home', 'public:sitemap', 'public:solar-system');
    if (change.domain === 'missions') await this.cache.invalidate('public:mission-updates');
    await this.jobs.enqueue('revalidate', { tags: [...tags] });
    this.logger.debug(`Content changed → invalidated ${[...tags].join(', ')}`);
  }
}
