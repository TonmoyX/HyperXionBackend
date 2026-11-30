import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RequestContext, hashIp } from '../common/context/request-context';
import { redact } from '../common/utils/redact';

export interface AuditEntry {
  action: string;
  entityType: string;
  entityId?: string | null;
  actorId?: string | null;
  before?: unknown;
  after?: unknown;
}

type Tx = Prisma.TransactionClient | PrismaService;

/** Append-only record of administrative events. Never stores passwords or session secrets. */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);
  constructor(private readonly prisma: PrismaService) {}

  async record(entry: AuditEntry, tx: Tx = this.prisma): Promise<void> {
    const ctx = RequestContext.get();
    try {
      await tx.auditLog.create({
        data: {
          action: entry.action,
          entityType: entry.entityType,
          entityId: entry.entityId ?? null,
          actorId: entry.actorId ?? ctx?.userId ?? null,
          beforeData: toJson(entry.before),
          afterData: toJson(entry.after),
          requestId: ctx?.requestId ?? null,
          ipHash: hashIp(ctx?.ip) ?? null,
        },
      });
    } catch (e) {
      // Inside a transaction the error must propagate so the mutation rolls back.
      if (tx !== this.prisma) throw e;
      this.logger.error(`Failed to write audit log: ${(e as Error).message}`);
    }
  }
}

function toJson(v: unknown): Prisma.InputJsonValue | typeof Prisma.JsonNull {
  if (v === undefined || v === null) return Prisma.JsonNull;
  return redact(v) as Prisma.InputJsonValue;
}
