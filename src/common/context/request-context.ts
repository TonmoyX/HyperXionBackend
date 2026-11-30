import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID, createHmac } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { env } from '../../config/env';

export interface RequestContextData {
  requestId: string;
  ip?: string;
  userId?: string;
}

const storage = new AsyncLocalStorage<RequestContextData>();

export const RequestContext = {
  get(): RequestContextData | undefined {
    return storage.getStore();
  },
  requestId(): string | undefined {
    return storage.getStore()?.requestId;
  },
  setUser(userId: string) {
    const store = storage.getStore();
    if (store) store.userId = userId;
  },
  run<T>(data: RequestContextData, fn: () => T): T {
    return storage.run(data, fn);
  },
};

/** IPs are stored only as keyed hashes (privacy-preserving, still correlatable). */
export function hashIp(ip?: string | null): string | undefined {
  if (!ip) return undefined;
  return createHmac('sha256', env().SESSION_SECRET).update(`ip:${ip}`).digest('hex').slice(0, 32);
}

export function requestContextMiddleware(req: Request, res: Response, next: NextFunction) {
  const incoming = req.header('x-request-id');
  const requestId = incoming && /^[\w-]{8,64}$/.test(incoming) ? incoming : randomUUID();
  res.setHeader('x-request-id', requestId);
  (req as Request & { requestId: string }).requestId = requestId;
  storage.run({ requestId, ip: req.ip }, () => next());
}
