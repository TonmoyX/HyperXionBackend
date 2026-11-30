import { z } from 'zod';

const bool = z
  .union([z.boolean(), z.string()])
  .transform((v) => (typeof v === 'boolean' ? v : ['1', 'true', 'yes', 'on'].includes(v.toLowerCase())));

const emptyToUndefined = (v: unknown) => (v === '' ? undefined : v);

/** Required variables are validated at startup; the process refuses to boot on invalid config. */
export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    LOG_LEVEL: z.enum(['error', 'warn', 'log', 'debug', 'verbose']).default('log'),
    DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
    // Direct (non-pooled) connection used by `prisma migrate`; the API itself only uses DATABASE_URL.
    DIRECT_URL: z.preprocess(emptyToUndefined, z.string().optional()),
    REDIS_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
    SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must be at least 32 characters'),
    SESSION_TTL_HOURS: z.coerce.number().positive().default(12),
    MFA_REQUIRED: bool.default(false),
    ALLOWED_ORIGINS: z.string().default('http://localhost:3000,http://localhost:3001'),
    ADMIN_BOOTSTRAP_EMAIL: z.preprocess(emptyToUndefined, z.string().email().optional()),
    ADMIN_BOOTSTRAP_PASSWORD: z.preprocess(emptyToUndefined, z.string().optional()),
    MEDIA_STORAGE_PROVIDER: z.enum(['local', 's3']).default('local'),
    MEDIA_STORAGE_BUCKET: z.string().default('hyperxion-media-dev'),
    MEDIA_STORAGE_ACCESS_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
    MEDIA_STORAGE_SECRET_KEY: z.preprocess(emptyToUndefined, z.string().optional()),
    MEDIA_STORAGE_ENDPOINT: z.preprocess(emptyToUndefined, z.string().url().optional()),
    MEDIA_STORAGE_REGION: z.string().default('auto'),
    MEDIA_LOCAL_DIR: z.string().default('./storage'),
    MEDIA_CDN_BASE_URL: z.string().url().default('http://localhost:4000/media'),
    // Cloudflare R2 (optional). When all five are set, R2 credentials come from here instead of the admin panel.
    CLOUDFLARE_R2_ACCOUNT_ID: z.preprocess(emptyToUndefined, z.string().regex(/^[a-f0-9]{32}$/i, 'must be the 32-character Cloudflare account ID').optional()),
    CLOUDFLARE_R2_BUCKET: z.preprocess(emptyToUndefined, z.string().regex(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/, 'bucket names use 3–63 lowercase letters, digits and hyphens').optional()),
    CLOUDFLARE_R2_ACCESS_KEY_ID: z.preprocess(emptyToUndefined, z.string().min(16).optional()),
    CLOUDFLARE_R2_SECRET_ACCESS_KEY: z.preprocess(emptyToUndefined, z.string().min(16).optional()),
    CLOUDFLARE_R2_PUBLIC_URL: z.preprocess(emptyToUndefined, z.string().url('must be a full URL, e.g. https://pub-xxxx.r2.dev').optional()),
    NEXT_PUBLIC_SITE_URL: z.string().url().default('http://localhost:3000'),
    API_PUBLIC_URL: z.string().url().default('http://localhost:4000'),
    FRONTEND_REVALIDATE_URL: z.preprocess(emptyToUndefined, z.string().url().optional()),
    REVALIDATE_SECRET: z.preprocess(emptyToUndefined, z.string().min(16).optional()),
    API_DOCS_ENABLED: bool.default(true),
  })
  .superRefine((env, ctx) => {
    if (env.MEDIA_STORAGE_PROVIDER === 's3') {
      for (const key of ['MEDIA_STORAGE_ACCESS_KEY', 'MEDIA_STORAGE_SECRET_KEY'] as const) {
        if (!env[key]) ctx.addIssue({ code: 'custom', path: [key], message: `${key} is required for s3 storage` });
      }
    }
    const r2Keys = ['CLOUDFLARE_R2_ACCOUNT_ID', 'CLOUDFLARE_R2_BUCKET', 'CLOUDFLARE_R2_ACCESS_KEY_ID', 'CLOUDFLARE_R2_SECRET_ACCESS_KEY', 'CLOUDFLARE_R2_PUBLIC_URL'] as const;
    const r2Set = r2Keys.filter((k) => env[k]);
    if (r2Set.length > 0 && r2Set.length < r2Keys.length) {
      for (const k of r2Keys) if (!env[k]) ctx.addIssue({ code: 'custom', path: [k], message: 'Set all CLOUDFLARE_R2_* values, or leave them all empty' });
    }
    if (env.NODE_ENV === 'production') {
      if (!env.MFA_REQUIRED) ctx.addIssue({ code: 'custom', path: ['MFA_REQUIRED'], message: 'MFA must be required in production' });
    }
  });

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return parsed.data;
}

let cached: Env | undefined;
/** Typed access to validated env, usable outside Nest DI (CLI scripts, helpers). */
export function env(): Env {
  if (!cached) cached = validateEnv(process.env);
  return cached;
}

export const isProd = () => env().NODE_ENV === 'production';
