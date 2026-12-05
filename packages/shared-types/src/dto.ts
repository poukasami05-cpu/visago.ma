import type { DocumentSlot } from './documents';
import type { ApplicationStatus } from './dossier-status';
import type { PackId } from './packs';

export const LOCALES = ['fr', 'ar', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const DOCUMENT_STATUSES = [
  'PENDING_UPLOAD',
  'UPLOADED',
  'AI_CHECKED',
  'ACCEPTED',
  'REJECTED',
  'PURGED',
] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

export const AI_VERDICTS = ['OK', 'WARNING', 'PROBLEM'] as const;
export type AiVerdict = (typeof AI_VERDICTS)[number];

export const PAYMENT_METHODS = ['CASH', 'BANK_TRANSFER', 'CMI'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ['PENDING', 'PAID', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const USER_ROLES = ['CLIENT', 'ADVISOR', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export type PaymentChannel = 'EMAIL' | 'SMS';

export interface ApplicantInput {
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string;
  readonly phone: string;
  readonly birthDate?: string;
  readonly nationality?: string;
  readonly city?: string;
  readonly address?: string;
  readonly plannedReturnDate?: string;
}

export interface CreateApplicationInput {
  readonly packId: PackId;
  readonly applicant: ApplicantInput;
  readonly locale?: Locale;
}

export interface ApplicationCreatedResponse {
  readonly id: string;
  readonly reference: string;
  readonly packId: PackId;
  readonly status: ApplicationStatus;
}

export interface ConsentInput {
  readonly accepted: true;
  readonly consentVersion: string;
}

export interface UploadFileDescriptor {
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

export interface UploadRequestInput {
  readonly slot: DocumentSlot;
  readonly files: readonly UploadFileDescriptor[];
}

export interface SignedUploadTarget {
  readonly docId: string;
  readonly slot: DocumentSlot;
  readonly storagePath: string;
  readonly uploadUrl: string;
  readonly token: string;
  readonly expiresAt: string;
}

export interface UploadUrlsResponse {
  readonly uploads: readonly SignedUploadTarget[];
}

export interface DocumentSummary {
  readonly id: string;
  readonly slot: DocumentSlot;
  readonly status: DocumentStatus;
  readonly fileName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
  readonly uploadedAt: string | null;
  readonly viewAvailable: boolean;
}

export interface StatusEventSummary {
  readonly id: string;
  readonly fromStatus: ApplicationStatus | null;
  readonly toStatus: ApplicationStatus;
  readonly reason: string | null;
  readonly automatic: boolean;
  readonly createdAt: string;
}

export interface AdvisorMessage {
  readonly id: string;
  readonly body: string;
  readonly authorRole: UserRole;
  readonly createdAt: string;
}

export interface AiReportSummary {
  readonly verdict: AiVerdict;
  readonly summary: string;
  readonly reasons: readonly string[];
  readonly generatedAt: string;
}

export interface TrackingSummary {
  readonly reference: string;
  readonly packId: PackId;
  readonly status: ApplicationStatus;
  readonly applicantFirstName: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly documents: readonly DocumentSummary[];
  readonly timeline: readonly StatusEventSummary[];
  readonly aiSummary: AiReportSummary | null;
  readonly advisorMessages: readonly AdvisorMessage[];
}

export interface AdminApplicationListItem {
  readonly id: string;
  readonly reference: string;
  readonly packId: PackId;
  readonly status: ApplicationStatus;
  readonly applicantName: string;
  readonly advisorId: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface PaginatedResponse<T> {
  readonly items: readonly T[];
  readonly nextCursor: string | null;
  readonly total?: number;
}

export interface StatusUpdateInput {
  readonly to: ApplicationStatus;
  readonly reason?: string;
  readonly messageToClient?: string;
}

export interface PaymentInput {
  readonly method: PaymentMethod;
  readonly amountMad: number;
  readonly status: PaymentStatus;
  readonly reference?: string;
  readonly note?: string;
}

export interface OtpRequestInput {
  readonly reference: string;
  readonly email?: string;
  readonly phone?: string;
}

export interface OtpVerifyInput {
  readonly reference: string;
  readonly code: string;
}

export interface TrackingTokenResponse {
  readonly token: string;
  readonly expiresAt: string;
}

export interface ApiErrorBody {
  readonly code: string;
  readonly message: string;
  readonly requestId?: string;
  readonly details?: readonly { readonly path: string; readonly message: string }[];
}
