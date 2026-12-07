import type { AdvisorNote, PrismaClient } from '@visago/database';
import type { NoteRepository } from '../ports';
import type { NoteRecord } from '../types';
import { fromPrismaNoteVisibility, toPrismaNoteVisibility } from './enum-mapping';

function toRecord(row: AdvisorNote): NoteRecord {
  return {
    id: row.id,
    applicationId: row.applicationId,
    authorId: row.authorId,
    body: row.body,
    visibility: fromPrismaNoteVisibility(row.visibility),
    createdAt: row.createdAt,
  };
}

export class PrismaNoteRepository implements NoteRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: Parameters<NoteRepository['create']>[0]): Promise<NoteRecord> {
    const row = await this.prisma.advisorNote.create({
      data: {
        applicationId: input.applicationId,
        authorId: input.authorId,
        body: input.body,
        visibility: toPrismaNoteVisibility(input.visibility),
        createdAt: input.createdAt,
      },
    });
    return toRecord(row);
  }

  async listByApplication(applicationId: string): Promise<readonly NoteRecord[]> {
    const rows = await this.prisma.advisorNote.findMany({
      where: { applicationId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toRecord);
  }
}
