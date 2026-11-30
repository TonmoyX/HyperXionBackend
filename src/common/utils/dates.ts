/** Accepts ISO date strings (YYYY-MM-DD or full ISO) and returns a Date or null/undefined. */
export function toDate(v: string | Date | null | undefined): Date | null | undefined {
  if (v === undefined) return undefined;
  if (v === null || v === '') return null;
  return v instanceof Date ? v : new Date(v);
}

const notInFuture = () => ({ OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }] });

/**
 * Prisma filter for records that are publicly visible right now (published, publish time reached).
 * Uses AND so callers can still add their own OR clause safely.
 */
export function publishedNow() {
  return { status: 'published' as const, AND: [notInFuture()] };
}

/** Same rule for missions, whose publication state lives in `publishingStatus`. */
export function missionPublishedNow() {
  return { publishingStatus: 'published' as const, AND: [notInFuture()] };
}
