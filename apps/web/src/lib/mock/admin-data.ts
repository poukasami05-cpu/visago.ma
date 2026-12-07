import {
  DOCUMENT_SLOT_DEFINITIONS,
  canTransition,
  getPack,
  type AiVerdict,
  type ApplicationStatus,
  type DocumentSlot,
  type PackId,
} from '@visago/shared-types';
import {
  maskIdentifier,
  worstAiVerdict,
  type AdminAiReport,
  type AdminApplicationDetail,
  type AdminApplicationListItem,
  type AdminAuditEntry,
  type AdminDocument,
  type AdminNote,
  type AdminPayment,
  type AdminStatusHistoryEntry,
  type AdminUser,
} from '../admin-types';
import type { ApplicantInput } from '../api-types';
import { mockStore, persistMockStore, type MockApplication } from './store';

export const MOCK_ADMIN_PASSWORD = 'visago2026';

export const PRIMARY_ADVISOR: AdminUser = {
  id: 'adv-1',
  name: 'Nadia El Fassi',
  email: 'conseiller@visago.demo',
  role: 'ADVISOR',
};

export const SECONDARY_ADVISOR: AdminUser = {
  id: 'adv-2',
  name: 'Omar Benjelloun',
  email: 'omar.conseiller@visago.demo',
  role: 'ADVISOR',
};

export const MOCK_ADVISORS: readonly AdminUser[] = [PRIMARY_ADVISOR, SECONDARY_ADVISOR];

export interface MockAdminAccount {
  readonly email: string;
  readonly name: string;
  readonly role: 'ADMIN' | 'ADVISOR';
  readonly advisorId: string | null;
}

export const MOCK_ADMIN_ACCOUNTS: readonly MockAdminAccount[] = [
  {
    email: 'admin@visago.demo',
    name: 'Directeur Démo',
    role: 'ADMIN',
    advisorId: null,
  },
  {
    email: PRIMARY_ADVISOR.email,
    name: PRIMARY_ADVISOR.name,
    role: 'ADVISOR',
    advisorId: PRIMARY_ADVISOR.id,
  },
];

export function getAdvisorById(id: string | null): AdminUser | null {
  if (!id) return null;
  return MOCK_ADVISORS.find((advisor) => advisor.id === id) ?? null;
}

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const FIRST_NAMES = [
  'Salma',
  'Youssef',
  'Imane',
  'Karim',
  'Nadia',
  'Mehdi',
  'Sofia',
  'Rachid',
  'Aya',
  'Hamza',
  'Leila',
  'Amine',
  'Hajar',
  'Omar',
  'Sara',
  'Ilyas',
  'Meryem',
  'Yasmine',
  'Anas',
  'Nawal',
  'Zakaria',
  'Kenza',
  'Bilal',
  'Ghita',
  'Adil',
] as const;

const LAST_NAMES = [
  'Bennani',
  'El Idrissi',
  'Amrani',
  'Tazi',
  'Alaoui',
  'Bensalah',
  'Chraibi',
  'Ouazzani',
  'Berrada',
  'Lahlou',
  'Sekkat',
  'Fassi',
  'Mansouri',
  'Kabbaj',
  'Rachidi',
  'Naciri',
  'Ziani',
  'Haddadi',
  'Belkacem',
  'Souiri',
  'Moutawakil',
  'Kadiri',
  'Rifai',
  'Benkirane',
  'Sabri',
] as const;

const STATUS_PLAN: readonly ApplicationStatus[] = [
  'SUBMITTED',
  'SUBMITTED',
  'AI_REVIEWING',
  'AI_REVIEWING',
  'ADVISOR_REVIEW',
  'ADVISOR_REVIEW',
  'ADVISOR_REVIEW',
  'ADVISOR_REVIEW',
  'ADVISOR_REVIEW',
  'ADVISOR_REVIEW',
  'ADVISOR_REVIEW',
  'ADVISOR_REVIEW',
  'ACTION_REQUIRED',
  'ACTION_REQUIRED',
  'ACTION_REQUIRED',
  'ACTION_REQUIRED',
  'READY_FOR_DEPOSIT',
  'READY_FOR_DEPOSIT',
  'READY_FOR_DEPOSIT',
  'READY_FOR_DEPOSIT',
  'COMPLETED',
  'COMPLETED',
  'COMPLETED',
  'COMPLETED',
  'CLOSED',
];

