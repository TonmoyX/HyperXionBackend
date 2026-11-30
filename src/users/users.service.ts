import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Paginated, pageArgs } from '../common/http/paginated';
import { ListQueryDto } from '../common/dto/list-query.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(q: ListQueryDto) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const where = q.q
      ? { OR: [{ email: { contains: q.q, mode: 'insensitive' as const } }, { displayName: { contains: q.q, mode: 'insensitive' as const } }] }
      : {};
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'asc' },
        select: {
          id: true,
          email: true,
          displayName: true,
          accountType: true,
          status: true,
          mfaEnabled: true,
          lastLoginAt: true,
          createdAt: true,
          roles: { select: { role: { select: { id: true, name: true } } } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);
    return new Paginated(
      items.map((u) => ({ ...u, roles: u.roles.map((r) => r.role) })),
      total,
      page,
      limit,
    );
  }

  async roles() {
    const roles = await this.prisma.role.findMany({
      orderBy: { name: 'asc' },
      include: { permissions: { include: { permission: true } }, _count: { select: { users: true } } },
    });
    return roles.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      userCount: r._count.users,
      permissions: r.permissions.map((p) => p.permission.permissionKey).sort(),
    }));
  }

  permissions() {
    return this.prisma.permission.findMany({ orderBy: { permissionKey: 'asc' } });
  }
}
