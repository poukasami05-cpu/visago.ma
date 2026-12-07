import { getAllowedTransitions } from '@visago/shared-types';
import type {
  AiVerdict,
  ApplicationStatus,
  DocumentSlot,
  PackId,
  PaymentMethod,
  PaymentStatus,
  UserRole,
} from '@visago/shared-types';
import type { ApplicantInput } from './api-types';

export type AdminRole = Extract<UserRole, 'ADVISOR' | 'ADMIN'>;

export interface AdminSession {
  readonly email: string;
  readonly name: string;
  readonly role: AdminRole;
  readonly advisorId: string | null;
  readonly accessToken?: string;
}

export interface AdminUser {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: AdminRole;
}

export type AdminNoteVisibility = 'INTERNAL' | 'CLIENT';

export type AdminDocumentStatus = 'UPLOADED' | 'AI_CHECKED' | 'ACCEPTED' | 'REJECTED';

export interface AdminExtractedField {
  readonly label: string;
  readonly value: string;
}

export interface AdminAiReport {
  readonly verdict: AiVerdict;
  readonly reasons: readonly string[];
  readonly confidence: number;
  readonly extractedFields: readonly AdminExtractedField[];
  readonly generatedAt: string;
}

export interface AdminDocument {
  readonly id: string;
  readonly slot: DocumentSlot;
  readonly label: string;
  readonly status: AdminDocumentStatus;
  readonly fileName: string;
  readonly mimeType: string;
  readonly previewUrl: string | null;
  readonly uploadedAt: string;
  readonly rejectionReason: string | null;
  readonly aiReport: AdminAiReport;
}

export interface AdminStatusHistoryEntry {
  readonly id: string;
  readonly fromStatus: ApplicationStatus | null;
  readonly toStatus: ApplicationStatus;
  readonly reason: string | null;
  readonly message: string | null;
  readonly automatic: boolean;
  readonly actorName: string;
  readonly createdAt: string;
}

export interface AdminNote {
  readonly id: string;
  readonly body: string;
  readonly visibility: AdminNoteVisibility;
  readonly authorName: string;
  readonly createdAt: string;
}

export interface AdminPayment {
  readonly id: string;
  readonly amountMad: number;
  readonly method: PaymentMethod;
  readonly status: PaymentStatus;
  readonly date: string;
  readonly reference: string | null;
  readonly note: string | null;
  readonly recordedBy: string;
}

export type AdminAuditRole = AdminRole | 'SYSTEM';

export interface AdminAuditEntry {
  readonly id: string;
  readonly actorName: string;
  readonly actorRole: AdminAuditRole;
  readonly action: string;
  readonly detail: string;
  readonly createdAt: string;
}

export interface AdminApplicationListItem {
  readonly id: string;
  readonly reference: string;
  readonly packId: PackId;
  readonly status: ApplicationStatus;
  readonly applicantName: string;
  readonly advisorId: string | null;
  readonly advisorName: string | null;
  readonly aiVerdict: AiVerdict | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AdminApplicationDetail {
  readonly id: string;
  readonly reference: string;
  readonly packId: PackId;
  readonly status: ApplicationStatus;
  readonly applicant: ApplicantInput;
  readonly applicantName: string;
  readonly advisor: AdminUser | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly documents: readonly AdminDocument[];
  readonly statusHistory: readonly AdminStatusHistoryEntry[];
  readonly notes: readonly AdminNote[];
  readonly payments: readonly AdminPayment[];
  readonly auditLog: readonly AdminAuditEntry[];
}

export interface AdminFilters {
  readonly status?: ApplicationStatus;
  readonly packId?: PackId;
  readonly advisorId?: string;
  readonly search?: string;
  readonly from?: string;
  readonly to?: string;
  readonly assignedToMe?: boolean;
  readonly sort?: 'date_desc' | 'date_asc';
  readonly cursor?: string;
  readonly limit?: number;
}

export type AdminStatusCounters = Readonly<Record<ApplicationStatus, number>>;

export interface AdminApplicationListResult {
  readonly items: readonly AdminApplicationListItem[];
  readonly nextCursor: string | null;
  readonly counters: AdminStatusCounters;
}

export interface AdminNoteInput {
  readonly body: string;
  readonly visibility: AdminNoteVisibility;
}

export interface AdminDocumentStatusInput {
  readonly status: 'ACCEPTED' | 'REJECTED';
  readonly reason?: string;
}

export interface AdminPaymentInput {
  readonly amountMad: number;
  readonly method: PaymentMethod;
  readonly status?: PaymentStatus;
  readonly date?: string;
  readonly reference?: string;
  readonly note?: string;
}

export type AdminErrorCode =
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'INVALID_TRANSITION'
  | 'VALIDATION'
  | 'UNKNOWN';

export class AdminApiError extends Error {
  readonly code: AdminErrorCode;

  constructor(code: AdminErrorCode, message: string) {
    super(message);
    this.name = 'AdminApiError';
    this.code = code;
  }
}

/**
 * Retourne les transitions autorisées pour un rôle donné.
 * La clôture (CLOSED) reste réservée aux administrateurs, comme côté API.
 */
export function getRoleAllowedTransitions(
  status: ApplicationStatus,
  role: AdminRole,
): readonly ApplicationStatus[] {
  const allowed = getAllowedTransitions(status);
  return role === 'ADMIN' ? allowed : allowed.filter((target) => target !== 'CLOSED');
}

export interface PaymentSummary {
  readonly packPriceMad: number;
  readonly paidMad: number;
  readonly dueMad: number;
}

export function getPaymentSummary(
  packPriceMad: number,
  payments: readonly Pick<AdminPayment, 'amountMad' | 'status'>[],
): PaymentSummary {
  const paidMad = payments
    .filter((payment) => payment.status === 'PAID')
    .reduce((total, payment) => total + payment.amountMad, 0);
  return {
    packPriceMad,
    paidMad,
    dueMad: Math.max(0, packPriceMad - paidMad),
  };
}

export function isApplicationVisibleTo(
  session: AdminSession,
  application: { readonly advisorId: string | null },
): boolean {
  if (session.role === 'ADMIN') return true;
  return application.advisorId !== null && application.advisorId === session.advisorId;
}

const VERDICT_SEVERITY: Readonly<Record<AiVerdict, number>> = { OK: 0, WARNING: 1, PROBLEM: 2 };

export function worstAiVerdict(
  verdicts: readonly (AiVerdict | null | undefined)[],
): AiVerdict | null {
  let worst: AiVerdict | null = null;
  for (const verdict of verdicts) {
    if (!verdict) continue;
    if (worst === null || VERDICT_SEVERITY[verdict] > VERDICT_SEVERITY[worst]) worst = verdict;
  }
  return worst;
}

/**
 * Masque un identifiant sensible en ne conservant que ses 4 derniers caractères.
 */
export function maskIdentifier(value: string): string {
  const normalized = value.trim();
  if (normalized.length === 0) return '';
  const visible = normalized.slice(-4);
  return `${'•'.repeat(Math.max(0, normalized.length - visible.length))}${visible}`;
}
