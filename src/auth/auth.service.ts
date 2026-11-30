import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { authenticator } from 'otplib';
import * as QRCode from 'qrcode';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit-logs/audit.service';
import { AppError } from '../common/http/app-error';
import { decryptSecret, encryptSecret } from '../common/utils/crypto';
import { hashPassword, passwordPolicyErrors, verifyPassword } from './password';
import { SessionService } from './session.service';

const MAX_FAILED_LOGINS = 5;
const LOCKOUT_MINUTES = 15;
// Real argon2 hash used to equalize response timing when the email does not exist.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= hashPassword('hx-timing-equalizer-not-a-password'));

authenticator.options = { window: 1, step: 30 };

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly sessions: SessionService,
    private readonly audit: AuditService,
  ) {}

  async login(email: string, password: string, meta: { ip?: string; userAgent?: string }) {
    const user = await this.prisma.user.findUnique({ where: { email: email.trim() } });
    const invalid = () => AppError.unauthenticated('Invalid email or password.');

    if (!user) {
      await verifyPassword(await getDummyHash(), password);
      await this.audit.record({ action: 'auth.login_failed', entityType: 'user', after: { reason: 'unknown_email' } });
      throw invalid();
    }
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      await this.audit.record({ action: 'auth.login_blocked', entityType: 'user', entityId: user.id, actorId: user.id });
      throw new AppError('RATE_LIMITED', 'Too many failed attempts. Try again later.', HttpStatus.TOO_MANY_REQUESTS);
    }
    const ok = await verifyPassword(user.passwordHash, password);
    if (!ok || user.status !== 'active' || user.accountType !== 'admin') {
      const failed = user.failedLoginCount + 1;
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginCount: failed >= MAX_FAILED_LOGINS ? 0 : failed,
          lockedUntil: failed >= MAX_FAILED_LOGINS ? new Date(Date.now() + LOCKOUT_MINUTES * 60_000) : user.lockedUntil,
        },
      });
      await this.audit.record({
        action: 'auth.login_failed',
        entityType: 'user',
        entityId: user.id,
        actorId: user.id,
        after: { reason: ok ? 'account_inactive' : 'bad_password', lockedOut: failed >= MAX_FAILED_LOGINS },
      });
      if (failed >= MAX_FAILED_LOGINS) this.logger.warn(`Account ${user.id} locked after repeated failed logins`);
      throw invalid();
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLoginCount: 0, lockedUntil: null, lastLoginAt: new Date() },
    });
    // New session on every authentication (session rotation).
    const { token, session } = await this.sessions.create(user.id, { mfaVerified: !user.mfaEnabled, ...meta });
    await this.audit.record({ action: 'auth.login_succeeded', entityType: 'user', entityId: user.id, actorId: user.id });
    return { token, session, mfaRequired: user.mfaEnabled };
  }

  /** Confirms a pending MFA enrolment, or answers the login MFA challenge. */
  async verifyMfa(admin: { id: string; mfaEnabled: boolean }, session: { id: string; mfaVerified: boolean }, code: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: admin.id }, select: { mfaPendingEnc: true } });
    if (user.mfaPendingEnc && (!admin.mfaEnabled || session.mfaVerified)) {
      return this.confirmMfaSetup(admin.id, session.id, code);
    }
    return this.verifyMfaChallenge(admin.id, session.id, code);
  }

  async verifyMfaChallenge(userId: string, sessionId: string, code: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.mfaEnabled || !user.mfaSecretEnc) throw AppError.invalidState('MFA is not enabled for this account.');
    if (!authenticator.verify({ token: code, secret: decryptSecret(user.mfaSecretEnc) })) {
      await this.audit.record({ action: 'auth.mfa_failed', entityType: 'user', entityId: userId, actorId: userId });
      throw AppError.validation('Invalid verification code.');
    }
    await this.sessions.markMfaVerified(sessionId);
    await this.audit.record({ action: 'auth.mfa_verified', entityType: 'user', entityId: userId, actorId: userId });
  }

  async beginMfaSetup(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const secret = authenticator.generateSecret(20);
    await this.prisma.user.update({ where: { id: userId }, data: { mfaPendingEnc: encryptSecret(secret) } });
    const otpauthUrl = authenticator.keyuri(user.email, 'HyperXion', secret);
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl, { margin: 1, width: 240 });
    return { otpauthUrl, qrCodeDataUrl, secret };
  }

  async confirmMfaSetup(userId: string, sessionId: string, code: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.mfaPendingEnc) throw AppError.invalidState('Start MFA setup first.');
    const secret = decryptSecret(user.mfaPendingEnc);
    if (!authenticator.verify({ token: code, secret })) throw AppError.validation('Invalid verification code.');
    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaEnabled: true, mfaSecretEnc: encryptSecret(secret), mfaPendingEnc: null },
    });
    await this.sessions.markMfaVerified(sessionId);
    await this.sessions.revokeAllForUser(userId, sessionId);
    await this.audit.record({ action: 'auth.mfa_enabled', entityType: 'user', entityId: userId, actorId: userId });
  }

  async changePassword(userId: string, current: string, next: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!(await verifyPassword(user.passwordHash, current))) throw AppError.validation('Current password is incorrect.');
    const errors = passwordPolicyErrors(next);
    if (errors.length) throw AppError.validation('New password does not meet the policy.', errors);
    if (await verifyPassword(user.passwordHash, next)) throw AppError.validation('New password must differ from the current one.');

    const changedAt = new Date();
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash: await hashPassword(next), passwordChangedAt: changedAt },
    });
    await this.sessions.revokeAllForUser(userId);
    await this.audit.record({ action: 'auth.password_changed', entityType: 'user', entityId: userId, actorId: userId });
  }
}
