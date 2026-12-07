import type { DocumentSlot, StatusUpdateInput } from '@visago/shared-types';
import type {
  AdminApplicationDetail,
  AdminApplicationListResult,
  AdminAuditEntry,
  AdminDocumentStatusInput,
  AdminFilters,
  AdminNoteInput,
  AdminPaymentInput,
  AdminSession,
} from './admin-types';
import type {
  ConsentInput,
  CreateApplicationInput,
  CreatedApplication,
  OtpInput,
  OtpRequestInput,
  TrackingOtpResult,
  TrackingRecord,
  TrackingSession,
} from './api-types';
import { createHttpAdminClient } from './http-admin-client';
import { createHttpClient } from './http-client';
import { createMockAdminClient } from './mock/admin-client';
import { createMockClient } from './mock/client';

export type {
  AdminApplicationDetail,
  AdminApplicationListItem,
  AdminApplicationListResult,
  AdminAuditEntry,
  AdminDocument,
  AdminDocumentStatusInput,
  AdminFilters,
  AdminNote,
  AdminNoteInput,
  AdminPayment,
  AdminPaymentInput,
  AdminSession,
  AdminStatusCounters,
  AdminStatusHistoryEntry,
  AdminUser,
} from './admin-types';
export { AdminApiError } from './admin-types';
export type {
  CreatedApplication,
  TrackingOtpResult,
  TrackingRecord,
  TrackingSession,
} from './api-types';

export interface ApplicationApiClient {
  createApplication(input: CreateApplicationInput): Promise<CreatedApplication>;
  recordConsent(applicationId: string, input: ConsentInput): Promise<void>;
  uploadDocument(applicationId: string, slot: DocumentSlot, file: File): Promise<void>;
  requestTrackingOtp(input: OtpRequestInput): Promise<TrackingOtpResult>;
  verifyTrackingOtp(input: OtpInput): Promise<TrackingSession>;
  getTracking(reference: string, token: string): Promise<TrackingRecord>;
}

export interface AdminApi {
  listApplications(filter: AdminFilters, actor: AdminSession): Promise<AdminApplicationListResult>;
  getApplication(id: string, actor: AdminSession): Promise<AdminApplicationDetail>;
  getDocumentViewUrl(
    documentId: string,
    actor: AdminSession,
  ): Promise<{ readonly url: string; readonly expiresAt: string }>;
  updateStatus(
    id: string,
    input: StatusUpdateInput,
    actor: AdminSession,
  ): Promise<AdminApplicationDetail>;
  assignAdvisor(
    id: string,
    advisorId: string | null,
    actor: AdminSession,
  ): Promise<AdminApplicationDetail>;
  addNote(id: string, input: AdminNoteInput, actor: AdminSession): Promise<AdminApplicationDetail>;
  recordPayment(
    id: string,
    input: AdminPaymentInput,
    actor: AdminSession,
  ): Promise<AdminApplicationDetail>;
  setDocumentStatus(
    documentId: string,
    input: AdminDocumentStatusInput,
    actor: AdminSession,
  ): Promise<AdminApplicationDetail>;
  getAuditLog(id: string, actor: AdminSession): Promise<readonly AdminAuditEntry[]>;
}

const isHttpMode = process.env.NEXT_PUBLIC_API_MODE?.trim().toLowerCase() === 'http';
const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000';

export const apiClient: ApplicationApiClient = isHttpMode
  ? createHttpClient(apiBaseUrl)
  : createMockClient();

export const adminApiClient: AdminApi = isHttpMode
  ? createHttpAdminClient(apiBaseUrl)
  : createMockAdminClient();
