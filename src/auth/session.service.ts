import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { env } from '../config/env';
import { randomToken, sha256 } from '../common/utils/crypto';
import { hashIp } from '../common/context/request-context';
import type { AuthenticatedAdmin, AuthenticatedSession } from './session.types';
import type { PermissionKey } from './permissions';

const TOUCH_INTERVAL_MS = 60_000;

/** Server-managed sessions: cryptographically random tokens, only SHA-256 hashes stored. */
@Injectable()
export class SessionService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, opts: { mfaVerified: boolean; ip?: string; userAgent?: string }) {
    const token = randomToken(32);
    const expiresAt = new Date(Date.now() + env().SESSION_TTL_HOURS * 3600_000);
    const session = await this.prisma.adminSession.create({
      data: {
        userId,
        tokenHash: sha256(token),
        mfaVerified: opts.mfaVerified,
        ipHash: hashIp(opts.ip),
        userAgent: opts.userAgent?.slice(0, 300),
        expiresAt,
      },
    });
    return { token, session };
  }

  async resolve(token: string): Promise<{ admin: AuthenticatedAdmin; session: AuthenticatedSession } | null> {
    if (!token || token.length > 200) return null;
    const session = await this.prisma.adminSession.findUnique({
      where: { tokenHash: sha256(token) },
      include: {
        user: {
          include: { roles: { include: { role: { include: { permissions: { include: { permission: true } } } } } } },
        },
      },
    });
    const now = new Date();
    if (!session || session.revokedAt || session.expiresAt <= now) return null;
    const user = session.user;
    if (user.status !== 'active' || user.accountType !== 'admin') return null;
    // Sessions created before the latest password change are invalid.
    if (user.passwordChangedAt && session.createdAt < user.passwordChangedAt) return null;

    if (now.getTime() - session.lastSeenAt.getTime() > TOUCH_INTERVAL_MS) {
      await this.prisma.adminSession.update({ where: { id: session.id }, data: { lastSeenAt: now } }).catch(() => undefined);
    }

    const permissions = new Set<PermissionKey>();
    for (const ur of user.roles) for (const rp of ur.role.permissions) permissions.add(rp.permission.permissionKey as PermissionKey);

    return {
      admin: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        mfaEnabled: user.mfaEnabled,
        roles: user.roles.map((r) => r.role.name),
        permissions: [...permissions].sort(),
      },
      session: { id: session.id, mfaVerified: session.mfaVerified, expiresAt: session.expiresAt },
    };
  }

  async markMfaVerified(sessionId: string) {
    await this.prisma.adminSession.update({ where: { id: sessionId }, data: { mfaVerified: true } });
  }

  async revoke(sessionId: string) {
    await this.prisma.adminSession.updateMany({ where: { id: sessionId, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  async revokeAllForUser(userId: string, exceptSessionId?: string) {
    await this.prisma.adminSession.updateMany({
      where: { userId, revokedAt: null, ...(exceptSessionId ? { id: { not: exceptSessionId } } : {}) },
      data: { revokedAt: new Date() },
    });
  }

  async purgeExpired() {
    const cutoff = new Date(Date.now() - 7 * 24 * 3600_000);
    await this.prisma.adminSession.deleteMany({ where: { OR: [{ expiresAt: { lt: cutoff } }, { revokedAt: { lt: cutoff } }] } });
  }
}
