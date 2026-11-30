import { PrismaClient } from '@prisma/client';
import { ALL_PERMISSIONS, PERMISSION_DESCRIPTIONS, SUPER_ADMIN_ROLE } from '../auth/permissions';

/** Idempotently ensures every permission exists and the Super Admin role holds all of them. */
export async function ensureRbac(prisma: PrismaClient) {
  for (const key of ALL_PERMISSIONS) {
    await prisma.permission.upsert({ where: { permissionKey: key }, create: { permissionKey: key, description: PERMISSION_DESCRIPTIONS[key] }, update: { description: PERMISSION_DESCRIPTIONS[key] } });
  }
  const role = await prisma.role.upsert({
    where: { name: SUPER_ADMIN_ROLE },
    create: { name: SUPER_ADMIN_ROLE, description: 'Full access to every Control Center capability' },
    update: {},
  });
  const perms = await prisma.permission.findMany({ where: { permissionKey: { in: ALL_PERMISSIONS } } });
  await prisma.rolePermission.createMany({ data: perms.map((p) => ({ roleId: role.id, permissionId: p.id })), skipDuplicates: true });
  return role;
}
