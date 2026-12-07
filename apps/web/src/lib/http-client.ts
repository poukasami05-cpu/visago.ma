import type {
  ApplicationApiClient,
  CreatedApplication,
  TrackingOtpResult,
  TrackingRecord,
  TrackingSession,
} from './api-client';

interface UploadTarget {
  readonly uploadUrl: string;
  readonly docId: string;
}

function isUploadTarget(value: unknown): value is UploadTarget {
  if (typeof value !== 'object' || value === null) return false;
  const target = value as Record<string, unknown>;
  return typeof target.uploadUrl === 'string' && typeof target.docId === 'string';
}

export function createHttpClient(baseUrl: string): ApplicationApiClient {
  const request = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const response = await fetch(`${baseUrl.replace(/\/+$/, '')}${path}`, {
      ...init,
      headers: {
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        ...init.headers,
      },
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const message =
        typeof body === 'object' && body !== null && 'message' in body
          ? String(body.message)
          : 'Une erreur est survenue. Réessayez.';
      throw new Error(message);
    }
    return body as T;
  };

  return {
    createApplication: (input) =>
      request<CreatedApplication>('/v1/applications', {
        method: 'POST',
        body: JSON.stringify(input),
      }),

    recordConsent: async (applicationId, input) => {
      await request(`/v1/applications/${encodeURIComponent(applicationId)}/consent`, {
        method: 'POST',
        body: JSON.stringify(input),
      });
    },

    uploadDocument: async (applicationId, slot, file) => {
      const response = await request<{ uploads?: unknown[] }>(
        `/v1/applications/${encodeURIComponent(applicationId)}/upload-urls`,
        {
          method: 'POST',
          body: JSON.stringify({
            slot,
            files: [{ fileName: file.name, mimeType: file.type, sizeBytes: file.size }],
          }),
        },
      );
      const target = response.uploads?.[0];
      if (!isUploadTarget(target)) throw new Error('URL de dépôt indisponible.');
      const upload = await fetch(target.uploadUrl, {
        method: 'PUT',
        headers: { 'content-type': file.type },
        body: file,
      });
      if (!upload.ok) throw new Error('Le dépôt du document a échoué.');
      await request(
        `/v1/applications/${encodeURIComponent(applicationId)}/documents/${encodeURIComponent(target.docId)}/complete`,
        { method: 'POST' },
      );
    },

    requestTrackingOtp: (input) =>
      request<TrackingOtpResult>('/v1/tracking/otp', {
        method: 'POST',
        body: JSON.stringify(input),
      }),

    verifyTrackingOtp: (input) =>
      request<TrackingSession>('/v1/tracking/verify', {
        method: 'POST',
        body: JSON.stringify(input),
      }),

    getTracking: (reference, token) =>
      request<TrackingRecord>(`/v1/tracking/${encodeURIComponent(reference)}`, {
        headers: { 'x-tracking-token': token },
      }),
  };
}
