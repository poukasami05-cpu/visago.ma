import type { ApplicationStatus, DocumentSlot, PackId } from '@visago/shared-types';
import type {
  ApplicantInput,
  ConsentInput,
  CreateApplicationInput,
  OtpInput,
  OtpRequestInput,
} from '@visago/validation';

export type { ApplicantInput, ConsentInput, CreateApplicationInput, OtpInput, OtpRequestInput };

export interface CreatedApplication {
  readonly id: string;
  readonly reference: string;
}

export interface TrackingOtpResult {
  readonly accepted: boolean;
  readonly devCode?: string;
}

export interface TrackingSession {
  readonly token: string;
  readonly reference: string;
}

export interface TrackingDocument {
  readonly slot: DocumentSlot;
  readonly label: string;
  readonly status: 'PENDING' | 'RECEIVED' | 'ACTION_REQUIRED';
}

export interface TrackingRecord {
  readonly id: string;
  readonly reference: string;
  readonly packId: PackId;
  readonly status: ApplicationStatus;
  readonly createdAt: string;
  readonly documents: readonly TrackingDocument[];
  readonly aiSummary: string | null;
  readonly advisorMessages: readonly {
    readonly message: string;
    readonly sentAt: string;
  }[];
}
