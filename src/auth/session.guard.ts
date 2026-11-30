import { CanActivate, ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AppError } from '../common/http/app-error';
import { RequestContext } from '../common/context/request-context';
import { env } from '../config/env';
import { SessionService } from './session.service';
import { sessionCookieName } from './cookies';
import { ALLOW_MFA_PENDING } from './decorators';

/** Requires a valid, unexpired, unrevoked admin session (and completed MFA where required). */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly sessions: SessionService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<Request>();
    const token = req.cookies?.[sessionCookieName()];
    if (!token) throw AppError.unauthenticated();

    const resolved = await this.sessions.resolve(token);
    if (!resolved) throw AppError.unauthenticated('Your session has expired. Please sign in again.');

    req.admin = resolved.admin;
    req.adminSession = resolved.session;
    RequestContext.setUser(resolved.admin.id);

    const allowPending = this.reflector.getAllAndOverride<boolean>(ALLOW_MFA_PENDING, [ctx.getHandler(), ctx.getClass()]);
    if (!allowPending) {
      if (resolved.admin.mfaEnabled && !resolved.session.mfaVerified) {
        throw new AppError('MFA_REQUIRED', 'Multi-factor verification is required.', HttpStatus.FORBIDDEN);
      }
      if (env().MFA_REQUIRED && !resolved.admin.mfaEnabled) {
        throw new AppError('MFA_SETUP_REQUIRED', 'Multi-factor authentication must be configured before continuing.', HttpStatus.FORBIDDEN);
      }
    }
    return true;
  }
}
