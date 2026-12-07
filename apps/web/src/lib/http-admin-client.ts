import {
  AdminApiError,
  type AdminApplicationDetail,
  type AdminApplicationListResult,
  type AdminAuditEntry,
  type AdminDocumentStatusInput,
  type AdminErrorCode,
  type AdminFilters,
  type AdminNoteInput,
  type AdminPaymentInput,
  type AdminSession,
} from './admin-types';
import type { AdminApi } from './api-client';

interface ErrorBody {
  readonly code?: string;
  readonly message?: string;
}

function isErrorBody(value: unknown): value is ErrorBody {
  return typeof value === 'object' && value !== null;
}

function mapErrorCode(code: string | undefined): AdminErrorCode {
  switch (code) {
    case 'FORBIDDEN':
    case 'NOT_FOUND':
    case 'INVALID_TRANSITION':
    case 'VALIDATION':
      return code;
    default:
      return 'UNKNOWN';
  }
}

function buildQuery(filter: AdminFilters): string {
  const params = new URLSearchParams();
  const entries: readonly [string, string | number | boolean | undefined][] = [
    ['status', filter.status],
    ['pack', filter.packId],
    ['advisor', filter.advisorId],
    ['search', filter.search],
    ['dateFrom', filter.from],
    ['dateTo', filter.to],
    ['assignedToMe', filter.assignedToMe ? 'true' : undefined],
    ['sort', filter.sort],
    ['cursor', filter.cursor],
    ['limit', filter.limit],
  ];
  for (const [key, value] of entries) {
    if (value !== undefined && value !== '') params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

export function createHttpAdminClient(baseUrl: string): AdminApi {
  const root = baseUrl.replace(/\/+$/, '');

  const request = async <T>(
    actor: AdminSession,
    path: string,
    init: RequestInit = {},
  ): Promise<T> => {
    const response = await fetch(`${root}${path}`, {
      ...init,
      headers: {
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        ...(actor.accessToken ? { authorization: `Bearer ${actor.accessToken}` } : {}),
        ...init.headers,
      },
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const errorBody = isErrorBody(body) ? body : {};
      throw new AdminApiError(
        mapErrorCode(errorBody.code),
        errorBody.message ?? 'Une erreur est survenue. Réessayez.',
      );
    }
    return body as T;
  };

  return {
    listApplications: (filter, actor) =>
      request<AdminApplicationListResult>(
        actor,
        `/v1/admin/applications${buildQuery(filter)}`,
      ),

    getApplication: (id, actor) =>
      request<AdminApplicationDetail>(
        actor,
        `/v1/admin/applications/${encodeURIComponent(id)}`,
      ),

    getDocumentViewUrl: (documentId, actor) =>
      request<{ url: string; expiresAt: string }>(
        actor,
        `/v1/admin/documents/${encodeURIComponent(documentId)}/view-url`,
      ),

    updateStatus: (id, input, actor) =>
      request<AdminApplicationDetail>(
        actor,
        `/v1/admin/applications/${encodeURIComponent(id)}/status`,
        { method: 'PATCH', body: JSON.stringify(input) },
      ),

    assignAdvisor: (id, advisorId, actor) =>
      request<AdminApplicationDetail>(
        actor,
        `/v1/admin/applications/${encodeURIComponent(id)}/advisor`,
        { method: 'PATCH', body: JSON.stringify({ advisorId }) },
      ),

    addNote: (id, input: AdminNoteInput, actor) =>
      request<AdminApplicationDetail>(
        actor,
        `/v1/admin/applications/${encodeURIComponent(id)}/notes`,
        { method: 'POST', body: JSON.stringify(input) },
      ),

    recordPayment: (id, input: AdminPaymentInput, actor) =>
      request<AdminApplicationDetail>(
        actor,
        `/v1/admin/applications/${encodeURIComponent(id)}/payments`,
        { method: 'POST', body: JSON.stringify(input) },
      ),

    setDocumentStatus: (documentId, input: AdminDocumentStatusInput, actor) =>
      request<AdminApplicationDetail>(
        actor,
        `/v1/admin/documents/${encodeURIComponent(documentId)}/status`,
        { method: 'PATCH', body: JSON.stringify(input) },
      ),

    getAuditLog: (id, actor) =>
      request<readonly AdminAuditEntry[]>(
        actor,
        `/v1/admin/applications/${encodeURIComponent(id)}/audit`,
      ),
  };
}
