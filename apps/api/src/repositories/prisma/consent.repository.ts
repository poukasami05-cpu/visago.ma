import type { ConsentLog, PrismaClient } from '@visago/database';
import type { ConsentRepository } from '../ports';
import type { ConsentRecord } from '../types';

function toRecord(row: ConsentLog): ConsentRecord {
  return {
    id: row.id,
    applicationId: row.applicationId,
    textVersion: row.textVersion,
    textHash: row.textHash,
    accepted: row.accepted,
    ipHash: row.ipHash,
    userAgent: row.userAgent,
    acceptedAt: row.acceptedAt,
  };
}

export class PrismaConsentRepository implements ConsentRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findLatestByApplication(applicationId: string): Promise<ConsentRecord | null> {
    const row = await this.prisma.consentLog.findFirst({
      where: { applicationId, accepted: true },
      orderBy: { acceptedAt: 'desc' },
    });
    return row ? toRecord(row) : null;
  }

  async create(input: Parameters<ConsentRepository['create']>[0]): Promise<ConsentRecord> {
    const row = await this.prisma.consentLog.create({
      data: {
        applicationId: input.applicationId,
        textVersion: input.textVersion,
        textHash: input.textHash,
        accepted: input.accepted,
        ipHash: input.ipHash,
        userAgent: input.userAgent,
        acceptedAt: input.acceptedAt,
      },
    });
    return toRecord(row);
  }
}
