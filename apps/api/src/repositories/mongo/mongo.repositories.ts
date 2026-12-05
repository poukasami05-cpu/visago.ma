import type { Collection } from 'mongodb';
import type { AiReportRepository, AuditLogRepository } from '../ports';
import type { AiReportRecord, AuditRecord } from '../types';

export class MongoAiReportRepository implements AiReportRepository {
  constructor(private readonly collection: Collection<AiReportRecord>) {}

  async save(report: AiReportRecord): Promise<AiReportRecord> {
    await this.collection.insertOne(report);
    return report;
  }

  async findLatestByApplication(applicationId: string): Promise<AiReportRecord | null> {
    const document = await this.collection
      .find({ applicationId })
      .sort({ createdAt: -1 })
      .limit(1)
      .next();
    return document ?? null;
  }
}

export class MongoAuditLogRepository implements AuditLogRepository {
  constructor(private readonly collection: Collection<AuditRecord>) {}

  async write(entry: AuditRecord): Promise<void> {
    await this.collection.insertOne(entry);
  }

  async listByApplication(applicationId: string, limit: number): Promise<readonly AuditRecord[]> {
    return this.collection
      .find({ applicationId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();
  }
}