const PACK_PLAN: readonly PackId[] = [
  'standard',
  'premium',
  'gold',
  'premium',
  'standard',
  'premium',
  'gold',
  'standard',
  'premium',
  'premium',
  'standard',
  'gold',
  'premium',
  'standard',
  'gold',
  'premium',
  'standard',
  'premium',
  'gold',
  'premium',
  'standard',
  'premium',
  'gold',
  'premium',
  'standard',
];

const STATUS_PATH: Readonly<Record<ApplicationStatus, readonly ApplicationStatus[]>> = {
  SUBMITTED: ['SUBMITTED'],
  AI_REVIEWING: ['SUBMITTED', 'AI_REVIEWING'],
  ADVISOR_REVIEW: ['SUBMITTED', 'AI_REVIEWING', 'ADVISOR_REVIEW'],
  ACTION_REQUIRED: ['SUBMITTED', 'AI_REVIEWING', 'ADVISOR_REVIEW', 'ACTION_REQUIRED'],
  READY_FOR_DEPOSIT: ['SUBMITTED', 'AI_REVIEWING', 'ADVISOR_REVIEW', 'READY_FOR_DEPOSIT'],
  COMPLETED: ['SUBMITTED', 'AI_REVIEWING', 'ADVISOR_REVIEW', 'READY_FOR_DEPOSIT', 'COMPLETED'],
  CLOSED: ['SUBMITTED', 'AI_REVIEWING', 'ADVISOR_REVIEW', 'CLOSED'],
};

const AI_REASONS: Readonly<Record<AiVerdict, readonly string[]>> = {
  OK: ['Document lisible et conforme aux attentes du pré-contrôle.'],
  WARNING: [
    'La lisibilité est correcte mais le cadrage pourrait être amélioré.',
    'Une zone du document est légèrement floue : vérification humaine conseillée.',
  ],
  PROBLEM: [
    'Le numéro détecté ne correspond pas aux informations déclarées.',
    'Le document semble expiré ou illisible : une nouvelle pièce est nécessaire.',
  ],
};

const VERDICT_CYCLE: readonly AiVerdict[] = ['OK', 'OK', 'WARNING', 'OK', 'PROBLEM'];

function makeId(prefix: string, index: number): string {
  return `${prefix}-${String(index + 1).padStart(3, '0')}`;
}

function seedReference(index: number): string {
  let value = index * 7 + 13;
  let code = '';
  for (let position = 0; position < 4; position += 1) {
    code = `${REFERENCE_ALPHABET[value % REFERENCE_ALPHABET.length]}${code}`;
    value = Math.floor(value / REFERENCE_ALPHABET.length);
  }
  return `VSG-26-${code}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildPlaceholderPreview(label: string, tone = '#F5EDDF'): string {
  const safeLabel = escapeXml(label);
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="460" viewBox="0 0 720 460">',
    `<rect width="720" height="460" fill="${tone}"/>`,
    '<rect x="36" y="36" width="648" height="388" rx="18" fill="#FFFFFF" opacity="0.92"/>',
    '<rect x="70" y="78" width="180" height="120" rx="12" fill="#E4E0D8"/>',
    '<circle cx="160" cy="128" r="34" fill="#D7B676"/>',
    '<path d="M108 190c8-30 96-30 104 0" fill="#D7B676"/>',
    `<text x="70" y="250" font-family="Inter, Arial" font-size="24" font-weight="700" fill="#0E1B2C">${safeLabel}</text>`,
    '<text x="70" y="288" font-family="Inter, Arial" font-size="16" fill="#697586">DOCUMENT FICTIF · APERÇU DE DÉMONSTRATION</text>',
    '<rect x="70" y="330" width="320" height="16" rx="8" fill="#E4E0D8"/>',
    '<rect x="70" y="358" width="240" height="16" rx="8" fill="#E4E0D8"/>',
    '<text x="560" y="386" font-family="Inter, Arial" font-size="14" font-weight="700" fill="#A8792F">VISAGO.MA</text>',
    '</svg>',
  ].join('');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function extractedFieldsForSlot(slot: DocumentSlot, index: number) {
  const suffix = String(1000 + index * 37).slice(-4);
  switch (slot) {
    case 'passport':
      return [
        { label: 'Numéro de passeport', value: maskIdentifier(`P${suffix}99`) },
        { label: 'Date d’expiration', value: '2031-05-18' },
      ];
    case 'cinRecto':
    case 'cinVerso':
      return [{ label: 'Numéro CIN', value: maskIdentifier(`AB${suffix}12`) }];
    case 'photo':
      return [{ label: 'Nom détecté', value: 'DÉMO' }];
    case 'extras':
      return [];
  }
}

export function buildMockAiReport(
  slot: DocumentSlot,
  verdict: AiVerdict,
  index: number,
  generatedAt: string,
): AdminAiReport {
  const confidence = Math.min(0.98, 0.62 + ((index * 7) % 34) / 100);
  return {
    verdict,
    reasons: AI_REASONS[verdict],
    confidence,
    extractedFields: extractedFieldsForSlot(slot, index),
    generatedAt,
  };
}

export interface MockDocumentOptions {
  readonly id?: string;
  readonly index?: number;
  readonly verdict?: AiVerdict;
  readonly status?: AdminDocument['status'];
  readonly uploadedAt?: string;
  readonly fileName?: string;
  readonly mimeType?: string;
}

export function createMockDocument(
  slot: DocumentSlot,
  options: MockDocumentOptions = {},
): AdminDocument {
  const index = options.index ?? 0;
  const definition = DOCUMENT_SLOT_DEFINITIONS[slot];
  const verdict = options.verdict ?? VERDICT_CYCLE[index % VERDICT_CYCLE.length] ?? 'OK';
  const asPdf = slot === 'passport' || slot === 'extras';
  const mimeType = options.mimeType ?? (asPdf ? 'application/pdf' : 'image/png');
  const fileName =
    options.fileName ??
    `demo-${slot}-${String(index + 1).padStart(2, '0')}.${asPdf ? 'pdf' : 'png'}`;
  const uploadedAt = options.uploadedAt ?? new Date().toISOString();
  return {
    id: options.id ?? `doc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    slot,
    label: definition.label,
    status: options.status ?? 'AI_CHECKED',
    fileName,
    mimeType,
    previewUrl: asPdf ? null : buildPlaceholderPreview(definition.label, '#F5EDDF'),
    uploadedAt,
    rejectionReason: null,
    aiReport: buildMockAiReport(slot, verdict, index, uploadedAt),
  };
}

