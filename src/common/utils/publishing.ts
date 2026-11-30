import type { ContentStatus } from '@prisma/client';

/** A record is publicly visible when published and its publish time has arrived. */
export function isPublic(rec: { status: ContentStatus; publishedAt: Date | null } | null | undefined): boolean {
  if (!rec || rec.status !== 'published') return false;
  return !rec.publishedAt || rec.publishedAt <= new Date();
}

/** Data for a publish action. A future publishedAt schedules the publication. */
export function publishData(current: { publishedAt: Date | null }, at?: Date | null) {
  return { status: 'published' as const, publishedAt: at ?? current.publishedAt ?? new Date() };
}
