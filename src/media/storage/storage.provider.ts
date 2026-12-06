export interface PresignedUpload {
  url: string;
  method: 'PUT';
  headers: Record<string, string>;
  expiresAt: Date;
}

export interface ObjectInfo {
  size: number;
  contentType?: string;
}

export interface ListedObject {
  key: string;
  size: number;
  lastModified: Date | null;
}

export type ProviderName = 'local' | 's3' | 'r2';

/** Object storage abstraction. Media binaries never live in PostgreSQL. */
export interface StorageProvider {
  readonly name: ProviderName;
  readonly bucket: string;
  createUploadUrl(key: string, mimeType: string, byteSize: number, ttlSeconds: number): Promise<PresignedUpload>;
  head(key: string): Promise<ObjectInfo | null>;
  get(key: string): Promise<Buffer>;
  getRange(key: string, bytes: number): Promise<Buffer>;
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  delete(key: string): Promise<void>;
  publicUrl(key: string): string;
  ping(): Promise<boolean>;
  /** Lists objects under a prefix (used for backups). */
  list(prefix: string): Promise<ListedObject[]>;
  /** Short-lived private download URL (works even when the bucket is not public). */
  presignGet(key: string, ttlSeconds: number, downloadName?: string): Promise<string>;
}

/** @deprecated kept for DI compatibility; use StorageRegistry. */
export const STORAGE_PROVIDER = Symbol('STORAGE_PROVIDER');
