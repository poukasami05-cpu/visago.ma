import type { Application, Prisma, PrismaClient } from '@visago/database';
import type { ApplicationStatus, Locale, PackId } from '@visago/shared-types';
import type { ApplicationListFilter, ApplicationListResult, ApplicationRepository } from '../ports';
import type { ApplicationRecord } from '../types';
import { fromPrismaStatus, toPrismaStatus } from './enum-mapping';

function toRecord(row: Application): ApplicationRecord {
  return {
    id: row.id,
    reference: row.reference,
    packId: row.packId as PackId,
    status: fromPrismaStatus(row.status),
    locale: row.locale as Locale,
    firstName: row.firstName,
    lastName: row.lastName,
    email: row.email,
    phone: row.phone,
    birthDate: row.birthDate,
    nationality: row.nationality,
    city: row.city,
    address: row.address,
    plannedReturnDate: row.plannedReturnDate,
    advisorId: row.advisorId,
    clientId: row.clientId,
    completedAt: row.completedAt,
    closedAt: row.closedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function encodeCursor(item: ApplicationRecord): string {
  return Buffer.from(`${item.createdAt.toISOString()}|${item.id}`, 'utf8').toString('base64url');
}

function decodeCursor(cursor: string): { createdAt: Date; id: string } {
  const [iso, id] = Buffer.from(cursor, 'base64url').toString('utf8').split('|');
  const createdAt = iso ? new Date(iso) : new Date(0);
  return { createdAt, id: id ?? '' };
}

function buildWhere(filter: ApplicationListFilter): Prisma.ApplicationWhereInput {
  const conditions: Prisma.ApplicationWhereInput[] = [];
  if (filter.status) conditions.push({ status: toPrismaStatus(filter.status) });
  if (filter.packId) conditions.push({ packId: filter.packId });
  if (filter.advisorId) conditions.push({ advisorId: filter.advisorId });
  if (filter.createdFrom) conditions.push({ createdAt: { gte: filter.createdFrom } });
  if (filter.createdTo) conditions.push({ createdAt: { lte: filter.createdTo } });
  if (filter.search) {
    const mode = 'insensitive';
    conditions.push({
      OR: [
        { reference: { contains: filter.search, mode } },
        { firstName: { contains: filter.search, mode } },
        { lastName: { contains: filter.search, mode } },
        { email: { contains: filter.search, mode } },
      ],
    });
  }
  if (filter.cursor) {
    const { createdAt, id } = decodeCursor(filter.cursor);
    conditions.push({ OR: [{ createdAt: { lt: createdAt } }, { createdAt, id: { lt: id } }] });
  }
  return conditions.length > 0 ? { AND: conditions } : {};
}

export class PrismaApplicationRepository implements ApplicationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: Parameters<ApplicationRepository['create']>[0]): Promise<ApplicationRecord> {
    const row = await this.prisma.application.create({
      data: {
        reference: input.reference,
        packId: input.packId,
        locale: input.locale,
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phone: input.phone,
        birthDate: input.birthDate,
        nationality: input.nationality,
        city: input.city,
        address: input.address,
        plannedReturnDate: input.plannedReturnDate,
        status: toPrismaStatus(input.status),
      },
    });
    return toRecord(row);
  }

  async findById(id: string): Promise<ApplicationRecord | null> {
    const row = await this.prisma.application.findUnique({ where: { id } });
    return row ? toRecord(row) : null;
  }

  async findByReference(reference: string): Promise<ApplicationRecord | null> {
    const row = await this.prisma.application.findUnique({ where: { reference } });
    return row ? toRecord(row) : null;
  }

  async updateStatus(
    id: string,
    status: ApplicationStatus,
    stamps: { readonly completedAt?: Date; readonly closedAt?: Date },
  ): Promise<ApplicationRecord> {
    const row = await this.prisma.application.update({
      where: { id },
      data: {
        status: toPrismaStatus(status),
        ...(stamps.completedAt ? { completedAt: stamps.completedAt } : {}),
        ...(stamps.closedAt ? { closedAt: stamps.closedAt } : {}),
      },
    });
    return toRecord(row);
  }

  async list(filter: ApplicationListFilter): Promise<ApplicationListResult> {
    const rows = await this.prisma.application.findMany({
      where: buildWhere(filter),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: filter.limit + 1,
    });
    const hasMore = rows.length > filter.limit;
    const page = rows.slice(0, filter.limit).map(toRecord);
    const last = page[page.length - 1];
    return { items: page, nextCursor: hasMore && last ? encodeCursor(last) : null };
  }
}