function buildApplicant(index: number): ApplicantInput {
  const firstName = FIRST_NAMES[index % FIRST_NAMES.length] ?? 'Salma';
  const lastName = LAST_NAMES[index % LAST_NAMES.length] ?? 'Bennani';
  return {
    firstName,
    lastName,
    email: `demo.${firstName.toLowerCase()}.${index + 1}@visago.demo`,
    phone: `06000000${String(index + 1).padStart(2, '0')}`,
    birthDate: `19${70 + (index % 25)}-0${(index % 9) + 1}-1${index % 9}`,
    nationality: 'MA',
    city: index % 2 === 0 ? 'Rabat' : 'Casablanca',
  };
}

export function displayApplicantName(applicant: ApplicantInput): string {
  return `Démo · ${applicant.firstName} ${applicant.lastName.charAt(0)}.`;
}

function pickVerdict(status: ApplicationStatus, dossierIndex: number, docIndex: number): AiVerdict {
  if (status === 'SUBMITTED') return 'OK';
  if (status === 'ACTION_REQUIRED' && docIndex === dossierIndex % 4) return 'PROBLEM';
  if (status === 'COMPLETED' || status === 'READY_FOR_DEPOSIT') {
    return docIndex % 5 === 4 ? 'WARNING' : 'OK';
  }
  return VERDICT_CYCLE[(dossierIndex + docIndex) % VERDICT_CYCLE.length] ?? 'OK';
}

function buildDocuments(
  status: ApplicationStatus,
  dossierIndex: number,
  baseTime: number,
): Map<DocumentSlot, AdminDocument> {
  const slots: readonly DocumentSlot[] =
    status === 'SUBMITTED'
      ? ['photo', 'passport']
      : status === 'AI_REVIEWING'
        ? ['photo', 'passport', 'cinRecto', 'cinVerso']
        : dossierIndex % 3 === 0
          ? ['photo', 'passport', 'cinRecto', 'cinVerso', 'extras']
          : ['photo', 'passport', 'cinRecto', 'cinVerso'];
  const accepted = status === 'READY_FOR_DEPOSIT' || status === 'COMPLETED';
  const documents = new Map<DocumentSlot, AdminDocument>();
  slots.forEach((slot, docIndex) => {
    const uploadedAt = new Date(baseTime + (docIndex + 1) * HOUR_MS).toISOString();
    documents.set(
      slot,
      createMockDocument(slot, {
        id: `doc-${dossierIndex}-${docIndex}`,
        index: dossierIndex + docIndex,
        verdict: pickVerdict(status, dossierIndex, docIndex),
        status: accepted ? 'ACCEPTED' : 'AI_CHECKED',
        uploadedAt,
        fileName: `demo-${slot}-${String(dossierIndex + 1).padStart(2, '0')}.${
          slot === 'passport' || slot === 'extras' ? 'pdf' : 'png'
        }`,
      }),
    );
  });
  return documents;
}

