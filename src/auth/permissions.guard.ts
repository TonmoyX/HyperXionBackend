import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AppError } from '../common/http/app-error';
import { REQUIRED_PERMISSIONS } from './decorators';
import type { PermissionKey } from './permissions';

/** Enforces permission keys server-side. Hiding a UI button is not authorization. */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<PermissionKey[]>(REQUIRED_PERMISSIONS, [ctx.getHandler(), ctx.getClass()]) ?? [];
    if (required.length === 0) return true;
    const admin = ctx.switchToHttp().getRequest<Request>().admin;
    if (!admin) throw AppError.unauthenticated();
    const granted = new Set(admin.permissions);
    const missing = required.filter((p) => !granted.has(p));
    if (missing.length) throw AppError.forbidden();
    return true;
  }
}
