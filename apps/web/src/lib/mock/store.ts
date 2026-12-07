import type { ApplicationStatus, DocumentSlot, PackId } from '@visago/shared-types';
import type {
  AdminAiReport,
  AdminAuditEntry,
  AdminDocument,
  AdminNote,
  AdminPayment,
  AdminStatusHistoryEntry,
} from '../admin-types';
import type { ApplicantInput } from '../api-types';

export interface MockAdvisorMessage {
  message: string;
  sentAt: string;
}

export interface MockApplication {
  readonly id: string;
  readonly reference: string;
  readonly packId: PackId;
  readonly applicant: ApplicantInput;
  readonly createdAt: string;
  updatedAt: string;
  documents: Map<DocumentSlot, AdminDocument>;
  status: ApplicationStatus;
  consentAccepted: boolean;
  otpCode: string | null;
  trackingToken: string | null;
  advisorMessages: MockAdvisorMessage[];
  advisorId: string | null;
  statusHistory: AdminStatusHistoryEntry[];
  notes: AdminNote[];
  payments: AdminPayment[];
  auditLog: AdminAuditEntry[];
}

export interface MockStore {
  readonly applications: Map<string, MockApplication>;
  readonly references: Map<string, string>;
  seeded: boolean;
}

type MockRuntime = typeof globalThis & { __visagoPreviewStore?: MockStore };

const STORAGE_KEY = 'visago-preview-store-v3';

type SerializedApplication = Omit<MockApplication, 'documents'> & {
  documents: [DocumentSlot, AdminDocument][];
};

interface PersistedStore {
  readonly seeded: boolean;
  readonly applications: readonly SerializedApplication[];
}

function browserStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function createEmptyStore(): MockStore {
  return {
    applications: new Map<string, MockApplication>(),
    references: new Map<string, string>(),
    seeded: false,
  };
}

function hydrate(store: MockStore): void {
  const storage = browserStorage();
  if (!storage) return;
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return;
  try {
    const parsed: unknown = JSON.parse(raw);
    const persisted: PersistedStore | null = Array.isArray(parsed)
      ? { seeded: false, applications: parsed as SerializedApplication[] }
      : typeof parsed === 'object' && parsed !== null
        ? (parsed as PersistedStore)
        : null;
    if (!persisted || !Array.isArray(persisted.applications)) return;
    for (const entry of persisted.applications) {
      if (!entry || typeof entry.id !== 'string' || typeof entry.reference !== 'string') continue;
      const application: MockApplication = {
        ...entry,
        documents: new Map<DocumentSlot, AdminDocument>(entry.documents ?? []),
      };
      store.applications.set(application.id, application);
      store.references.set(application.reference, application.id);
    }
    store.seeded = persisted.seeded === true;
  } catch {
    storage.removeItem(STORAGE_KEY);
  }
}

const runtime = globalThis as MockRuntime;

export const mockStore: MockStore =
  runtime.__visagoPreviewStore ??
  (runtime.__visagoPreviewStore = (() => {
    const store = createEmptyStore();
    hydrate(store);
    return store;
  })());

export function persistMockStore(): void {
  const storage = browserStorage();
  if (!storage) return;
  const persisted: PersistedStore = {
    seeded: mockStore.seeded,
    applications: Array.from(mockStore.applications.values()).map((application) => ({
      ...application,
      documents: Array.from(application.documents.entries()),
    })),
  };
  storage.setItem(STORAGE_KEY, JSON.stringify(persisted));
}

export function clearPersistedMockStore(): void {
  const storage = browserStorage();
  storage?.removeItem(STORAGE_KEY);
}

/**
 * Type partagé avec le générateur de rapports IA pour éviter toute dérive.
 */
export type MockAiReport = AdminAiReport;
