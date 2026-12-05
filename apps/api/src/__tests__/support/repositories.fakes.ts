import type {
  ApplicationListFilter,
  ApplicationListResult,
  ApplicationRepository,
  ConsentRepository,
  DocumentRepository,
  OtpRepository,
  StatusEventRepository,
} from '../../repositories/ports';
import type {
  ApplicationRecord,
  ConsentRecord,
  DocumentRecord,
  OtpChallengeRecord,
  StatusEventRecord,
} from '../../repositories/types';
import { randomId } from '../../lib/crypto';

export class InMemoryApplicationRepository implements ApplicationRepository {
  readonly items = new Map<string, ApplicationRecord>();

  constructor(private readonly clock: () => Date) {}

  async create(input: Parameters<ApplicationRepository['create']>[0]): Promise<ApplicationRecord> {
    const now = this.clock();
    const record: ApplicationRecord = {
      ...input,
      id: randomId(),
      advisorId: null,
      clientId: null,
      completedAt: null,
      closedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.items.set(record.id, record);
    return record;
  }

  async findById(id: string): Promise<ApplicationRecord | null> {
    return this.items.get(id) ?? null;
  }

  async findByReference(reference: string): Promise<ApplicationRecord | null> {
    return [...this.items.values()].find((item) => item.reference === reference) ?? null;
  }

  async updateStatus(
    id: string,
    status: ApplicationRecord['status'],
    stamps: { readonly completedAt?: Date; readonly closedAt?: Date },
  ): Promise<ApplicationRecord> {
    const existing = this.items.get(id);
    if (!existing) throw new Error('Dossier introuvable');
    const updated: ApplicationRecord = {
      ...existing,
      status,
      completedAt: stamps.completedAt ?? existing.completedAt,
      closedAt: stamps.closedAt ?? existing.closedAt,
      updatedAt: this.clock(),
    };
    this.items.set(id, updated);
    return updated;
  }

  async list(filter: ApplicationListFilter): Promise<ApplicationListResult> {
    let items = [...this.items.values()];
    if (filter.status) items = items.filter((item) => item.status === filter.status);
    if (filter.packId) items = items.filter((item) => item.packId === filter.packId);
    if (filter.advisorId) items = items.filter((item) => item.advisorId === filter.advisorId);
    if (filter.search) {
      const query = filter.search.toLowerCase();
      items = items.filter((item) =>
        `${item.reference} ${item.firstName} ${item.lastName} ${item.email}`
          .toLowerCase()
          .includes(query),
      );
    }
    items.sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime());
    return { items: items.slice(0, filter.limit), nextCursor: null };
  }

  assignAdvisor(id: string, advisorId: string): void {
    const existing = this.items.get(id);
    if (existing) this.items.set(id, { ...existing, advisorId });
  }
}

export class InMemoryDocumentRepository implements DocumentRepository {
  readonly items = new Map<string, DocumentRecord>();

  constructor(private readonly clock: () => Date) {}

  async create(input: Parameters<DocumentRepository['create']>[0]): Promise<DocumentRecord> {
    const now = this.clock();
    const record: DocumentRecord = {
      ...input,
      status: 'PENDING_UPLOAD',
      checksum: null,
      aiVerdict: null,
      uploadedAt: null,
      purgedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.items.set(record.id, record);
    return record;
  }

  async findById(id: string): Promise<DocumentRecord | null> {
    return this.items.get(id) ?? null;
  }

  async listByApplication(applicationId: string): Promise<readonly DocumentRecord[]> {
    return [...this.items.values()].filter((item) => item.applicationId === applicationId);
  }

  async update(id: string, patch: Parameters<DocumentRepository['update']>[1]) {
    const existing = this.items.get(id);
    if (!existing) throw new Error('Document introuvable');
    const updated: DocumentRecord = {
      ...existing,
      ...patch,
      updatedAt: this.clock(),
    };
    this.items.set(id, updated);
    return updated;
  }
}

export class InMemoryConsentRepository implements ConsentRepository {
  readonly items: ConsentRecord[] = [];

  async findLatestByApplication(applicationId: string): Promise<ConsentRecord | null> {
    return this.items.filter((item) => item.applicationId === applicationId).at(-1) ?? null;
  }

  async create(input: Parameters<ConsentRepository['create']>[0]): Promise<ConsentRecord> {
    const record = { ...input, id: randomId() } satisfies ConsentRecord;
    this.items.push(record);
    return record;
  }
}

export class InMemoryOtpRepository implements OtpRepository {
  readonly items: OtpChallengeRecord[] = [];

  async create(input: Parameters<OtpRepository['create']>[0]): Promise<OtpChallengeRecord> {
    const record: OtpChallengeRecord = {
      ...input,
      id: randomId(),
      attempts: 0,
      consumedAt: null,
    };
    this.items.push(record);
    return record;
  }

  async findLatestByReference(reference: string): Promise<OtpChallengeRecord | null> {
    return this.items.filter((item) => item.reference === reference).at(-1) ?? null;
  }

  async listUnconsumedByReference(reference: string): Promise<readonly OtpChallengeRecord[]> {
    return this.items
      .filter((item) => item.reference === reference && item.consumedAt === null)
      .reverse();
  }

  async incrementAttempts(id: string): Promise<number> {
    const record = this.items.find((item) => item.id === id);
    if (!record) throw new Error('OTP introuvable');
    const updated = { ...record, attempts: record.attempts + 1 };
    this.items[this.items.indexOf(record)] = updated;
    return updated.attempts;
  }

  async consume(id: string, at: Date): Promise<void> {
    const record = this.items.find((item) => item.id === id);
    if (record) this.items[this.items.indexOf(record)] = { ...record, consumedAt: at };
  }
}

export class InMemoryStatusEventRepository implements StatusEventRepository {
  readonly items: StatusEventRecord[] = [];

  async create(input: Parameters<StatusEventRepository['create']>[0]) {
    const record = { ...input, id: randomId() };
    this.items.push(record);
    return record;
  }

  async listByApplication(applicationId: string): Promise<readonly StatusEventRecord[]> {
    return this.items.filter((item) => item.applicationId === applicationId);
  }
}

