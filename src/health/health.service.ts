import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CacheService } from '../cache/cache.service';
import { JobsService } from '../jobs/jobs.service';
import { StorageRegistry } from '../media/storage/storage.registry';

@Injectable()
export class HealthService {
  private readonly startedAt = Date.now();
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly jobs: JobsService,
    private readonly storage: StorageRegistry,
  ) {}

  async check() {
    const timed = async (fn: () => Promise<boolean>) => {
      const t = Date.now();
      try {
        return { ok: await fn(), latencyMs: Date.now() - t };
      } catch {
        return { ok: false, latencyMs: Date.now() - t };
      }
    };
    const [database, cache, storage] = await Promise.all([
      timed(async () => {
        await this.prisma.$queryRaw`SELECT 1`;
        return true;
      }),
      timed(() => this.cache.ping()),
      timed(() => this.storage.active().ping()),
    ]);
    const failedMedia = await this.prisma.mediaAsset.count({ where: { status: 'failed' } }).catch(() => -1);
    const ok = database.ok && cache.ok && storage.ok;
    return {
      status: ok ? 'ok' : 'degraded',
      uptimeSeconds: Math.round((Date.now() - this.startedAt) / 1000),
      checks: {
        api: { ok: true },
        database,
        cache: { ...cache, driver: this.cache.driver },
        storage: { ...storage, provider: this.storage.active().name, cloudflareConfigured: !!this.storage.cloudflare, cloudflareEnabled: !!this.storage.config.enabled },
        jobs: { ok: true, driver: this.jobs.driver, failedJobs: this.jobs.failedCount, failedMedia },
      },
    };
  }
}
