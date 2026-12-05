import type {
  AiReportRepository,
  AuditLogRepository,
  NoteRepository,
  PaymentRepository,
  UserRepository,
} from '../../repositories/ports';
import type {
  AiReportRecord,
  AuditRecord,
  NoteRecord,
  PaymentRecord,
  UserRecord,
} from '../../repositories/types';
import { randomId } from '../../lib/crypto';

export class InMemoryNoteRepository implements NoteRepository {
  readonly items: NoteRecord[] = [];

  async create(input: Parameters<NoteRepository['create']>[0]): Promise<NoteRecord> {
    const record = { ...input, id: randomId() };
    this.items.push(record);
    return record;
  }

  async listByApplication(applicationId: string): Promise<readonly NoteRecord[]> {
    return this.items.filter((item) => item.applicationId === applicationId);
  }
}

export class InMemoryPaymentRepository implements PaymentRepository {
  readonly items: PaymentRecord[] = [];

  async create(input: Parameters<PaymentRepository['create']>[0]): Promise<PaymentRecord> {
    const record = { ...input, id: randomId() };
    this.items.push(record);
    return record;
  }

  async listByApplication(applicationId: string): Promise<readonly PaymentRecord[]> {
    return this.items.filter((item) => item.applicationId === applicationId);
  }
}

export class InMemoryUserRepository implements UserRepository {
  readonly items: UserRecord[] = [];

  async findById(id: string): Promise<UserRecord | null> {
    return this.items.find((item) => item.id === id) ?? null;
  }

  async findByAuthId(authId: string): Promise<UserRecord | null> {
    return this.items.find((item) => item.authId === authId) ?? null;
  }

  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.items.find((item) => item.email === email) ?? null;
  }
}

export class InMemoryAiReportRepository implements AiReportRepository {
  readonly items: AiReportRecord[] = [];

  async save(report: AiReportRecord): Promise<AiReportRecord> {
    this.items.push(report);
    return report;
  }

  async findLatestByApplication(applicationId: string): Promise<AiReportRecord | null> {
    return this.items.filter((item) => item.applicationId === applicationId).at(-1) ?? null;
  }
}

export class InMemoryAuditLogRepository implements AuditLogRepository {
  readonly items: AuditRecord[] = [];

  async write(entry: AuditRecord): Promise<void> {
    this.items.push(entry);
  }

  async listByApplication(applicationId: string, limit: number): Promise<readonly AuditRecord[]> {
    return this.items
      .filter((item) => item.applicationId === applicationId)
      .slice(-limit)
      .reverse();
  }
}
