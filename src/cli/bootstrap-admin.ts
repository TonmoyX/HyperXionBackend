/**
 * Secure bootstrap of the single Super Admin. There is no public registration endpoint.
 * Usage: npm run admin:bootstrap   (reads ADMIN_BOOTSTRAP_EMAIL / ADMIN_BOOTSTRAP_PASSWORD)
 * If no password is configured, a strong random one is generated and printed once.
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { randomBytes } from 'node:crypto';
import { hashPassword, passwordPolicyErrors } from '../auth/password';
import { ensureRbac } from './rbac';

async function main() {
  const email = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim();
  if (!email) throw new Error('ADMIN_BOOTSTRAP_EMAIL is required.');
  let password = process.env.ADMIN_BOOTSTRAP_PASSWORD;
  const generated = !password;
  if (!password) password = `Hx${randomBytes(18).toString('base64url')}9a`;
  const errors = passwordPolicyErrors(password);
  if (errors.length) throw new Error(`Bootstrap password rejected:\n - ${errors.join('\n - ')}`);

  const prisma = new PrismaClient();
  try {
    const role = await ensureRbac(prisma);
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      await prisma.userRole.createMany({ data: [{ userId: existing.id, roleId: role.id }], skipDuplicates: true });
      console.log(`Super Admin ${email} already exists — roles verified, password unchanged.`);
      return;
    }
    const admins = await prisma.userRole.count({ where: { roleId: role.id } });
    if (admins > 0 && !process.argv.includes('--force')) {
      throw new Error('A Super Admin already exists. Re-run with --force to create an additional one.');
    }
    const user = await prisma.user.create({
      data: { email, displayName: 'Super Admin', passwordHash: await hashPassword(password), accountType: 'admin', status: 'active', roles: { create: { roleId: role.id } } },
    });
    await prisma.auditLog.create({ data: { action: 'user.bootstrap_super_admin', entityType: 'user', entityId: user.id, afterData: { email } } });
    console.log(`Super Admin created: ${email}`);
    if (generated) console.log(`Generated password (shown once): ${password}`);
    console.log('Enable MFA from the Control Center before production use.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
