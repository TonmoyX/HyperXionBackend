import { mkdir, readFile, readdir, rm, rmdir, stat, writeFile, open } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { env } from '../../config/env';
import { hmac, safeEqual } from '../../common/utils/crypto';
import type { ListedObject, ObjectInfo, PresignedUpload, ProviderName, StorageProvider } from './storage.provider';

export interface LocalUploadClaims {
  key: string;
  mime: string;
  size: number;
  exp: number;
}

export interface LocalOptions {
  name?: ProviderName;
  bucket?: string;
  root?: string;
  publicBase?: string;
}

/**
 * Storage on local disk (development, or a fallback). Mimics S3 pre-signed PUT uploads with
 * HMAC-signed, short-lived upload tokens so the admin flow is identical across environments.
 */
export class LocalStorageProvider implements StorageProvider {
  readonly name: ProviderName;
  readonly bucket: string;
  readonly root: string;
  private readonly base: string;

  constructor(opts: LocalOptions = {}) {
    this.name = opts.name ?? 'local';
    this.bucket = opts.bucket ?? env().MEDIA_STORAGE_BUCKET;
    this.root = resolve(opts.root ?? env().MEDIA_LOCAL_DIR, this.bucket);
    this.base = (opts.publicBase ?? env().MEDIA_CDN_BASE_URL).replace(/\/$/, '');
  }

  path(key: string): string {
    const full = resolve(this.root, key);
    if (!full.startsWith(this.root + sep)) throw new Error('Invalid object key');
    return full;
  }

  async createUploadUrl(key: string, mimeType: string, byteSize: number, ttlSeconds: number): Promise<PresignedUpload> {
    const claims: LocalUploadClaims = { key, mime: mimeType, size: byteSize, exp: Date.now() + ttlSeconds * 1000 };
    const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
    const token = `${payload}.${hmac(payload, 'local-upload')}`;
    return { url: `/api/v1/media/local-upload/${token}`, method: 'PUT', headers: { 'content-type': mimeType }, expiresAt: new Date(claims.exp) };
  }

  static verifyUploadToken(token: string): LocalUploadClaims | null {
    const [payload, sig] = token.split('.');
    if (!payload || !sig || !safeEqual(sig, hmac(payload, 'local-upload'))) return null;
    try {
      const claims = JSON.parse(Buffer.from(payload, 'base64url').toString()) as LocalUploadClaims;
      return claims.exp > Date.now() ? claims : null;
    } catch {
      return null;
    }
  }

  async head(key: string): Promise<ObjectInfo | null> {
    try {
      const s = await stat(this.path(key));
      return s.isFile() ? { size: s.size } : null;
    } catch {
      return null;
    }
  }

  get(key: string): Promise<Buffer> {
    return readFile(this.path(key));
  }

  async getRange(key: string, bytes: number): Promise<Buffer> {
    const fh = await open(this.path(key), 'r');
    try {
      const buf = Buffer.alloc(bytes);
      const { bytesRead } = await fh.read(buf, 0, bytes, 0);
      return buf.subarray(0, bytesRead);
    } finally {
      await fh.close();
    }
  }

  async put(key: string, body: Buffer): Promise<void> {
    const p = this.path(key);
    await mkdir(dirname(p), { recursive: true });
    await writeFile(p, body);
  }

  async delete(key: string): Promise<void> {
    const p = this.path(key);
    await rm(p, { force: true });
    // Remove now-empty parent folders (e.g. variants/<id>/), never going above the bucket root.
    let dir = dirname(p);
    while (dir.startsWith(this.root + sep) && dir !== this.root) {
      try {
        await rmdir(dir);
      } catch {
        break;
      }
      dir = dirname(dir);
    }
  }

  publicUrl(key: string): string {
    return `${this.base}/${key}`;
  }

  async ping(): Promise<boolean> {
    try {
      await mkdir(this.root, { recursive: true });
      return true;
    } catch {
      return false;
    }
  }

  async list(prefix: string): Promise<ListedObject[]> {
    const start = this.path(prefix.replace(/\/$/, '') || '.').replace(/\/\.$/, '');
    const out: ListedObject[] = [];
    const walk = async (dir: string) => {
      let entries;
      try {
        entries = await readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const e of entries) {
        const full = join(dir, e.name);
        if (e.isDirectory()) await walk(full);
        else {
          const s = await stat(full);
          out.push({ key: relative(this.root, full).split(sep).join('/'), size: s.size, lastModified: s.mtime });
        }
      }
    };
    await walk(start);
    return out;
  }

  async presignGet(key: string): Promise<string> {
    return this.publicUrl(key);
  }

  get staticRoot() {
    return this.root;
  }
}
