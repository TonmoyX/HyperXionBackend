import { env } from '../config/env';
import type { ProviderName } from './storage/storage.provider';

/** Public base URL per storage provider (e.g. local /media, Cloudflare R2 custom domain). */
const bases = new Map<string, string>();

export function setPublicBase(provider: ProviderName, base: string | null) {
  if (base) bases.set(provider, base.replace(/\/$/, ''));
  else bases.delete(provider);
}

/** Builds the public URL of an object for the provider that stores it. */
export function mediaUrl(key: string, provider: string = 'local'): string {
  const base = bases.get(provider) ?? env().MEDIA_CDN_BASE_URL.replace(/\/$/, '');
  return `${base}/${key}`;
}
