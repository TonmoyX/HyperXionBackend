import type { CookieOptions } from 'express';
import { env } from '../config/env';

/**
 * Production uses the host-only `__Host-` prefix, which browsers only accept with Secure + Path=/
 * and no Domain. Local HTTP development falls back to a non-prefixed name.
 */
export function sessionCookieName(): string {
  return secureCookies() ? '__Host-hx_admin_session' : 'hx_admin_session';
}

export function secureCookies(): boolean {
  return ['production', 'staging'].includes(env().NODE_ENV);
}

export function sessionCookieOptions(expires: Date): CookieOptions {
  return { httpOnly: true, secure: secureCookies(), sameSite: 'strict', path: '/', expires };
}
