/**
 * Password reset procedure (operator-run, no email flow in v1.0).
 * Usage: npm run admin:reset-password -- admin@example.com [--disable-mfa]
 * Generates a strong password, revokes all sessions and records an audit event.
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import { hashPassword } from '../auth/password';

async function main() {
  const email = process.argv[2];
  if (!email || email.startsWith('--')) throw new Error('Usage: npm run admin:reset-password -- <email> [--disable-mfa]');
  const disableMfa = process.argv.includes('--disable-mfa');
  const prisma = new PrismaClient();
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new Error(`No user with email ${email}`);
    const password = `Hx${randomBytes(18).toString('base64url')}9a`;
    const now = new Date();
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: await hashPassword(password), passwordChangedAt: now, failedLoginCount: 0, lockedUntil: null, ...(disableMfa && { mfaEnabled: false, mfaSecretEnc: null, mfaPendingEnc: null }) },
      }),
      prisma.adminSession.updateMany({ where: { userId: user.id, revokedAt: null }, data: { revokedAt: now } }),
      prisma.auditLog.create({ data: { action: 'auth.password_reset_by_operator', entityType: 'user', entityId: user.id, afterData: { mfaDisabled: disableMfa } } }),
    ]);
    console.log(`Password reset for ${email}. New password (shown once): ${password}`);
    console.log('All sessions were revoked. Ask the admin to change this password after signing in.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
