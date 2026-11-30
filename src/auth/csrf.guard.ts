import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { AppError } from '../common/http/app-error';
import { env } from '../config/env';
import { hmac, safeEqual } from '../common/utils/crypto';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function csrfTokenFor(sessionId: string): string {
  return hmac(sessionId, 'csrf');
}

export function isAllowedOrigin(req: Request): boolean {
  const origin = req.header('origin') ?? refererOrigin(req.header('referer'));
  if (!origin) return true; // non-browser clients (no ambient cookies unless explicitly sent)
  const allowed = env()
    .ALLOWED_ORIGINS.split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const self = `${req.protocol}://${req.get('host')}`;
  return origin === self || allowed.includes(origin);
}

function refererOrigin(referer?: string): string | undefined {
  if (!referer) return undefined;
  try {
    return new URL(referer).origin;
  } catch {
    return undefined;
  }
}

/**
 * CSRF protection for cookie-authenticated writes:
 *  1. Origin / Referer must be an allowed origin.
 *  2. `X-CSRF-Token` header must equal HMAC(sessionId) — obtainable only by reading /auth/session.
 * Must run after SessionGuard.
 */
@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<Request>();
    if (SAFE_METHODS.has(req.method)) return true;
    if (!isAllowedOrigin(req)) throw new AppError('CSRF_INVALID', 'Request origin is not allowed.', HttpStatus.FORBIDDEN);
    const session = req.adminSession;
    const token = req.header('x-csrf-token');
    if (!session || !token || !safeEqual(token, csrfTokenFor(session.id))) {
      throw new AppError('CSRF_INVALID', 'Invalid or missing CSRF token.', HttpStatus.FORBIDDEN);
    }
    return true;
  }
}
