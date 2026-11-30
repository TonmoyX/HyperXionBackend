import type { MediaAsset } from '@prisma/client';
import { mediaUrl } from './media-urls';

export { mediaUrl };
export type Variants = Record<string, { key: string; width: number; height: number; format: string }>;

/** Public-safe media representation (never includes bucket internals beyond URLs). */
export function presentMedia(asset: Pick<MediaAsset, 'id' | 'objectKey' | 'provider' | 'kind' | 'mimeType' | 'width' | 'height' | 'altText' | 'caption' | 'credit' | 'license' | 'sourceUrl' | 'variants' | 'status'> | null | undefined) {
  // Archived assets stay visible where already attached; they just cannot be newly attached.
  if (!asset || (asset.status !== 'ready' && asset.status !== 'archived')) return null;
  const variants = (asset.variants as Variants | null) ?? {};
  return {
    id: asset.id,
    kind: asset.kind,
    mimeType: asset.mimeType,
    url: mediaUrl(asset.objectKey, asset.provider),
    width: asset.width,
    height: asset.height,
    altText: asset.altText,
    caption: asset.caption,
    credit: asset.credit,
    license: asset.license,
    sourceUrl: asset.sourceUrl,
    variants: Object.fromEntries(
      Object.entries(variants).map(([name, v]) => [name, { url: mediaUrl(v.key, asset.provider), width: v.width, height: v.height, format: v.format }]),
    ),
  };
}

export type PublicMedia = NonNullable<ReturnType<typeof presentMedia>>;
