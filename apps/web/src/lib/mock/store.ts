import type { ApplicationStatus, DocumentSlot, PackId } from '@visago/shared-types';
import type { ApplicantInput } from '../api-types';

export interface MockApplication {
  readonly id: string;
  readonly reference: string;
  readonly packId: PackId;
  readonly applicant: ApplicantInput;
  readonly createdAt: string;
  documents: Set<DocumentSlot>;
  status: ApplicationStatus;
  consentAccepted: boolean;
  otpCode: string | null;
  trackingToken: string | null;
  advisorMessages: { message: string; sentAt: string }[];
}

export interface MockStore {
  readonly applications: Map<string, MockApplication>;
  readonly references: Map<string, string>;
}

type MockRuntime = typeof globalThis & { __visagoPreviewStore?: MockStore };

const runtime = globalThis as MockRuntime;

export const mockStore: MockStore =
  runtime.__visagoPreviewStore ??
  (runtime.__visagoPreviewStore = {
    applications: new Map<string, MockApplication>(),
    references: new Map<string, string>(),
  });
