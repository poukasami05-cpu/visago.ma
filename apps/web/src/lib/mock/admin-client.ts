import {
  APPLICATION_STATUSES,
  canTransition,
  type ApplicationStatus,
  type DocumentSlot,
} from '@visago/shared-types';
import {
  AdminApiError,
  isApplicationVisibleTo,
  type AdminApplicationDetail,
  type AdminApplicationListItem,
  type AdminApplicationListResult,
  type AdminAuditEntry,
  type AdminDocument,
  type AdminFilters,
  type AdminNoteInput,
  type AdminPaymentInput,
  type AdminSession,
  type AdminDocumentStatusInput,
} from '../admin-types';
import type { AdminApi } from '../api-client';
import {
  buildPlaceholderPreview,
  ensureAdminSeed,
  getAdvisorById,
  toAdminApplicationDetail,
  toAdminApplicationListItem,
} from './admin-data';
import { mockStore, persistMockStore, type MockApplication } from './store';

const MOCK_DELAY_MS = 220;

function delay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
}

function newId(prefix: string): string {
  const suffix =
    globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random()}`;
  return `${prefix}-${suffix}`;
}

function findApplication(id: string): MockApplication {
  const application = mockStore.applications.get(id);
  if (!application) throw new AdminApiError('NOT_FOUND', 'Dossier introuvable.');
  return application;
}

function assertVisible(application: MockApplication, actor: AdminSession): void {
  if (!isApplicationVisibleTo(actor, application)) {
    throw new AdminApiError('FORBIDDEN', 'Ce dossier ne vous est pas assigné.');
  }
}

function emptyCounters(): Record<ApplicationStatus, number> {
  return APPLICATION_STATUSES.reduce<Record<ApplicationStatus, number>>(
    (acc, status) => {
      acc[status] = 0;
      return acc;
    },
    {} as Record<ApplicationStatus, number>,
  );
}

function matchesSearch(application: MockApplication, search: string): boolean {
  const needle = search.trim().toLocaleLowerCase('fr-MA');
  if (!needle) return true;
  const fullName =
    `${application.applicant.firstName} ${application.applicant.lastName}`.toLocaleLowerCase(
      'fr-MA',
    );
  return (
    application.reference.toLocaleLowerCase('fr-MA').includes(needle) ||
    fullName.includes(needle) ||
    application.applicant.email.toLocaleLowerCase('fr-MA').includes(needle)
  );
}

function matchesBaseFilters(application: MockApplication, filter: AdminFilters): boolean {
  if (filter.packId && application.packId !== filter.packId) return false;
  if (filter.search && !matchesSearch(application, filter.search)) return false;
  if (filter.advisorId && application.advisorId !== filter.advisorId) return false;
  const day = application.createdAt.slice(0, 10);
  if (filter.from && day < filter.from) return false;
  if (filter.to && day > filter.to) return false;
  return true;
}

function applyVisibility(
  applications: readonly MockApplication[],
  filter: AdminFilters,
  actor: AdminSession,
): MockApplication[] {
  return applications.filter((application) => {
    if (!matchesBaseFilters(application, filter)) return false;
    if (actor.role === 'ADVISOR') return application.advisorId === actor.advisorId;
    if (filter.assignedToMe) return false;
    return true;
  });
}

function pushAudit(
  application: MockApplication,
  actor: AdminSession,
  action: string,
  detail: string,
): void {
  application.auditLog.push({
    id: newId('audit'),
    actorName: actor.name,
    actorRole: actor.role,
    action,
    detail,
    createdAt: new Date().toISOString(),
  });
}

function listItem(application: MockApplication): AdminApplicationListItem {
  return toAdminApplicationListItem(application);
}

function detail(application: MockApplication): AdminApplicationDetail {
  return toAdminApplicationDetail(application);
}

function findDocument(documentId: string): {
  application: MockApplication;
  slot: DocumentSlot;
  document: AdminDocument;
} {
  for (const application of mockStore.applications.values()) {
    for (const [slot, document] of application.documents) {
      if (document.id === documentId) return { application, slot, document };
    }
  }
  throw new AdminApiError('NOT_FOUND', 'Document introuvable.');
}

export function createMockAdminClient(): AdminApi {
  return {
    async listApplications(filter, actor): Promise<AdminApplicationListResult> {
      ensureAdminSeed();
      await delay();
      const visible = applyVisibility(Array.from(mockStore.applications.values()), filter, actor);
      const counters = emptyCounters();
      for (const application of visible) {
        counters[application.status] += 1;
      }
      const statusFilter = filter.status;
      const sorted = [...visible].sort((a, b) => {
        const order = a.createdAt.localeCompare(b.createdAt);
        return filter.sort === 'date_asc' ? order : -order;
      });
      const selected = statusFilter
        ? sorted.filter((application) => application.status === statusFilter)
        : sorted;
      const offset = filter.cursor
        ? Number.parseInt(filter.cursor.replace('offset:', ''), 10) || 0
        : 0;
      const limit = Math.min(100, Math.max(1, filter.limit ?? 10));
      const page = selected.slice(offset, offset + limit);
      const nextCursor =
        offset + limit < selected.length ? `offset:${String(offset + limit)}` : null;
      return { items: page.map(listItem), nextCursor, counters };
    },

    async getApplication(id, actor): Promise<AdminApplicationDetail> {
      ensureAdminSeed();
      await delay();
      const application = findApplication(id);
      assertVisible(application, actor);
      return detail(application);
    },

    async getDocumentViewUrl(documentId, actor) {
      ensureAdminSeed();
      await delay();
      const { application, document } = findDocument(documentId);
      assertVisible(application, actor);
      pushAudit(application, actor, 'DOCUMENT_VIEWED', document.label);
      persistMockStore();
      return {
        url: document.previewUrl ?? buildPlaceholderPreview(document.label),
        expiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
      };
    },

    async updateStatus(id, input, actor): Promise<AdminApplicationDetail> {
      ensureAdminSeed();
      await delay();
      const application = findApplication(id);
      assertVisible(application, actor);
      if (!canTransition(application.status, input.to)) {
        throw new AdminApiError(
          'INVALID_TRANSITION',
          `Transition non autorisée : ${application.status} → ${input.to}.`,
        );
      }
      if (input.to === 'CLOSED' && actor.role !== 'ADMIN') {
        throw new AdminApiError('FORBIDDEN', 'Seul un administrateur peut clôturer un dossier.');
      }
      const reason = input.reason?.trim() ?? '';
      const message = input.messageToClient?.trim() ?? '';
      if (input.to === 'CLOSED' && !reason) {
        throw new AdminApiError('VALIDATION', 'Un motif est obligatoire pour clôturer un dossier.');
      }
      if (input.to === 'ACTION_REQUIRED' && !message) {
        throw new AdminApiError(
          'VALIDATION',
          'Un message au client est obligatoire pour demander une action.',
        );
      }
      const now = new Date().toISOString();
      const fromStatus = application.status;
      application.statusHistory.push({
        id: newId('hist'),
        fromStatus,
        toStatus: input.to,
        reason: reason || null,
        message: message || null,
        automatic: false,
        actorName: actor.name,
        createdAt: now,
      });
      application.status = input.to;
      application.updatedAt = now;
      if (message) application.advisorMessages.push({ message, sentAt: now });
      pushAudit(application, actor, 'STATUS_CHANGED', `${fromStatus} → ${input.to}`);
      persistMockStore();
      return detail(application);
    },

    async assignAdvisor(id, advisorId, actor): Promise<AdminApplicationDetail> {
      ensureAdminSeed();
      await delay();
      if (actor.role !== 'ADMIN') {
        throw new AdminApiError('FORBIDDEN', 'Seul un administrateur peut réassigner un dossier.');
      }
      const application = findApplication(id);
      if (advisorId !== null && !getAdvisorById(advisorId)) {
        throw new AdminApiError('VALIDATION', 'Conseiller inconnu.');
      }
      application.advisorId = advisorId;
      application.updatedAt = new Date().toISOString();
      const advisorName = getAdvisorById(advisorId)?.name ?? 'Non assigné';
      pushAudit(application, actor, 'ADVISOR_ASSIGNED', advisorName);
      persistMockStore();
      return detail(application);
    },

    async addNote(id, input: AdminNoteInput, actor): Promise<AdminApplicationDetail> {
      ensureAdminSeed();
      await delay();
      const body = input.body.trim();
      if (!body) throw new AdminApiError('VALIDATION', 'La note ne peut pas être vide.');
      const application = findApplication(id);
      assertVisible(application, actor);
      const now = new Date().toISOString();
      application.notes.push({
        id: newId('note'),
        body,
        visibility: input.visibility,
        authorName: actor.name,
        createdAt: now,
      });
      if (input.visibility === 'CLIENT') {
        application.advisorMessages.push({ message: body, sentAt: now });
        pushAudit(application, actor, 'CLIENT_MESSAGE', body);
      } else {
        pushAudit(application, actor, 'NOTE_ADDED', body);
      }
      application.updatedAt = now;
      persistMockStore();
      return detail(application);
    },

    async recordPayment(id, input: AdminPaymentInput, actor): Promise<AdminApplicationDetail> {
      ensureAdminSeed();
      await delay();
      if (!Number.isFinite(input.amountMad) || input.amountMad <= 0) {
        throw new AdminApiError('VALIDATION', 'Saisissez un montant valide.');
      }
      const application = findApplication(id);
      assertVisible(application, actor);
      const now = new Date().toISOString();
      application.payments.push({
        id: newId('pay'),
        amountMad: Math.round(input.amountMad),
        method: input.method,
        status: input.status ?? 'PAID',
        date: input.date ?? now,
        reference: input.reference?.trim() || null,
        note: input.note?.trim() || null,
        recordedBy: actor.name,
      });
      application.updatedAt = now;
      pushAudit(application, actor, 'PAYMENT_RECORDED', `${Math.round(input.amountMad)} DH`);
      persistMockStore();
      return detail(application);
    },

    async setDocumentStatus(
      documentId,
      input: AdminDocumentStatusInput,
      actor,
    ): Promise<AdminApplicationDetail> {
      ensureAdminSeed();
      await delay();
      const { application, slot, document } = findDocument(documentId);
      assertVisible(application, actor);
      const reason = input.reason?.trim() ?? '';
      if (input.status === 'REJECTED' && !reason) {
        throw new AdminApiError('VALIDATION', 'Le motif est obligatoire pour rejeter un document.');
      }
      application.documents.set(slot, {
        ...document,
        status: input.status,
        rejectionReason: input.status === 'REJECTED' ? reason : null,
      });
      application.updatedAt = new Date().toISOString();
      pushAudit(
        application,
        actor,
        input.status === 'ACCEPTED' ? 'DOCUMENT_ACCEPTED' : 'DOCUMENT_REJECTED',
        document.label,
      );
      persistMockStore();
      return detail(application);
    },

    async getAuditLog(id, actor): Promise<readonly AdminAuditEntry[]> {
      ensureAdminSeed();
      await delay();
      const application = findApplication(id);
      assertVisible(application, actor);
      return [...application.auditLog].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
  };
}
