import { applyDecorators, createParamDecorator, ExecutionContext, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiSecurity } from '@nestjs/swagger';
import type { Request } from 'express';
import type { PermissionKey } from './permissions';
import { SessionGuard } from './session.guard';
import { PermissionsGuard } from './permissions.guard';
import { CsrfGuard } from './csrf.guard';
import type { AuthenticatedAdmin } from './session.types';

export const REQUIRED_PERMISSIONS = 'hx:required-permissions';
export const ALLOW_MFA_PENDING = 'hx:allow-mfa-pending';

/** Marks an endpoint as admin-only: valid session + CSRF on writes + listed permissions. */
export function AdminRoute(...permissions: PermissionKey[]) {
  return applyDecorators(
    SetMetadata(REQUIRED_PERMISSIONS, permissions),
    UseGuards(SessionGuard, CsrfGuard, PermissionsGuard),
    ApiCookieAuth('session'),
    ApiSecurity('csrf'),
  );
}

/** Allow access before MFA is completed (used by MFA setup/verify and session endpoints). */
export const AllowMfaPending = () => SetMetadata(ALLOW_MFA_PENDING, true);

export const CurrentAdmin = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthenticatedAdmin => {
  return ctx.switchToHttp().getRequest<Request>().admin!;
});
