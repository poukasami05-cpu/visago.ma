import type { Payment, PrismaClient } from '@visago/database';
import type { PaymentMethod, PaymentStatus } from '@visago/shared-types';
import type { PaymentRepository } from '../ports';
import type { PaymentRecord } from '../types';
import { toPrismaPaymentMethod, toPrismaPaymentStatus } from './enum-mapping';

function toRecord(row: Payment): PaymentRecord {
  return {
    id: row.id,
    applicationId: row.applicationId,
    method: row.method as PaymentMethod,
    amountMad: row.amountMad,
    status: row.status as PaymentStatus,
    reference: row.reference,
    note: row.note,
    recordedById: row.recordedById,
    recordedAt: row.recordedAt,
  };
}

export class PrismaPaymentRepository implements PaymentRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: Parameters<PaymentRepository['create']>[0]): Promise<PaymentRecord> {
    const row = await this.prisma.payment.create({
      data: {
        applicationId: input.applicationId,
        method: toPrismaPaymentMethod(input.method),
        amountMad: input.amountMad,
        status: toPrismaPaymentStatus(input.status),
        reference: input.reference,
        note: input.note,
        recordedById: input.recordedById,
        recordedAt: input.recordedAt,
      },
    });
    return toRecord(row);
  }

  async listByApplication(applicationId: string): Promise<readonly PaymentRecord[]> {
    const rows = await this.prisma.payment.findMany({
      where: { applicationId },
      orderBy: { recordedAt: 'desc' },
    });
    return rows.map(toRecord);
  }
}
