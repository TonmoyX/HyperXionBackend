import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { env } from '../../config/env';
import { decryptSecret } from '../../common/utils/crypto';
import { setPublicBase } from '../media-urls';
import { LocalStorageProvider } from './local.storage';
import { S3StorageProvider, r2Endpoint } from './s3.storage';
import type { ProviderName, StorageProvider } from './storage.provider';

export const CLOUDFLARE_KEY = 'cloudflare.r2';

/** Stored Cloudflare R2 configuration (server-only; secret encrypted at rest). */
export interface CloudflareConfig {
  accountId?: string;
  bucket?: string;
  accessKeyId?: string;
  secretEnc?: string;
  publicBaseUrl?: string;
  /** New uploads go to R2 when true. */
  enabled?: boolean;
  backup?: { enabled?: boolean; schedule?: 'daily' | 'weekly'; retention?: number; bucket?: string; lastBackupAt?: string; lastBackupKey?: string; lastError?: string | null };
  lastTest?: { at: string; ok: boolean; results: { step: string; ok: boolean; message?: string }[] };
  corsConfiguredAt?: string;
  /** True when credentials saved in the admin panel should be used instead of BackendHyp/.env. */
  override?: boolean;
}

export type R2Settings = Required<Pick<CloudflareConfig, 'accountId' | 'bucket' | 'accessKeyId' | 'publicBaseUrl'>> & { secretAccessKey: string };

/**
 * Resolves storage providers at runtime. Each media asset records the provider that holds it, so
 * local and Cloudflare R2 files can coexist (e.g. during migration). The admin toggle decides
 * where new uploads go — no restart required.
 */
@Injectable()
export class StorageRegistry implements OnModuleInit {
  private readonly logger = new Logger(StorageRegistry.name);
  readonly local = new LocalStorageProvider();
  private readonly envS3 = env().MEDIA_STORAGE_PROVIDER === 's3' ? new S3StorageProvider() : null;
  private r2: StorageProvider | null = null;
  private r2Backup: StorageProvider | null = null;
  private cfg: CloudflareConfig = {};

  /** Factory hook (overridable in tests) for building an R2 provider from settings. */
  createR2: (s: R2Settings, bucket?: string) => StorageProvider = (s, bucket) =>
    new S3StorageProvider({ name: 'r2', bucket: bucket ?? s.bucket, endpoint: r2Endpoint(s.accountId), region: 'auto', accessKeyId: s.accessKeyId, secretAccessKey: s.secretAccessKey, publicBase: s.publicBaseUrl });

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    setPublicBase('local', env().MEDIA_CDN_BASE_URL);
    if (this.envS3) setPublicBase('s3', env().MEDIA_CDN_BASE_URL);
    await this.reload();
  }

  /** Re-reads the Cloudflare configuration (called after admin changes). */
  async reload() {
    const row = await this.prisma.integrationSetting.findUnique({ where: { key: CLOUDFLARE_KEY } }).catch(() => null);
    this.cfg = (row?.value as CloudflareConfig | undefined) ?? {};
    const settings = this.activeSettings();
    this.r2 = settings ? this.createR2(settings) : null;
    this.r2Backup = settings ? (this.cfg.backup?.bucket ? this.createR2(settings, this.cfg.backup.bucket) : this.r2) : null;
    setPublicBase('r2', settings?.publicBaseUrl ?? null);
    this.logger.log(`Storage: new uploads → ${this.active().name}${this.r2 ? ` (Cloudflare R2 configured from ${this.credentialSource === 'env' ? '.env' : 'admin panel'})` : ''}`);
  }

  /** Credentials from BackendHyp/.env (used unless the admin panel saved an override). */
  envSettings(): R2Settings | null {
    const e = env();
    if (!e.CLOUDFLARE_R2_ACCOUNT_ID || !e.CLOUDFLARE_R2_BUCKET || !e.CLOUDFLARE_R2_ACCESS_KEY_ID || !e.CLOUDFLARE_R2_SECRET_ACCESS_KEY || !e.CLOUDFLARE_R2_PUBLIC_URL) return null;
    return { accountId: e.CLOUDFLARE_R2_ACCOUNT_ID.toLowerCase(), bucket: e.CLOUDFLARE_R2_BUCKET, accessKeyId: e.CLOUDFLARE_R2_ACCESS_KEY_ID, secretAccessKey: e.CLOUDFLARE_R2_SECRET_ACCESS_KEY, publicBaseUrl: e.CLOUDFLARE_R2_PUBLIC_URL.replace(/\/$/, '') };
  }

  /** Where the R2 credentials come from. */
  get credentialSource(): 'env' | 'admin' | null {
    if (this.adminSettings()) return 'admin';
    return this.envSettings() ? 'env' : null;
  }

  /** Admin-panel credentials, when they are in effect (always without .env; with .env only as an explicit override). */
  private adminSettings(): R2Settings | null {
    if (this.envSettings() && !this.cfg.override) return null;
    return this.settings(this.cfg);
  }

  /** Active R2 credentials (admin override, else .env, else admin panel). */
  activeSettings(): R2Settings | null {
    return this.adminSettings() ?? this.envSettings();
  }

  settings(cfg: CloudflareConfig): R2Settings | null {
    if (!cfg.accountId || !cfg.bucket || !cfg.accessKeyId || !cfg.secretEnc || !cfg.publicBaseUrl) return null;
    try {
      return { accountId: cfg.accountId, bucket: cfg.bucket, accessKeyId: cfg.accessKeyId, publicBaseUrl: cfg.publicBaseUrl, secretAccessKey: decryptSecret(cfg.secretEnc) };
    } catch {
      this.logger.error('Cloudflare secret could not be decrypted (was SESSION_SECRET rotated?). Re-enter it in the admin panel.');
      return null;
    }
  }

  get config(): CloudflareConfig {
    return this.cfg;
  }

  get cloudflare(): StorageProvider | null {
    return this.r2;
  }

  get backupTarget(): StorageProvider | null {
    return this.r2Backup;
  }

  /** Provider for new uploads. */
  active(): StorageProvider {
    if (this.cfg.enabled && this.r2) return this.r2;
    return this.envS3 ?? this.local;
  }

  /** Provider that holds an existing asset. */
  get(name: string): StorageProvider {
    if (name === 'r2') {
      if (!this.r2) throw new Error('This file is stored on Cloudflare R2, but R2 is not configured.');
      return this.r2;
    }
    if (name === 's3') {
      if (!this.envS3) throw new Error('This file is stored on S3, but S3 is not configured.');
      return this.envS3;
    }
    return this.local;
  }

  has(name: ProviderName): boolean {
    return name === 'local' || (name === 'r2' && !!this.r2) || (name === 's3' && !!this.envS3);
  }
}
