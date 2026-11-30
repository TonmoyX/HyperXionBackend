/** Returned by services for list endpoints; the response interceptor maps it to { data, meta }. */
export class Paginated<T> {
  constructor(
    public readonly items: T[],
    public readonly total: number,
    public readonly page: number,
    public readonly limit: number,
    /** Additional values merged into the response `meta` (e.g. summaries). */
    public readonly extra?: Record<string, unknown>,
  ) {}
}

export const MAX_PAGE_SIZE = 100;

export function pageArgs(page?: number, limit?: number) {
  const p = Math.max(1, Math.floor(page ?? 1));
  const l = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(limit ?? 20)));
  return { page: p, limit: l, skip: (p - 1) * l, take: l };
}
