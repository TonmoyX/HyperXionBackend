import { Controller, Get, Query } from '@nestjs/common';
import { ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { AdminRoute } from '../auth/decorators';
import { PERMISSIONS } from '../auth/permissions';
import { ListQueryDto } from '../common/dto/list-query.dto';
import { Paginated, pageArgs } from '../common/http/paginated';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

class AuditQueryDto extends ListQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(60) entityType?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) entityId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(80) action?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() actorId?: string;
}

@ApiTags('admin: audit logs')
@Controller('admin/audit-logs')
@AdminRoute(PERMISSIONS.AUDIT_VIEW)
export class AuditLogsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Query() q: AuditQueryDto) {
    const { skip, take, page, limit } = pageArgs(q.page, q.limit);
    const where: Prisma.AuditLogWhereInput = {
      ...(q.entityType && { entityType: q.entityType }),
      ...(q.entityId && { entityId: q.entityId }),
      ...(q.actorId && { actorId: q.actorId }),
      ...(q.action && { action: { startsWith: q.action } }),
      ...(q.q && { OR: [{ action: { contains: q.q, mode: 'insensitive' } }, { entityType: { contains: q.q, mode: 'insensitive' } }] }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: { actor: { select: { id: true, email: true, displayName: true } } },
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return new Paginated(items, total, page, limit);
  }
}
