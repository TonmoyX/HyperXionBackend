import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutBucketCorsCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '../../config/env';
import type { ListedObject, ObjectInfo, PresignedUpload, ProviderName, StorageProvider } from './storage.provider';

export interface S3Config {
  name: Extract<ProviderName, 's3' | 'r2'>;
  bucket: string;
  endpoint?: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicBase: string;
}

/** Cloudflare R2 S3-compatible endpoint for an account. */
export const r2Endpoint = (accountId: string) => `https://${accountId}.r2.cloudflarestorage.com`;

/** Amazon S3 / Cloudflare R2 storage. Credentials stay server-side; browsers get short-lived URLs. */
export class S3StorageProvider implements StorageProvider {
  readonly name: Extract<ProviderName, 's3' | 'r2'>;
  readonly bucket: string;
  private readonly client: S3Client;
  private readonly base: string;

  constructor(cfg?: S3Config) {
    const c = cfg ?? S3StorageProvider.fromEnv();
    this.name = c.name;
    this.bucket = c.bucket;
    this.base = c.publicBase.replace(/\/$/, '');
    this.client = new S3Client({
      region: c.region,
      endpoint: c.endpoint,
      forcePathStyle: Boolean(c.endpoint),
      credentials: { accessKeyId: c.accessKeyId, secretAccessKey: c.secretAccessKey },
      maxAttempts: 3,
    });
  }

  static fromEnv(): S3Config {
    const e = env();
    return {
      name: 's3',
      bucket: e.MEDIA_STORAGE_BUCKET,
      endpoint: e.MEDIA_STORAGE_ENDPOINT,
      region: e.MEDIA_STORAGE_REGION,
      accessKeyId: e.MEDIA_STORAGE_ACCESS_KEY ?? '',
      secretAccessKey: e.MEDIA_STORAGE_SECRET_KEY ?? '',
      publicBase: e.MEDIA_CDN_BASE_URL,
    };
  }

  async createUploadUrl(key: string, mimeType: string, byteSize: number, ttlSeconds: number): Promise<PresignedUpload> {
    const cmd = new PutObjectCommand({ Bucket: this.bucket, Key: key, ContentType: mimeType, ContentLength: byteSize });
    const url = await getSignedUrl(this.client, cmd, { expiresIn: ttlSeconds });
    return { url, method: 'PUT', headers: { 'content-type': mimeType }, expiresAt: new Date(Date.now() + ttlSeconds * 1000) };
  }

  async head(key: string): Promise<ObjectInfo | null> {
    try {
      const r = await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }));
      return { size: Number(r.ContentLength ?? 0), contentType: r.ContentType };
    } catch {
      return null;
    }
  }

  async get(key: string): Promise<Buffer> {
    const r = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    return Buffer.from(await r.Body!.transformToByteArray());
  }

  async getRange(key: string, bytes: number): Promise<Buffer> {
    const r = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key, Range: `bytes=0-${bytes - 1}` }));
    return Buffer.from(await r.Body!.transformToByteArray());
  }

  async put(key: string, body: Buffer, contentType: string): Promise<void> {
    const immutable = key.startsWith('uploads/') || key.startsWith('variants/');
    await this.client.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: contentType, ...(immutable && { CacheControl: 'public, max-age=31536000, immutable' }) }),
    );
  }

  async delete(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }

  publicUrl(key: string): string {
    return `${this.base}/${key}`;
  }

  async ping(): Promise<boolean> {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
      return true;
    } catch {
      return false;
    }
  }

  async list(prefix: string): Promise<ListedObject[]> {
    const out: ListedObject[] = [];
    let token: string | undefined;
    do {
      const r = await this.client.send(new ListObjectsV2Command({ Bucket: this.bucket, Prefix: prefix, ContinuationToken: token }));
      for (const o of r.Contents ?? []) if (o.Key) out.push({ key: o.Key, size: Number(o.Size ?? 0), lastModified: o.LastModified ?? null });
      token = r.IsTruncated ? r.NextContinuationToken : undefined;
    } while (token);
    return out;
  }

  async presignGet(key: string, ttlSeconds: number, downloadName?: string): Promise<string> {
    const cmd = new GetObjectCommand({ Bucket: this.bucket, Key: key, ...(downloadName && { ResponseContentDisposition: `attachment; filename="${downloadName.replace(/"/g, '')}"` }) });
    return getSignedUrl(this.client, cmd, { expiresIn: ttlSeconds });
  }

  /** Allows browsers on our origins to PUT directly via pre-signed URLs (needs a token with bucket admin rights). */
  async configureCors(origins: string[]): Promise<void> {
    await this.client.send(
      new PutBucketCorsCommand({
        Bucket: this.bucket,
        CORSConfiguration: { CORSRules: [{ AllowedOrigins: origins, AllowedMethods: ['GET', 'PUT', 'HEAD'], AllowedHeaders: ['content-type'], ExposeHeaders: ['ETag'], MaxAgeSeconds: 3600 }] },
      }),
    );
  }
}