function buildStatusHistory(
  status: ApplicationStatus,
  baseTime: number,
  advisorName: string,
  dossierIndex: number,
): AdminStatusHistoryEntry[] {
  const path = STATUS_PATH[status];
  const history: AdminStatusHistoryEntry[] = [];
  let previous: ApplicationStatus | null = null;
  path.forEach((toStatus, step) => {
    if (previous !== null && !canTransition(previous, toStatus)) {
      throw new Error(`Transition de démonstration invalide: ${previous} → ${toStatus}`);
    }
    const automatic = step < 3 && toStatus !== 'ACTION_REQUIRED';
    const createdAt = new Date(baseTime + step * 45 * 60_000).toISOString();
    history.push({
      id: makeId(`hist${dossierIndex}`, step),
      fromStatus: previous,
      toStatus,
      reason: toStatus === 'CLOSED' ? 'Dossier clôturé après vérification.' : null,
      message:
        toStatus === 'ACTION_REQUIRED'
          ? 'Merci de compléter les documents signalés dans votre espace de suivi.'
          : null,
      automatic,
      actorName: automatic ? 'Système' : advisorName,
      createdAt,
    });
    previous = toStatus;
  });
  return history;
}

function buildNotes(
  status: ApplicationStatus,
  baseTime: number,
  advisorName: string,
  dossierIndex: number,
): AdminNote[] {
  const notes: AdminNote[] = [
    {
      id: makeId(`note${dossierIndex}`, 0),
      body: 'Dossier de démonstration : toutes les données sont fictives.',
      visibility: 'INTERNAL',
      authorName: advisorName,
      createdAt: new Date(baseTime + 2 * HOUR_MS).toISOString(),
    },
  ];
  if (status === 'ACTION_REQUIRED') {
    notes.push({
      id: makeId(`note${dossierIndex}`, 1),
      body: 'Merci de renvoyer les documents signalés par le pré-contrôle.',
      visibility: 'CLIENT',
      authorName: advisorName,
      createdAt: new Date(baseTime + 3 * HOUR_MS).toISOString(),
    });
  }
  return notes;
}

function buildPayments(
  status: ApplicationStatus,
  baseTime: number,
  packId: PackId,
  advisorName: string,
  dossierIndex: number,
): AdminPayment[] {
  const pack = getPack(packId);
  const isSettled = status === 'COMPLETED';
  const isReady = status === 'READY_FOR_DEPOSIT';
  const amountMad = isSettled
    ? pack.priceMad
    : isReady
      ? Math.round(pack.priceMad / 2)
      : Math.min(100, pack.priceMad);
  return [
    {
      id: makeId(`pay${dossierIndex}`, 0),
      amountMad,
      method: 'BANK_TRANSFER',
      status: 'PAID',
      date: new Date(baseTime + 6 * HOUR_MS).toISOString(),
      reference: 'VIR-DEMO-0001',
      note: isSettled
        ? 'Paiement complet (démo).'
        : isReady
          ? 'Acompte de démonstration.'
          : 'Acompte initial de démonstration.',
      recordedBy: advisorName,
    },
  ];
}

