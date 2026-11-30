import { HttpStatus, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Prisma } from '@prisma/client';
import { randomBytes, randomUUID } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit-logs/audit.service';
import { JobsService } from '../jobs/jobs.service';
import { ContentEventsService } from '../cache/content-events.service';
import { AppError } from '../common/http/app-error';
import { encryptSecret } from '../common/utils/crypto';
import { env } from '../config/env';
import { StorageRegistry, CLOUDFLARE_KEY, type CloudflareConfig } from '../media/storage/storage.registry';
import { S3StorageProvider, r2Endpoint } from '../media/storage/s3.storage';
import type { StorageProvider } from '../media/storage/storage.provider';
import type { Variants } from '../media/media.presenter';
import { MigrateMediaDto, UpdateCloudflareDto } from './cloudflare.dto';

const MIGRATION_KEY = 'cloudflare.migration';
const BACKUP_PREFIX = 'backups/';
const BACKUP_PATTERN = /^backups\/\d{4}\/\d{2}\/hyperxion-[\w.-]+\.json\.gz$/;

export interface MigrationState {
  status: 'idle' | 'running' | 'completed' | 'completed_with_errors' | 'failed';
  direction?: 'to-r2' | 'to-local';
  deleteSource?: boolean;
  total: number;
  done: number;
  failed: number;
  errors: string[];
  startedAt?: string;
  finishedAt?: string;
}

const mimeFor = (key: string, fallback: string) => (key.endsWith('.webp') ? 'image/webp' : key.endsWith('.avif') ? 'image/avif' : fallback);

/**
 * Cloudflare R2 integration managed from the Control Center: credentials (encrypted), connection
 * test, CORS, the "store new uploads on R2" toggle, media migration and content backups.
 */
