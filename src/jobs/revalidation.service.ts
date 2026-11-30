import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { env } from '../config/env';
import { JobsService } from './jobs.service';

/** Asks the public Next.js site to revalidate cache tags after published content changes. */
@Injectable()
export class RevalidationService implements OnModuleInit {
  private readonly logger = new Logger(RevalidationService.name);
  constructor(private readonly jobs: JobsService) {}

  onModuleInit() {
    this.jobs.register('revalidate', (data: { tags: string[] }) => this.revalidate(data.tags));
  }

  async revalidate(tags: string[]): Promise<void> {
    const { FRONTEND_REVALIDATE_URL: url, REVALIDATE_SECRET: secret } = env();
    if (!url || !secret || env().NODE_ENV === 'test') return;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-revalidate-secret': secret },
        body: JSON.stringify({ tags }),
        signal: AbortSignal.timeout(5000),
      });
      if (!res.ok) this.logger.warn(`Revalidation responded ${res.status}`);
    } catch (e) {
      // The public site may be offline in development; cache TTLs still bound staleness.
      this.logger.warn(`Revalidation request failed: ${(e as Error).message}`);
    }
  }
}