function buildAuditLog(
  history: readonly AdminStatusHistoryEntry[],
  notes: readonly AdminNote[],
  payments: readonly AdminPayment[],
  dossierIndex: number,
): AdminAuditEntry[] {
  const statusEntries: AdminAuditEntry[] = history.map((entry, index) => ({
    id: makeId(`audit-s${dossierIndex}`, index),
    actorName: entry.actorName,
    actorRole: entry.automatic ? 'SYSTEM' : 'ADVISOR',
    action: 'STATUS_CHANGED',
    detail:
      entry.fromStatus === null
        ? `Dossier créé (${entry.toStatus})`
        : `${entry.fromStatus} → ${entry.toStatus}`,
    createdAt: entry.createdAt,
  }));
  const noteEntries: AdminAuditEntry[] = notes.map((note, index) => ({
    id: makeId(`audit-n${dossierIndex}`, index),
    actorName: note.authorName,
    actorRole: 'ADVISOR',
    action: note.visibility === 'CLIENT' ? 'CLIENT_MESSAGE' : 'NOTE_ADDED',
    detail: note.body,
    createdAt: note.createdAt,
  }));
  const paymentEntries: AdminAuditEntry[] = payments.map((payment, index) => ({
    id: makeId(`audit-p${dossierIndex}`, index),
    actorName: payment.recordedBy,
    actorRole: 'ADVISOR',
    action: 'PAYMENT_RECORDED',
    detail: `${payment.amountMad} DH (${payment.method})`,
    createdAt: payment.date,
  }));
  return [...statusEntries, ...noteEntries, ...paymentEntries].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  );
}

function buildSeedApplication(index: number, now: number): MockApplication {
  const status = STATUS_PLAN[index % STATUS_PLAN.length] ?? 'SUBMITTED';
  const packId = PACK_PLAN[index % PACK_PLAN.length] ?? 'standard';
  const applicant = buildApplicant(index);
  const advisorId = index % 5 === 0 ? null : index % 2 === 0 ? 'adv-1' : 'adv-2';
  const advisorName = getAdvisorById(advisorId)?.name ?? 'Système';
  const createdAtMs = now - Math.max(1, 25 - index) * DAY_MS;
  const createdAt = new Date(createdAtMs).toISOString();
  const statusHistory = buildStatusHistory(status, createdAtMs, advisorName, index);
  const notes = buildNotes(status, createdAtMs, advisorName, index);
  const payments = buildPayments(status, createdAtMs, packId, advisorName, index);
  const documents = buildDocuments(status, index, createdAtMs);
  const auditLog = buildAuditLog(statusHistory, notes, payments, index);
  const latest = statusHistory[statusHistory.length - 1];

  return {
    id: makeId('app', index),
    reference: seedReference(index),
    packId,
    applicant,
    createdAt,
    updatedAt: latest?.createdAt ?? createdAt,
    documents,
    status,
    consentAccepted: true,
    otpCode: null,
    trackingToken: null,
    advisorMessages: notes
      .filter((note) => note.visibility === 'CLIENT')
      .map((note) => ({ message: note.body, sentAt: note.createdAt })),
    advisorId,
    statusHistory,
    notes,
    payments,
    auditLog,
  };
}

/**
 * Sème une fois les dossiers de démonstration dans le store partagé.
 * Idempotent : ne réécrit jamais les dossiers déjà modifiés dans l'aperçu.
 */
export function ensureAdminSeed(): void {
  if (mockStore.seeded) return;
  const now = Date.now();
  STATUS_PLAN.forEach((_, index) => {
    const application = buildSeedApplication(index, now);
    mockStore.applications.set(application.id, application);
    mockStore.references.set(application.reference, application.id);
  });
  mockStore.seeded = true;
  persistMockStore();
}

export function toAdminApplicationListItem(application: MockApplication): AdminApplicationListItem {
  return {
    id: application.id,
    reference: application.reference,
    packId: application.packId,
    status: application.status,
    applicantName: displayApplicantName(application.applicant),
    advisorId: application.advisorId,
    advisorName: getAdvisorById(application.advisorId)?.name ?? null,
    aiVerdict: worstAiVerdict(
      Array.from(application.documents.values()).map((document) => document.aiReport.verdict),
    ),
    createdAt: application.createdAt,
    updatedAt: application.updatedAt,
  };
}

export function toAdminApplicationDetail(application: MockApplication): AdminApplicationDetail {
  return {
    id: application.id,
    reference: application.reference,
    packId: application.packId,
    status: application.status,
    applicant: application.applicant,
    applicantName: displayApplicantName(application.applicant),
    advisor: getAdvisorById(application.advisorId),
    createdAt: application.createdAt,
    updatedAt: application.updatedAt,
    documents: Array.from(application.documents.values()).sort((a, b) =>
      a.slot.localeCompare(b.slot),
    ),
    statusHistory: [...application.statusHistory].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt),
    ),
    notes: [...application.notes].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    payments: [...application.payments].sort((a, b) => a.date.localeCompare(b.date)),
    auditLog: [...application.auditLog].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  };
}
