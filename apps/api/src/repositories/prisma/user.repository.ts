import type { PrismaClient, User } from '@visago/database';
import type { UserRepository } from '../ports';
import type { UserRecord } from '../types';
import { fromPrismaUserRole } from './enum-mapping';

function toRecord(row: User): UserRecord {
  return {
    id: row.id,
    authId: row.authId,
    email: row.email,
    phone: row.phone,
    fullName: row.fullName,
    role: fromPrismaUserRole(row.role),
  };
}

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<UserRecord | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? toRecord(row) : null;
  }

  async findByAuthId(authId: string): Promise<UserRecord | null> {
    const row = await this.prisma.user.findUnique({ where: { authId } });
    return row ? toRecord(row) : null;
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    return row ? toRecord(row) : null;
  }
}
