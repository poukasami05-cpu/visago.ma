import type { Document, PrismaClient } from '@visago/database';
import type { AiVerdict } from '@visago/shared-types';
import type { DocumentRepository, DocumentUpdate } from '../ports';
import type { DocumentRecord } from '../types';
import {
  fromPrismaDocumentStatus,
  fromPrismaSlot,
  toPrismaDocumentStatus,
  toPrismaSlot,
} from './enum-mapping';

function toRecord(row: Document): DocumentRecord {
  return {
    id: row.id,
    applicationId: row.applicationId,
    slot: fromPrismaSlot(row.slot),
    status: fromPrismaDocumentStatus(row.status),
    storagePath: row.storagePath,
    fileName: row.fileName,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    checksum: row.checksum,
    aiVerdict: row.aiVerdict as AiVerdict | null,
    uploadedAt: row.uploadedAt,
    purgedAt: row.purgedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export class PrismaDocumentRepository implements DocumentRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: Parameters<DocumentRepository['create']>[0]): Promise<DocumentRecord> {
    const row = await this.prisma.document.create({
      data: {
        id: input.id,
        applicationId: input.applicationId,
        slot: toPrismaSlot(input.slot),
        status: 'PENDING_UPLOAD',
        storagePath: input.storagePath,
        fileName: input.fileName,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
      },
    });
    return toRecord(row);
  }

  async findById(id: string): Promise<DocumentRecord | null> {
    const row = await this.prisma.document.findUnique({ where: { id } });
    return row ? toRecord(row) : null;
  }

  async listByApplication(applicationId: string): Promise<readonly DocumentRecord[]> {
    const rows = await this.prisma.document.findMany({
      where: { applicationId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toRecord);
  }

  async update(id: string, patch: DocumentUpdate): Promise<DocumentRecord> {
    const row = await this.prisma.document.update({
      where: { id },
      data: {
        ...(patch.status ? { status: toPrismaDocumentStatus(patch.status) } : {}),
        ...(patch.aiVerdict !== undefined ? { aiVerdict: patch.aiVerdict } : {}),
        ...(patch.uploadedAt !== undefined ? { uploadedAt: patch.uploadedAt } : {}),
        ...(patch.sizeBytes !== undefined ? { sizeBytes: patch.sizeBytes } : {}),
        ...(patch.checksum !== undefined ? { checksum: patch.checksum } : {}),
        ...(patch.purgedAt !== undefined ? { purgedAt: patch.purgedAt } : {}),
      },
    });
    return toRecord(row);
  }
}
