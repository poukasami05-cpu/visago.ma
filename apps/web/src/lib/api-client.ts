import type { DocumentSlot } from '@visago/shared-types';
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
import { createHttpClient } from './http-client';
import { createMockClient } from './mock/client';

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

const isHttpMode = process.env.NEXT_PUBLIC_API_MODE?.trim().toLowerCase() === 'http';

export const apiClient: ApplicationApiClient = isHttpMode
  ? createHttpClient(process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000')
  : createMockClient();
