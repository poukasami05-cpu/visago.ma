import type {
  AiVerdict,
  ApplicationStatus,
  DocumentSlot,
  DocumentStatus,
  Locale,
  PackId,
  UserRole,
} from '@visago/shared-types';
import type {
  AiReportRecord,
  ApplicationRecord,
  AuditRecord,
  ConsentRecord,
  DocumentRecord,
  NoteRecord,
  OtpChallengeRecord,
  PaymentRecord,
  StatusEventRecord,
  UserRecord,
} from '../types';

export interface CreateApplicationRecord {
  readonly reference: string;
  readonly packId: PackId;
  readonly locale: Locale;
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string;
  readonly phone: string;
  readonly birthDate: Date | null;
  readonly nationality: string | null;
  readonly city: string | null;
  readonly address: string | null;
  readonly plannedReturnDate: Date | null;
  readonly status: ApplicationStatus;
}

export interface ApplicationListFilter {
  readonly status?: ApplicationStatus;
  readonly packId?: PackId;
  readonly advisorId?: string;
  readonly search?: string;
  readonly createdFrom?: Date;
  readonly createdTo?: Date;
  readonly cursor?: string;
  readonly limit: number;
}

export interface ApplicationListResult {
  readonly items: readonly ApplicationRecord[];
  readonly nextCursor: string | null;
}

export interface ApplicationRepository {
  create(input: CreateApplicationRecord): Promise<ApplicationRecord>;
  findById(id: string): Promise<ApplicationRecord | null>;
  findByReference(reference: string): Promise<ApplicationRecord | null>;
  updateStatus(
    id: string,
    status: ApplicationStatus,
    stamps: { readonly completedAt?: Date; readonly closedAt?: Date },
  ): Promise<ApplicationRecord>;
  list(filter: ApplicationListFilter): Promise<ApplicationListResult>;
}

export interface CreateDocumentRecord {
  readonly id: string;
  readonly applicationId: string;
  readonly slot: DocumentSlot;
  readonly storagePath: string;
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

export interface DocumentUpdate {
  readonly status?: DocumentStatus;
  readonly aiVerdict?: AiVerdict | null;
  readonly uploadedAt?: Date | null;
  readonly sizeBytes?: number;
  readonly checksum?: string | null;
  readonly purgedAt?: Date | null;
}

export interface DocumentRepository {
  create(input: CreateDocumentRecord): Promise<DocumentRecord>;
  findById(id: string): Promise<DocumentRecord | null>;
  listByApplication(applicationId: string): Promise<readonly DocumentRecord[]>;
  update(id: string, patch: DocumentUpdate): Promise<DocumentRecord>;
}

export interface CreateConsentRecord {
  readonly applicationId: string;
  readonly textVersion: string;
  readonly textHash: string;
  readonly accepted: boolean;
  readonly ipHash: string;
  readonly userAgent: string | null;
  readonly acceptedAt: Date;
}

export interface ConsentRepository {
  findLatestByApplication(applicationId: string): Promise<ConsentRecord | null>;
  create(input: CreateConsentRecord): Promise<ConsentRecord>;
}

export interface CreateOtpRecord {
  readonly reference: string;
  readonly applicationId: string | null;
  readonly contactHash: string;
  readonly codeHash: string;
  readonly channel: 'EMAIL' | 'SMS';
  readonly expiresAt: Date;
  readonly createdAt: Date;
}

export interface OtpRepository {
  create(input: CreateOtpRecord): Promise<OtpChallengeRecord>;
  findLatestByReference(reference: string): Promise<OtpChallengeRecord | null>;
  listUnconsumedByReference(reference: string): Promise<readonly OtpChallengeRecord[]>;
  incrementAttempts(id: string): Promise<number>;
  consume(id: string, at: Date): Promise<void>;
}

export interface OtpContactRateLimiter {
  allowSend(contactHash: string, now: Date): Promise<boolean>;
}

export interface CreateStatusEventRecord {
  readonly applicationId: string;
  readonly fromStatus: ApplicationStatus | null;
  readonly toStatus: ApplicationStatus;
  readonly reason: string | null;
  readonly automatic: boolean;
  readonly actorId: string | null;
  readonly actorRole: UserRole | null;
  readonly createdAt: Date;
}

export interface StatusEventRepository {
  create(input: CreateStatusEventRecord): Promise<StatusEventRecord>;
  listByApplication(applicationId: string): Promise<readonly StatusEventRecord[]>;
}

export interface CreateNoteRecord {
  readonly applicationId: string;
  readonly authorId: string;
  readonly body: string;
  readonly visibility: 'INTERNAL' | 'CLIENT';
  readonly createdAt: Date;
}

export interface NoteRepository {
  create(input: CreateNoteRecord): Promise<NoteRecord>;
  listByApplication(applicationId: string): Promise<readonly NoteRecord[]>;
}

export interface CreatePaymentRecord {
  readonly applicationId: string;
  readonly method: PaymentRecord['method'];
  readonly amountMad: number;
  readonly status: PaymentRecord['status'];
  readonly reference: string | null;
  readonly note: string | null;
  readonly recordedById: string;
  readonly recordedAt: Date;
}

export interface PaymentRepository {
  create(input: CreatePaymentRecord): Promise<PaymentRecord>;
  listByApplication(applicationId: string): Promise<readonly PaymentRecord[]>;
}

export interface UserRepository {
  findById(id: string): Promise<UserRecord | null>;
  findByAuthId(authId: string): Promise<UserRecord | null>;
  findByEmail(email: string): Promise<UserRecord | null>;
}

export interface AiReportRepository {
  save(report: AiReportRecord): Promise<AiReportRecord>;
  findLatestByApplication(applicationId: string): Promise<AiReportRecord | null>;
}

export interface AuditLogRepository {
  write(entry: AuditRecord): Promise<void>;
  listByApplication(applicationId: string, limit: number): Promise<readonly AuditRecord[]>;
}

export interface SignedUpload {
  readonly url: string;
  readonly token: string;
  readonly expiresAt: Date;
}

export interface StorageRepository {
  createSignedUploadUrl(path: string, ttlSeconds: number): Promise<SignedUpload>;
  createSignedUrl(path: string, ttlSeconds: number): Promise<SignedUpload>;
  exists(path: string): Promise<boolean>;
  download(path: string): Promise<Uint8Array>;
}
