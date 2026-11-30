import type { MediaKind } from '@prisma/client';

export interface MediaRule {
  kind: MediaKind;
  ext: string;
  maxBytes: number;
}

const MB = 1024 * 1024;

/** Allowed upload types. SVG is excluded because it can carry script. */
export const ALLOWED_MEDIA: Record<string, MediaRule> = {
  'image/jpeg': { kind: 'image', ext: 'jpg', maxBytes: 20 * MB },
  'image/png': { kind: 'image', ext: 'png', maxBytes: 20 * MB },
  'image/webp': { kind: 'image', ext: 'webp', maxBytes: 20 * MB },
  'image/avif': { kind: 'image', ext: 'avif', maxBytes: 20 * MB },
  'image/gif': { kind: 'image', ext: 'gif', maxBytes: 10 * MB },
  'video/mp4': { kind: 'video', ext: 'mp4', maxBytes: 250 * MB },
  'video/webm': { kind: 'video', ext: 'webm', maxBytes: 250 * MB },
  'application/pdf': { kind: 'document', ext: 'pdf', maxBytes: 100 * MB },
  'audio/mpeg': { kind: 'audio', ext: 'mp3', maxBytes: 30 * MB },
  'audio/ogg': { kind: 'audio', ext: 'ogg', maxBytes: 30 * MB },
  'audio/mp4': { kind: 'audio', ext: 'm4a', maxBytes: 30 * MB },
  'audio/wav': { kind: 'audio', ext: 'wav', maxBytes: 60 * MB },
};

/** Detects the real file type from its leading bytes (file signature / "magic numbers"). */
export function sniffMime(head: Buffer): string | null {
  const b = head;
  const ascii = (start: number, len: number) => b.subarray(start, start + len).toString('latin1');
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.length >= 6 && (ascii(0, 6) === 'GIF87a' || ascii(0, 6) === 'GIF89a')) return 'image/gif';
  if (b.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') return 'image/webp';
  if (b.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WAVE') return 'audio/wav';
  if (b.length >= 4 && ascii(0, 4) === 'OggS') return 'audio/ogg';
  if (b.length >= 3 && ascii(0, 3) === 'ID3') return 'audio/mpeg';
  // MPEG audio frame sync (11 set bits) without an ID3 tag; layer bits must not be 00.
  if (b.length >= 2 && b[0] === 0xff && (b[1] & 0xe0) === 0xe0 && (b[1] & 0x06) !== 0) return 'audio/mpeg';
  if (b.length >= 5 && ascii(0, 5) === '%PDF-') return 'application/pdf';
  if (b.length >= 4 && b.readUInt32BE(0) === 0x1a45dfa3) return 'video/webm';
  if (b.length >= 12 && ascii(4, 4) === 'ftyp') {
    const brand = ascii(8, 4);
    if (brand === 'avif' || brand === 'avis') return 'image/avif';
    if (brand === 'M4A ' || brand === 'M4B ') return 'audio/mp4';
    return 'video/mp4';
  }
  return null;
}

export function validateDeclaredUpload(mimeType: string, byteSize: number): { ok: true; rule: MediaRule } | { ok: false; reason: string } {
  const rule = ALLOWED_MEDIA[mimeType];
  if (!rule) return { ok: false, reason: `File type ${mimeType} is not allowed.` };
  if (!Number.isFinite(byteSize) || byteSize <= 0) return { ok: false, reason: 'File size must be positive.' };
  if (byteSize > rule.maxBytes) return { ok: false, reason: `File exceeds the ${Math.round(rule.maxBytes / MB)} MB limit for ${mimeType}.` };
  return { ok: true, rule };
}
