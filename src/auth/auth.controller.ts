import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { env } from '../config/env';
import { AppError } from '../common/http/app-error';
import { AuthService } from './auth.service';
import { SessionService } from './session.service';
import { ChangePasswordDto, LoginDto, MfaCodeDto } from './dto/auth.dto';
import { sessionCookieName, sessionCookieOptions } from './cookies';
import { CsrfGuard, csrfTokenFor, isAllowedOrigin } from './csrf.guard';
import { SessionGuard } from './session.guard';
import { AllowMfaPending } from './decorators';
import { AuditService } from '../audit-logs/audit.service';

/** Admin authentication. There is intentionally no public registration endpoint. */
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
    private readonly audit: AuditService,
  ) {}

  @Post('login')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  async login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    if (!isAllowedOrigin(req)) throw AppError.forbidden('Request origin is not allowed.');
    // Rotate: revoke any session presented with this login request.
    const existing = req.cookies?.[sessionCookieName()];
    if (existing) {
      const resolved = await this.sessions.resolve(existing);
      if (resolved) await this.sessions.revoke(resolved.session.id);
    }
    const result = await this.auth.login(dto.email, dto.password, { ip: req.ip, userAgent: req.header('user-agent') });
    res.cookie(sessionCookieName(), result.token, sessionCookieOptions(result.session.expiresAt));
    return {
      mfaRequired: result.mfaRequired,
      mfaSetupRequired: !result.mfaRequired && env().MFA_REQUIRED,
      csrfToken: csrfTokenFor(result.session.id),
      expiresAt: result.session.expiresAt,
    };
  }

  @Post('logout')
  @HttpCode(200)
  @AllowMfaPending()
  @UseGuards(SessionGuard, CsrfGuard)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.sessions.revoke(req.adminSession!.id);
    await this.audit.record({ action: 'auth.logout', entityType: 'user', entityId: req.admin!.id });
    res.clearCookie(sessionCookieName(), { path: '/' });
    return { loggedOut: true };
  }

  @Get('session')
  @AllowMfaPending()
  @UseGuards(SessionGuard)
  session(@Req() req: Request) {
    const admin = req.admin!;
    const s = req.adminSession!;
    return {
      user: admin,
      session: { expiresAt: s.expiresAt, mfaVerified: s.mfaVerified },
      mfaRequired: admin.mfaEnabled && !s.mfaVerified,
      mfaSetupRequired: env().MFA_REQUIRED && !admin.mfaEnabled,
      csrfToken: csrfTokenFor(s.id),
    };
  }

  @Post('change-password')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @UseGuards(SessionGuard, CsrfGuard)
  async changePassword(@Body() dto: ChangePasswordDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.changePassword(req.admin!.id, dto.currentPassword, dto.newPassword);
    res.clearCookie(sessionCookieName(), { path: '/' });
    return { changed: true, reauthenticate: true };
  }

  @Post('mfa/setup')
  @HttpCode(200)
  @AllowMfaPending()
  @UseGuards(SessionGuard, CsrfGuard)
  async mfaSetup(@Req() req: Request) {
    const admin = req.admin!;
    // Re-configuring an existing MFA requires a verified session.
    if (admin.mfaEnabled && !req.adminSession!.mfaVerified) throw AppError.forbidden('Verify your current MFA first.');
    return this.auth.beginMfaSetup(admin.id);
  }

  @Post('mfa/verify')
  @HttpCode(200)
  @Throttle({ default: { limit: 6, ttl: 60_000 } })
  @AllowMfaPending()
  @UseGuards(SessionGuard, CsrfGuard)
  async mfaVerify(@Body() dto: MfaCodeDto, @Req() req: Request) {
    const admin = req.admin!;
    const session = req.adminSession!;
    await this.auth.verifyMfa(admin, session, dto.code);
    return { verified: true, mfaEnabled: true };
  }
}
