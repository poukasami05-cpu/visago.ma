import type { MongoCollectionDefinition, MongoIndexSpecification } from '../types';

export const AUDIT_LOG_COLLECTION = 'audit_logs';

/** Rétention des journaux d'audit : 2 ans. */
export const AUDIT_LOG_TTL_SECONDS = 2 * 365 * 24 * 60 * 60;

export type AuditActorRole = 'CLIENT' | 'ADVISOR' | 'ADMIN' | 'SYSTEM';

export type AuditAction =
  | 'APPLICATION_CREATED'
  | 'CONSENT_RECORDED'
  | 'DOCUMENT_UPLOAD_URL_ISSUED'
  | 'DOCUMENT_UPLOADED'
  | 'DOCUMENT_VIEWED'
  | 'AI_REPORT_RECEIVED'
  | 'STATUS_CHANGED'
  | 'NOTE_ADDED'
  | 'PAYMENT_RECORDED'
  | 'OTP_SENT'
  | 'OTP_VERIFIED'
  | 'DOCUMENTS_PURGED'
  | 'DELETION_REQUESTED'
  | 'DELETION_HANDLED';

export interface AuditLogEntry {
  readonly actorId: string | null;
  readonly actorRole: AuditActorRole;
  readonly action: AuditAction;
  readonly entityType: 'Application' | 'Document' | 'ConsentLog' | 'Payment' | 'User';
  readonly entityId: string;
  readonly applicationId: string | null;
  readonly metadata: Readonly<Record<string, unknown>>;
  /** Aucune donnée sensible (numéro de passeport/CIN, URL signée, contenu de document). */
  readonly ipHash: string | null;
  readonly userAgent: string | null;
  readonly createdAt: Date;
}

const AUDIT_LOG_INDEXES: readonly MongoIndexSpecification[] = [
  {
    key: { createdAt: 1 },
    name: 'audit_logs_ttl_2y',
    expireAfterSeconds: AUDIT_LOG_TTL_SECONDS,
  },
  {
    key: { entityType: 1, entityId: 1, createdAt: -1 },
    name: 'audit_logs_entity_created',
  },
  { key: { applicationId: 1, createdAt: -1 }, name: 'audit_logs_application_created' },
  { key: { actorId: 1, createdAt: -1 }, name: 'audit_logs_actor_created' },
  { key: { action: 1, createdAt: -1 }, name: 'audit_logs_action_created' },
];

export const AUDIT_LOG_DEFINITION: MongoCollectionDefinition<AuditLogEntry> = {
  name: AUDIT_LOG_COLLECTION,
  description: 'Journal d’audit immuable (TTL 2 ans). Aucune donnée personnelle sensible en clair.',
  indexes: AUDIT_LOG_INDEXES,
};