@Injectable()
export class CloudflareService implements OnModuleInit {
  private readonly logger = new Logger(CloudflareService.name);
  private backupRunning = false;
  /** Overridable in tests (fetches a public object URL). */
  publicFetch: (url: string) => Promise<{ ok: boolean; status: number; text: () => Promise<string> }> = (url) => fetch(url, { signal: AbortSignal.timeout(8000) });

  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: StorageRegistry,
    private readonly audit: AuditService,
    private readonly jobs: JobsService,
    private readonly events: ContentEventsService,
  ) {}

  onModuleInit() {
    this.jobs.register('migrate-media', (d: MigrateMediaDto) => this.runMigration(d));
    this.jobs.register('backup-content', (d: { trigger: 'manual' | 'scheduled'; actorId?: string }) => this.runBackup(d.trigger, d.actorId).then(() => undefined));
  }

  // ── Config ───────────────────────────────────────────────

  private async save(cfg: CloudflareConfig, userId?: string) {
    await this.prisma.integrationSetting.upsert({
      where: { key: CLOUDFLARE_KEY },
      create: { key: CLOUDFLARE_KEY, value: cfg as Prisma.InputJsonValue, updatedBy: userId },
      update: { value: cfg as Prisma.InputJsonValue, updatedBy: userId },
    });
    await this.registry.reload();
  }

  corsOrigins(): string[] {
    const e = env();
    return [...new Set([e.NEXT_PUBLIC_SITE_URL, ...e.ALLOWED_ORIGINS.split(',')].map((o) => o.trim().replace(/\/$/, '')).filter(Boolean))];
  }

  async status() {
    const cfg = this.registry.config;
    const source = this.registry.credentialSource;
    const active = this.registry.activeSettings();
    const counts = await this.prisma.mediaAsset.groupBy({ by: ['provider'], where: { status: { in: ['ready', 'archived'] } }, _count: { _all: true }, _sum: { byteSize: true } });
    const migration = await this.migrationState();
    return {
      credentialSource: source,
      envAvailable: !!this.registry.envSettings(),
      accountId: active?.accountId ?? cfg.accountId ?? '',
      bucket: active?.bucket ?? cfg.bucket ?? '',
      accessKeyId: (() => {
        const k = active?.accessKeyId ?? cfg.accessKeyId;
        return k ? `${k.slice(0, 4)}…${k.slice(-4)}` : '';
      })(),
      hasSecret: !!active || !!cfg.secretEnc,
      publicBaseUrl: active?.publicBaseUrl ?? cfg.publicBaseUrl ?? '',
      configured: !!this.registry.cloudflare,
      enabled: !!cfg.enabled && !!this.registry.cloudflare,
      activeProvider: this.registry.active().name,
      lastTest: cfg.lastTest ?? null,
      corsConfiguredAt: cfg.corsConfiguredAt ?? null,
      corsOrigins: this.corsOrigins(),
      backup: { enabled: !!cfg.backup?.enabled, schedule: cfg.backup?.schedule ?? 'daily', retention: cfg.backup?.retention ?? 14, bucket: cfg.backup?.bucket ?? '', lastBackupAt: cfg.backup?.lastBackupAt ?? null, lastError: cfg.backup?.lastError ?? null },
      media: Object.fromEntries(counts.map((c) => [c.provider, { files: c._count._all, bytes: Number(c._sum.byteSize ?? 0) }])),
      migration,
    };
  }

  async update(dto: UpdateCloudflareDto, userId: string) {
    const stored = this.registry.config;
    const touchesCredentials = ['accountId', 'bucket', 'accessKeyId', 'secretAccessKey', 'publicBaseUrl'].some((k) => (dto as Record<string, unknown>)[k] !== undefined);
    // Compare against the credentials actually in use (.env or admin) and keep any field left empty.
    const active = this.registry.activeSettings();
    const viaEnv = !!this.registry.envSettings();
    const prev: CloudflareConfig = active
      ? { ...stored, accountId: active.accountId, bucket: active.bucket, accessKeyId: active.accessKeyId, publicBaseUrl: active.publicBaseUrl, secretEnc: this.registry.credentialSource === 'admin' ? stored.secretEnc : encryptSecret(active.secretAccessKey) }
      : stored;
    let publicBaseUrl = prev.publicBaseUrl;
    if (dto.publicBaseUrl !== undefined) {
      publicBaseUrl = dto.publicBaseUrl.trim().replace(/\/$/, '') || undefined;
      if (publicBaseUrl) {
        let u: URL;
        try {
          u = new URL(publicBaseUrl);
        } catch {
          throw AppError.validation('Public URL must be a full URL, e.g. https://media.example.com', ['publicBaseUrl']);
        }
        const allowHttp = env().NODE_ENV !== 'production';
        if (u.protocol !== 'https:' && !(allowHttp && u.protocol === 'http:')) throw AppError.validation('Public URL must use https.', ['publicBaseUrl']);
      }
    }
    const credentialsChanged =
      (dto.accountId !== undefined && dto.accountId !== prev.accountId) ||
      (dto.bucket !== undefined && dto.bucket !== prev.bucket) ||
      (dto.accessKeyId !== undefined && dto.accessKeyId !== prev.accessKeyId) ||
      dto.secretAccessKey !== undefined ||
      publicBaseUrl !== prev.publicBaseUrl;
    const movingStorage = (dto.accountId !== undefined && dto.accountId.toLowerCase() !== prev.accountId) || (dto.bucket !== undefined && dto.bucket !== prev.bucket);
    if (movingStorage && (await this.prisma.mediaAsset.count({ where: { provider: 'r2' } })) > 0) {
      // Existing files live in the current account/bucket; switching would orphan them.
      throw AppError.conflict('Media is already stored in the current Cloudflare bucket. Move it back to local storage before changing the account or bucket.');
    }
    const next: CloudflareConfig = {
      ...(touchesCredentials ? prev : stored),
      ...(dto.accountId !== undefined && { accountId: dto.accountId.toLowerCase() }),
      ...(dto.bucket !== undefined && { bucket: dto.bucket }),
      ...(dto.accessKeyId !== undefined && { accessKeyId: dto.accessKeyId }),
      ...(dto.secretAccessKey !== undefined && { secretEnc: encryptSecret(dto.secretAccessKey) }),
      publicBaseUrl,
      ...(touchesCredentials && viaEnv && { override: true }),
      backup: { ...prev.backup, ...dto.backup, ...(dto.backup?.bucket !== undefined && { bucket: dto.backup.bucket || undefined }) },
    };
    if (credentialsChanged) {
      // New credentials must pass a connection test before R2 is used for new uploads.
      next.lastTest = undefined;
      if ((await this.prisma.mediaAsset.count({ where: { provider: 'r2' } })) === 0) next.enabled = false;
    }
    await this.save(next, userId);
    await this.audit.record({ action: 'integration.cloudflare_updated', entityType: 'integration', entityId: CLOUDFLARE_KEY, before: this.auditView(stored), after: this.auditView(next) });
    return this.status();
  }

  /** Removes admin-panel credentials: falls back to BackendHyp/.env when set, otherwise disconnects (only when no media is on R2). */
  async disconnect(userId: string) {
    if (this.registry.credentialSource === 'env') throw AppError.conflict('Cloudflare credentials are set in BackendHyp/.env. Remove the CLOUDFLARE_R2_* values there and restart the API.');
    const fromEnv = this.registry.envSettings();
    if (fromEnv) {
      const prev = this.registry.config;
      const sameStorage = fromEnv.accountId === prev.accountId && fromEnv.bucket === prev.bucket;
      if (!sameStorage && (await this.prisma.mediaAsset.count({ where: { provider: 'r2' } })) > 0) {
        throw AppError.conflict('Media is stored in the bucket saved here, which differs from BackendHyp/.env. Move it back to local storage first.');
      }
      const next: CloudflareConfig = { ...prev, accountId: undefined, bucket: undefined, accessKeyId: undefined, secretEnc: undefined, publicBaseUrl: undefined, override: undefined, lastTest: undefined };
      await this.save(next, userId);
      await this.audit.record({ action: 'integration.cloudflare_reset_to_env', entityType: 'integration', entityId: CLOUDFLARE_KEY, before: this.auditView(prev), after: this.auditView(next) });
      return this.status();
    }
    const onR2 = await this.prisma.mediaAsset.count({ where: { provider: 'r2' } });
    if (onR2) throw AppError.conflict(`${onR2} media file(s) are stored on Cloudflare R2. Move them back to local storage first.`);
    const prev = this.registry.config;
    await this.save({}, userId);
    await this.audit.record({ action: 'integration.cloudflare_disconnected', entityType: 'integration', entityId: CLOUDFLARE_KEY, before: this.auditView(prev) });
    return this.status();
  }

  private auditView(c: CloudflareConfig) {
    return { accountId: c.accountId, bucket: c.bucket, accessKeyId: c.accessKeyId ? `…${c.accessKeyId.slice(-4)}` : undefined, secretSet: !!c.secretEnc, publicBaseUrl: c.publicBaseUrl, enabled: !!c.enabled, backup: c.backup && { enabled: c.backup.enabled, schedule: c.backup.schedule, retention: c.backup.retention, bucket: c.backup.bucket } };
  }

  private requireR2(): StorageProvider {
    const r2 = this.registry.cloudflare;
    if (!r2) throw AppError.validation('Enter the Account ID, bucket, access key, secret and public URL first.');
    return r2;
  }

  // ── Test / CORS / toggle ─────────────────────────────────

  /** Sends a browser-style CORS preflight to the bucket: true/false when R2 answered, null when unknown. */
  private async probeCors(r2: StorageProvider): Promise<boolean | null> {
    const s = this.registry.activeSettings();
    if (!s || !(r2 instanceof S3StorageProvider)) return null;
    const origin = this.corsOrigins().find((o) => o.includes('3001')) ?? this.corsOrigins()[0];
    if (!origin) return null;
    try {
      const res = await fetch(`${r2Endpoint(s.accountId)}/${s.bucket}/uploads/cors-check.png`, {
        method: 'OPTIONS',
        headers: { Origin: origin, 'Access-Control-Request-Method': 'PUT', 'Access-Control-Request-Headers': 'content-type' },
        signal: AbortSignal.timeout(8000),
      });
      const allow = res.headers.get('access-control-allow-origin');
      return res.ok && (allow === '*' || allow === origin);
    } catch {
      return null;
    }
  }

  async test(userId: string) {
    const r2 = this.requireR2();
    const results: { step: string; ok: boolean; message?: string }[] = [];
    const key = `_hyperxion/connection-test-${randomUUID()}.txt`;
    const body = Buffer.from(`HyperXion connection test ${new Date().toISOString()}`);
    const step = async (name: string, fn: () => Promise<string | void>) => {
      try {
        const msg = await fn();
        results.push({ step: name, ok: true, ...(msg && { message: msg }) });
        return true;
      } catch (e) {
        results.push({ step: name, ok: false, message: (e as Error).message.slice(0, 300) });
        return false;
      }
    };
    const connected = await step('Connect to bucket', async () => {
      if (!(await r2.ping())) throw new Error('Bucket not reachable. Check the Account ID, bucket name and token permissions.');
    });
    let wrote = false;
    if (connected) {
      wrote = await step('Write a test file', () => r2.put(key, body, 'text/plain'));
      if (wrote) {
        await step('Read it back', async () => {
          const got = await r2.get(key);
          if (!got.equals(body)) throw new Error('Read data did not match what was written.');
        });
        await step('Serve it from the public URL', async () => {
          const url = r2.publicUrl(key);
          const res = await this.publicFetch(url);
          if (!res.ok) throw new Error(`${url} returned HTTP ${res.status}. Enable public access (r2.dev) or connect a custom domain to the bucket.`);
          if ((await res.text()) !== body.toString()) throw new Error('The public URL served different content — check it points to this bucket.');
        });
        await step('Delete the test file', () => r2.delete(key));
      }
    }
    const ok = results.every((r) => r.ok);
    const cfg: CloudflareConfig = { ...this.registry.config, lastTest: { at: new Date().toISOString(), ok, results } };
    // Detect a CORS rule added in the Cloudflare dashboard. Without one, admin uploads are relayed through the API.
    const cors = await this.probeCors(r2);
    if (cors === true) cfg.corsConfiguredAt = cfg.corsConfiguredAt ?? new Date().toISOString();
    if (cors === false) cfg.corsConfiguredAt = undefined;
    await this.save(cfg, userId);
    await this.audit.record({ action: 'integration.cloudflare_tested', entityType: 'integration', entityId: CLOUDFLARE_KEY, after: { ok, failed: results.filter((r) => !r.ok).map((r) => r.step) } });
    return { ok, results };
  }

  async configureCors(userId: string) {
    const r2 = this.requireR2();
    const origins = this.corsOrigins();
    if (!(r2 instanceof S3StorageProvider)) {
      return { configured: true, origins }; // local test double — nothing to configure
    }
    try {
      await r2.configureCors(origins);
    } catch (e) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Cloudflare refused to update CORS. Your API token probably lacks "Admin Read & Write" permission — add the rule shown on this page in the Cloudflare dashboard instead.',
        HttpStatus.UNPROCESSABLE_ENTITY,
        [(e as Error).message.slice(0, 200)],
      );
    }
    await this.save({ ...this.registry.config, corsConfiguredAt: new Date().toISOString() }, userId);
    await this.audit.record({ action: 'integration.cloudflare_cors_configured', entityType: 'integration', entityId: CLOUDFLARE_KEY, after: { origins } });
    return { configured: true, origins };
  }

  async setEnabled(enabled: boolean, userId: string) {
    const cfg = this.registry.config;
    if (enabled) {
      this.requireR2();
      if (!cfg.lastTest?.ok) throw AppError.invalidState('Run a successful connection test before storing uploads on Cloudflare R2.');
    }
    await this.save({ ...cfg, enabled }, userId);
    await this.audit.record({ action: enabled ? 'integration.cloudflare_enabled' : 'integration.cloudflare_disabled', entityType: 'integration', entityId: CLOUDFLARE_KEY });
    return this.status();
  }

  // ── Media migration ──────────────────────────────────────

  async migrationState(): Promise<MigrationState> {
    const row = await this.prisma.integrationSetting.findUnique({ where: { key: MIGRATION_KEY } });
    return (row?.value as unknown as MigrationState) ?? { status: 'idle', total: 0, done: 0, failed: 0, errors: [] };
  }

  private async setMigration(s: MigrationState) {
    await this.prisma.integrationSetting.upsert({ where: { key: MIGRATION_KEY }, create: { key: MIGRATION_KEY, value: s as unknown as Prisma.InputJsonValue }, update: { value: s as unknown as Prisma.InputJsonValue } });
  }

  async startMigration(dto: MigrateMediaDto, userId: string) {
    const current = await this.migrationState();
    if (current.status === 'running') throw AppError.conflict('A media migration is already running.');
    this.requireR2();
    if (dto.direction === 'to-r2' && !this.registry.config.lastTest?.ok) throw AppError.invalidState('Run a successful connection test first.');
    const from = dto.direction === 'to-r2' ? 'local' : 'r2';
    const total = await this.prisma.mediaAsset.count({ where: { provider: from, status: { in: ['ready', 'archived'] } } });
    await this.setMigration({ status: 'running', direction: dto.direction, deleteSource: !!dto.deleteSource, total, done: 0, failed: 0, errors: [], startedAt: new Date().toISOString() });
    await this.audit.record({ action: 'integration.media_migration_started', entityType: 'integration', entityId: CLOUDFLARE_KEY, actorId: userId, after: { direction: dto.direction, deleteSource: !!dto.deleteSource, total } });
    await this.jobs.enqueue('migrate-media', dto);
    return this.migrationState();
  }

  async runMigration(dto: MigrateMediaDto) {
    const fromName = dto.direction === 'to-r2' ? 'local' : 'r2';
    const toName = dto.direction === 'to-r2' ? 'r2' : 'local';
    const state = await this.migrationState();
    try {
      const from = this.registry.get(fromName);
      const to = this.registry.get(toName);
      const assets = await this.prisma.mediaAsset.findMany({ where: { provider: fromName, status: { in: ['ready', 'archived'] } }, orderBy: { createdAt: 'asc' } });
      state.total = assets.length;
      for (const a of assets) {
        const keys = [a.objectKey, ...Object.values((a.variants as Variants | null) ?? {}).map((v) => v.key)];
        try {
          for (const key of keys) {
            const body = await from.get(key);
            await to.put(key, body, mimeFor(key, a.mimeType));
            const head = await to.head(key);
            if (!head || head.size !== body.length) throw new Error(`verification failed for ${key}`);
          }
          await this.prisma.mediaAsset.update({ where: { id: a.id }, data: { provider: to.name, bucket: to.bucket } });
          if (dto.deleteSource) for (const key of keys) await from.delete(key).catch(() => undefined);
          state.done++;
        } catch (e) {
          state.failed++;
          if (state.errors.length < 20) state.errors.push(`${a.originalFilename}: ${(e as Error).message.slice(0, 160)}`);
        }
        if ((state.done + state.failed) % 5 === 0) await this.setMigration(state);
      }
      state.status = state.failed ? 'completed_with_errors' : 'completed';
    } catch (e) {
      state.status = 'failed';
      state.errors.push((e as Error).message.slice(0, 200));
    }
    state.finishedAt = new Date().toISOString();
    await this.setMigration(state);
    await this.events.invalidateAll(); // media URLs changed → refresh every public page
    await this.audit.record({ action: 'integration.media_migration_finished', entityType: 'integration', entityId: CLOUDFLARE_KEY, after: { direction: dto.direction, done: state.done, failed: state.failed, status: state.status } });
    this.logger.log(`Media migration ${dto.direction}: ${state.done} moved, ${state.failed} failed`);
  }

  // ── Content backups ──────────────────────────────────────

  private requireBackupTarget(): StorageProvider {
    const t = this.registry.backupTarget;
    if (!t) throw AppError.validation('Configure Cloudflare R2 first.');
    return t;
  }

  /** Everything needed to rebuild the content, without credentials or session secrets. */
  async exportContent() {
    const p = this.prisma;
    const [users, ...rest] = await Promise.all([
      p.user.findMany({ select: { id: true, displayName: true, accountType: true, status: true, mfaEnabled: true, createdAt: true, roles: { select: { role: { select: { name: true } } } } } }),
      p.role.findMany({ include: { permissions: { include: { permission: true } } } }),
      p.siteSetting.findMany(),
      p.navigationItem.findMany(),
      p.page.findMany(),
      p.pageSection.findMany(),
      p.celestialBody.findMany(),
      p.mission.findMany(),
      p.missionUpdate.findMany(),
      p.roadmapItem.findMany(),
      p.missionMilestone.findMany(),
      p.spacecraft.findMany(),
      p.document.findMany(),
      p.article.findMany(),
      p.quizCategory.findMany(),
      p.quiz.findMany(),
      p.question.findMany(),
      p.answerOption.findMany(),
      p.quizAttempt.findMany({ select: { id: true, quizId: true, status: true, startedAt: true, submittedAt: true, scorePoints: true, maximumPoints: true, percentage: true, correctCount: true, totalQuestions: true, elapsedSeconds: true } }),
      p.mediaAsset.findMany(),
      p.bodyMedia.findMany(),
      p.missionMedia.findMany(),
      p.spacecraftMedia.findMany(),
      p.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 50_000 }),
    ]);
    const names = ['roles', 'siteSettings', 'navigationItems', 'pages', 'pageSections', 'celestialBodies', 'missions', 'missionUpdates', 'roadmapItems', 'missionMilestones', 'spacecraft', 'documents', 'articles', 'quizCategories', 'quizzes', 'questions', 'answerOptions', 'quizAttempts', 'mediaAssets', 'bodyMedia', 'missionMedia', 'spacecraftMedia', 'auditLogs'];
    const tables: Record<string, unknown[]> = { users: users.map((u) => ({ ...u, roles: u.roles.map((r) => r.role.name) })) };
    names.forEach((n, i) => (tables[n] = rest[i] as unknown[]));
    return { format: 'hyperxion-content-backup', version: 1, exportedAt: new Date().toISOString(), note: 'Passwords, sessions, MFA secrets and integration credentials are intentionally excluded.', tables };
  }

  async runBackup(trigger: 'manual' | 'scheduled', actorId?: string) {
    if (this.backupRunning) throw AppError.conflict('A backup is already running.');
    const target = this.requireBackupTarget();
    this.backupRunning = true;
    const cfg = this.registry.config;
    try {
      const data = await this.exportContent();
      const json = JSON.stringify(data, (_k, v) => (typeof v === 'bigint' ? Number(v) : v));
      const gz = gzipSync(Buffer.from(json));
      const now = new Date();
      const stamp = now.toISOString().replace(/[:.]/g, '-');
      // Random suffix keeps keys unguessable even if the bucket is publicly readable.
      const key = `${BACKUP_PREFIX}${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/hyperxion-${stamp}-${randomBytes(8).toString('hex')}.json.gz`;
      await target.put(key, gz, 'application/gzip');
      const pruned = await this.prune(target, cfg.backup?.retention ?? 14);
      await this.save({ ...this.registry.config, backup: { ...this.registry.config.backup, lastBackupAt: now.toISOString(), lastBackupKey: key, lastError: null } });
      const counts = Object.fromEntries(Object.entries(data.tables).map(([k, v]) => [k, v.length]));
      await this.audit.record({ action: 'integration.backup_created', entityType: 'integration', entityId: CLOUDFLARE_KEY, actorId: actorId ?? null, after: { trigger, key, bytes: gz.length, pruned } });
      return { key, bytes: gz.length, uncompressedBytes: json.length, tables: counts, pruned };
    } catch (e) {
      const message = (e as Error).message.slice(0, 300);
      await this.save({ ...this.registry.config, backup: { ...this.registry.config.backup, lastError: message } });
      await this.audit.record({ action: 'integration.backup_failed', entityType: 'integration', entityId: CLOUDFLARE_KEY, actorId: actorId ?? null, after: { trigger, message } });
      if (e instanceof AppError) throw e;
      throw new AppError('INTERNAL_ERROR', `Backup failed: ${message}`, HttpStatus.BAD_GATEWAY);
    } finally {
      this.backupRunning = false;
    }
  }

  private async prune(target: StorageProvider, keep: number) {
    const all = (await target.list(BACKUP_PREFIX)).filter((o) => BACKUP_PATTERN.test(o.key)).sort((a, b) => (b.lastModified?.getTime() ?? 0) - (a.lastModified?.getTime() ?? 0) || b.key.localeCompare(a.key));
    const old = all.slice(keep);
    for (const o of old) await target.delete(o.key).catch(() => undefined);
    return old.length;
  }

  async listBackups() {
    const target = this.requireBackupTarget();
    const all = (await target.list(BACKUP_PREFIX)).filter((o) => BACKUP_PATTERN.test(o.key));
    return all.sort((a, b) => b.key.localeCompare(a.key)).map((o) => ({ key: o.key, bytes: o.size, createdAt: o.lastModified }));
  }

  async backupDownloadUrl(key: string, userId: string) {
    if (!BACKUP_PATTERN.test(key)) throw AppError.validation('Invalid backup key.');
    const target = this.requireBackupTarget();
    if (!(await target.head(key))) throw AppError.notFound('Backup');
    await this.audit.record({ action: 'integration.backup_downloaded', entityType: 'integration', entityId: CLOUDFLARE_KEY, actorId: userId, after: { key } });
    return { url: await target.presignGet(key, 300, key.split('/').pop()), expiresInSeconds: 300 };
  }

  /** Hourly check: runs scheduled backups when they are due. */
  @Cron(CronExpression.EVERY_HOUR)
  async scheduledBackup() {
    const b = this.registry.config.backup;
    if (!b?.enabled || !this.registry.backupTarget || this.backupRunning) return;
    const interval = (b.schedule === 'weekly' ? 7 : 1) * 24 * 3600_000;
    const last = b.lastBackupAt ? new Date(b.lastBackupAt).getTime() : 0;
    if (Date.now() - last < interval - 5 * 60_000) return;
    try {
      await this.runBackup('scheduled');
    } catch (e) {
      this.logger.error(`Scheduled backup failed: ${(e as Error).message}`);
    }
  }
}
