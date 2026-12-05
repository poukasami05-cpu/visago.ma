import type {
  AiVerdict,
  ApplicationStatus,
  DocumentSlot,
  DocumentStatus,
  Locale,
  PackId,
  PaymentMethod,
  PaymentStatus,
  UserRole,
} from '@visago/shared-types';
import type { AuditAction, AuditActorRole } from '@visago/database';

export interface ApplicationRecord {
  readonly id: string;
  readonly reference: string;
  readonly packId: PackId;
  readonly status: ApplicationStatus;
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
  readonly advisorId: string | null;
  readonly clientId: string | null;
  readonly completedAt: Date | null;
  readonly closedAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface DocumentRecord {
  readonly id: string;
  readonly applicationId: string;
  readonly slot: DocumentSlot;
  readonly status: DocumentStatus;
  readonly storagePath: string;
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly checksum: string | null;
  readonly aiVerdict: AiVerdict | null;
  readonly uploadedAt: Date | null;
  readonly purgedAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface ConsentRecord {
  readonly id: string;
  readonly applicationId: string;
  readonly textVersion: string;
  readonly textHash: string;
  readonly accepted: boolean;
  readonly ipHash: string;
  readonly userAgent: string | null;
  readonly acceptedAt: Date;
}

export type OtpChannel = 'EMAIL' | 'SMS';

export interface OtpChallengeRecord {
  readonly id: string;
  readonly reference: string;
  readonly applicationId: string | null;
  readonly contactHash: string;
  readonly codeHash: string;
  readonly channel: OtpChannel;
  readonly attempts: number;
  readonly expiresAt: Date;
  readonly consumedAt: Date | null;
  readonly createdAt: Date;
}

export interface StatusEventRecord {
  readonly id: string;
  readonly applicationId: string;
  readonly fromStatus: ApplicationStatus | null;
  readonly toStatus: ApplicationStatus;
  readonly reason: string | null;
  readonly automatic: boolean;
  readonly actorId: string | null;
  readonly actorRole: UserRole | null;
  readonly createdAt: Date;
}

export type NoteVisibility = 'INTERNAL' | 'CLIENT';

export interface NoteRecord {
  readonly id: string;
  readonly applicationId: string;
  readonly authorId: string;
  readonly body: string;
  readonly visibility: NoteVisibility;
  readonly createdAt: Date;
}

export interface PaymentRecord {
  readonly id: string;
  readonly applicationId: string;
  readonly method: PaymentMethod;
  readonly amountMad: number;
  readonly status: PaymentStatus;
  readonly reference: string | null;
  readonly note: string | null;
  readonly recordedById: string;
  readonly recordedAt: Date;
}

export interface UserRecord {
  readonly id: string;
  readonly authId: string | null;
  readonly email: string;
  readonly phone: string | null;
  readonly fullName: string;
  readonly role: UserRole;
}

export interface AiDocumentFindingRecord {
  readonly documentId: string;
  readonly slot: DocumentSlot;
  readonly verdict: AiVerdict;
  readonly confidence: number;
  readonly reasons: readonly string[];
  readonly quality: {
    readonly blurScore: number | null;
    readonly resolution: { readonly width: number; readonly height: number } | null;
    readonly glareScore: number | null;
  };
  readonly extracted: {
    readonly fullNameMasked: string | null;
    readonly documentNumberMasked: string | null;
    readonly expiryDate: string | null;
    readonly mrzValid: boolean | null;
  };
}

export interface AiReportRecord {
  readonly applicationId: string;
  readonly reference: string;
  readonly provider: string;
  readonly model: string | null;
  readonly documents: readonly AiDocumentFindingRecord[];
  readonly overallVerdict: AiVerdict;
  readonly summary: string;
  readonly generatedAt: Date;
  readonly createdAt: Date;
}

export interface AuditRecord {
  readonly actorId: string | null;
  readonly actorRole: AuditActorRole;
  readonly action: AuditAction;
  readonly entityType: 'Application' | 'Document' | 'ConsentLog' | 'Payment' | 'User';
  readonly entityId: string;
  readonly applicationId: string | null;
  readonly metadata: Readonly<Record<string, unknown>>;
  readonly ipHash: string | null;
  readonly userAgent: string | null;
  readonly createdAt: Date;
}
