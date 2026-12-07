import {
  DOCUMENT_SLOT_LIST,
  REQUIRED_DOCUMENT_SLOTS,
  getPack,
  generateReference,
  normalizeReference,
} from '@visago/shared-types';
import {
  consentSchema,
  createApplicationSchema,
  otpRequestSchema,
  otpSchema,
  uploadRequestSchema,
} from '@visago/validation';
import type {
  ApplicationApiClient,
  CreatedApplication,
  TrackingOtpResult,
  TrackingRecord,
  TrackingSession,
} from '../api-client';
import { createMockDocument } from './admin-data';
import { mockStore, persistMockStore, type MockApplication } from './store';

const MOCK_DELAY_MS = 380;
const CONSENT_VERSION = 'law-09-08-v1';

function delay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
}

function makeId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `preview-${Date.now()}-${Math.random()}`;
}

function makeOtp(): string {
  const values = new Uint32Array(1);
  globalThis.crypto?.getRandomValues(values);
  const value = values[0] ?? Math.floor(Math.random() * 1_000_000);
  return String(value % 1_000_000).padStart(6, '0');
}

function findApplicationByReference(reference: string): MockApplication | undefined {
  const id = mockStore.references.get(normalizeReference(reference));
  return id ? mockStore.applications.get(id) : undefined;
}

function toTrackingRecord(application: MockApplication): TrackingRecord {
  const pack = getPack(application.packId);
  return {
    id: application.id,
    reference: application.reference,
    packId: application.packId,
    status: application.status,
    createdAt: application.createdAt,
    documents: DOCUMENT_SLOT_LIST.map((definition) => {
      const document = application.documents.get(definition.slot);
      return {
        slot: definition.slot,
        label: definition.label,
        status: document
          ? document.status === 'REJECTED'
            ? 'ACTION_REQUIRED'
            : 'RECEIVED'
          : 'PENDING',
      };
    }),
    aiSummary:
      application.status === 'ADVISOR_REVIEW'
        ? `Le pré-contrôle est terminé. Un conseiller vérifie votre dossier ${pack.shortName}.`
        : application.status === 'AI_REVIEWING'
          ? 'Le pré-contrôle automatisé de vos documents est en cours.'
          : null,
    advisorMessages: application.advisorMessages,
  };
}

export function createMockClient(): ApplicationApiClient {
  return {
    async createApplication(input): Promise<CreatedApplication> {
      const parsed = createApplicationSchema.parse(input);
      await delay();
      let reference = generateReference();
      while (mockStore.references.has(reference)) reference = generateReference();
      const now = new Date().toISOString();
      const application: MockApplication = {
        id: makeId(),
        reference,
        packId: parsed.packId,
        applicant: parsed.applicant,
        createdAt: now,
        updatedAt: now,
        documents: new Map(),
        status: 'SUBMITTED',
        consentAccepted: false,
        otpCode: null,
        trackingToken: null,
        advisorMessages: [],
        advisorId: null,
        statusHistory: [
          {
            id: makeId(),
            fromStatus: null,
            toStatus: 'SUBMITTED',
            reason: 'Dossier créé.',
            message: null,
            automatic: false,
            actorName: 'Client',
            createdAt: now,
          },
        ],
        notes: [],
        payments: [],
        auditLog: [
          {
            id: makeId(),
            actorName: 'Client',
            actorRole: 'SYSTEM',
            action: 'APPLICATION_CREATED',
            detail: reference,
            createdAt: now,
          },
        ],
      };
      mockStore.applications.set(application.id, application);
      mockStore.references.set(reference, application.id);
      persistMockStore();
      return { id: application.id, reference };
    },

    async recordConsent(applicationId, input) {
      const parsed = consentSchema.parse(input);
      await delay();
      const application = mockStore.applications.get(applicationId);
      if (!application) throw new Error('Dossier introuvable dans l’aperçu.');
      application.consentAccepted = parsed.accepted && parsed.consentVersion === CONSENT_VERSION;
      if (!application.consentAccepted) throw new Error('Version de consentement invalide.');
      persistMockStore();
    },

    async uploadDocument(applicationId, slot, file) {
      const input = {
        slot,
        files: [{ fileName: file.name, mimeType: file.type, sizeBytes: file.size }],
      };
      uploadRequestSchema.parse(input);
      await delay();
      const application = mockStore.applications.get(applicationId);
      if (!application) throw new Error('Dossier introuvable dans l’aperçu.');
      if (!application.consentAccepted) throw new Error('Veuillez accepter le consentement.');
      const now = new Date().toISOString();
      application.documents.set(
        slot,
        createMockDocument(slot, {
          fileName: file.name,
          mimeType: file.type,
          uploadedAt: now,
        }),
      );
      application.updatedAt = now;
      const allRequiredUploaded = REQUIRED_DOCUMENT_SLOTS.every((required) =>
        application.documents.has(required),
      );
      if (allRequiredUploaded && application.status === 'SUBMITTED') {
        application.status = 'AI_REVIEWING';
        application.statusHistory.push({
          id: makeId(),
          fromStatus: 'SUBMITTED',
          toStatus: 'AI_REVIEWING',
          reason: 'Tous les documents requis sont déposés.',
          message: null,
          automatic: true,
          actorName: 'Système',
          createdAt: now,
        });
        setTimeout(() => {
          const current = mockStore.applications.get(applicationId);
          if (current?.status === 'AI_REVIEWING') {
            const transitionAt = new Date().toISOString();
            current.status = 'ADVISOR_REVIEW';
            current.updatedAt = transitionAt;
            current.statusHistory.push({
              id: makeId(),
              fromStatus: 'AI_REVIEWING',
              toStatus: 'ADVISOR_REVIEW',
              reason: 'Pré-contrôle terminé.',
              message: null,
              automatic: true,
              actorName: 'Système',
              createdAt: transitionAt,
            });
            persistMockStore();
          }
        }, 2_800);
      }
      persistMockStore();
    },

    async requestTrackingOtp(input): Promise<TrackingOtpResult> {
      const parsed = otpRequestSchema.parse(input);
      await delay();
      const application = findApplicationByReference(parsed.reference);
      const matchesEmail = !parsed.email || parsed.email === application?.applicant.email;
      const matchesPhone = !parsed.phone || parsed.phone === application?.applicant.phone;
      if (application && matchesEmail && matchesPhone) {
        application.otpCode = makeOtp();
        persistMockStore();
        return { accepted: true, devCode: application.otpCode };
      }
      return { accepted: true };
    },

    async verifyTrackingOtp(input): Promise<TrackingSession> {
      const parsed = otpSchema.parse(input);
      await delay();
      const application = findApplicationByReference(parsed.reference);
      if (!application || application.otpCode !== parsed.code) {
        throw new Error('Code incorrect ou expiré. Vérifiez le code et réessayez.');
      }
      const token = makeId();
      application.trackingToken = token;
      application.otpCode = null;
      persistMockStore();
      return { token, reference: application.reference };
    },

    async getTracking(reference, token): Promise<TrackingRecord> {
      await delay();
      const application = findApplicationByReference(reference);
      if (!application || application.trackingToken !== token) {
        throw new Error('Session de suivi expirée. Demandez un nouveau code.');
      }
      return toTrackingRecord(application);
    },
  };
}
