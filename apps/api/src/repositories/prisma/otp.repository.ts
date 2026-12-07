import type { OtpChallenge, PrismaClient } from '@visago/database';
import type { OtpRepository } from '../ports';
import type { OtpChallengeRecord } from '../types';
import { fromPrismaOtpChannel, toPrismaOtpChannel } from './enum-mapping';

function toRecord(row: OtpChallenge): OtpChallengeRecord {
  return {
    id: row.id,
    reference: row.reference,
    applicationId: row.applicationId,
    contactHash: row.contactHash,
    codeHash: row.codeHash,
    channel: fromPrismaOtpChannel(row.channel),
    attempts: row.attempts,
    expiresAt: row.expiresAt,
    consumedAt: row.consumedAt,
    createdAt: row.createdAt,
  };
}

export class PrismaOtpRepository implements OtpRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: Parameters<OtpRepository['create']>[0]): Promise<OtpChallengeRecord> {
    const row = await this.prisma.otpChallenge.create({
      data: {
        reference: input.reference,
        applicationId: input.applicationId,
        contactHash: input.contactHash,
        codeHash: input.codeHash,
        channel: toPrismaOtpChannel(input.channel),
        expiresAt: input.expiresAt,
        createdAt: input.createdAt,
      },
    });
    return toRecord(row);
  }

  async findLatestByReference(reference: string): Promise<OtpChallengeRecord | null> {
    const row = await this.prisma.otpChallenge.findFirst({
      where: { reference },
      orderBy: { createdAt: 'desc' },
    });
    return row ? toRecord(row) : null;
  }

  async listUnconsumedByReference(reference: string): Promise<readonly OtpChallengeRecord[]> {
    const rows = await this.prisma.otpChallenge.findMany({
      where: { reference, consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toRecord);
  }

  async incrementAttempts(id: string): Promise<number> {
    const row = await this.prisma.otpChallenge.update({
      where: { id },
      data: { attempts: { increment: 1 } },
    });
    return row.attempts;
  }

  async consume(id: string, at: Date): Promise<void> {
    await this.prisma.otpChallenge.update({ where: { id }, data: { consumedAt: at } });
  }
}
