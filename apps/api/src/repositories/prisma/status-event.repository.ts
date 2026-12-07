import type { PrismaClient, StatusEvent } from '@visago/database';
import type { StatusEventRepository } from '../ports';
import type { StatusEventRecord } from '../types';
import {
  fromPrismaStatus,
  fromPrismaUserRoleOrNull,
  toPrismaStatus,
  toPrismaUserRole,
} from './enum-mapping';

function toRecord(row: StatusEvent): StatusEventRecord {
  return {
    id: row.id,
    applicationId: row.applicationId,
    fromStatus: row.fromStatus ? fromPrismaStatus(row.fromStatus) : null,
    toStatus: fromPrismaStatus(row.toStatus),
    reason: row.reason,
    automatic: row.automatic,
    actorId: row.actorId,
    actorRole: fromPrismaUserRoleOrNull(row.actorRole),
    createdAt: row.createdAt,
  };
}

export class PrismaStatusEventRepository implements StatusEventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: Parameters<StatusEventRepository['create']>[0]): Promise<StatusEventRecord> {
    const row = await this.prisma.statusEvent.create({
      data: {
        applicationId: input.applicationId,
        fromStatus: input.fromStatus ? toPrismaStatus(input.fromStatus) : null,
        toStatus: toPrismaStatus(input.toStatus),
        reason: input.reason,
        automatic: input.automatic,
        actorId: input.actorId,
        actorRole: input.actorRole ? toPrismaUserRole(input.actorRole) : null,
        createdAt: input.createdAt,
      },
    });
    return toRecord(row);
  }

  async listByApplication(applicationId: string): Promise<readonly StatusEventRecord[]> {
    const rows = await this.prisma.statusEvent.findMany({
      where: { applicationId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toRecord);
  }
}
