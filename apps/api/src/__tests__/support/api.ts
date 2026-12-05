import type { DocumentSlot } from '@visago/shared-types';
import { BASE_APPLICANT, VALID_PNG, type TestHarness } from './harness';

export interface CreatedApplication {
  readonly id: string;
  readonly reference: string;
  readonly packId: string;
  readonly status: string;
}

export interface UploadTarget {
  readonly docId: string;
  readonly slot: DocumentSlot;
  readonly storagePath: string;
  readonly uploadUrl: string;
  readonly token: string;
  readonly expiresAt: string;
}

interface InjectPostOptions {
  readonly method: 'POST';
  readonly url: string;
  readonly payload?: Record<string, unknown>;
}

async function expectOk(harness: TestHarness, status: number, options: InjectPostOptions) {
  const response = await harness.app.inject(options);
  if (response.statusCode !== status) {
    throw new Error(`HTTP ${response.statusCode} (attendu ${status}) : ${response.body}`);
  }
  return response;
}

export async function createApplicationViaApi(
  harness: TestHarness,
  packId = 'premium',
): Promise<CreatedApplication> {
  const response = await expectOk(harness, 201, {
    method: 'POST',
    url: '/v1/applications',
    payload: { packId, applicant: BASE_APPLICANT, locale: 'fr' },
  });
  return response.json<CreatedApplication>();
}

export async function consentViaApi(harness: TestHarness, applicationId: string) {
  return expectOk(harness, 201, {
    method: 'POST',
    url: `/v1/applications/${applicationId}/consent`,
    payload: { accepted: true, consentVersion: 'law-09-08-v1' },
  });
}

export async function uploadViaApi(
  harness: TestHarness,
  applicationId: string,
  slot: DocumentSlot,
  file: { fileName?: string; mimeType?: string; sizeBytes?: number } = {},
): Promise<UploadTarget> {
  const response = await expectOk(harness, 201, {
    method: 'POST',
    url: `/v1/applications/${applicationId}/upload-urls`,
    payload: {
      slot,
      files: [
        {
          fileName: file.fileName ?? 'document.png',
          mimeType: file.mimeType ?? 'image/png',
          sizeBytes: file.sizeBytes ?? VALID_PNG.byteLength,
        },
      ],
    },
  });
  const body = response.json<{ uploads: UploadTarget[] }>();
  const target = body.uploads[0];
  if (!target) throw new Error('Aucune URL d’upload retournée.');
  return target;
}

export async function completeViaApi(harness: TestHarness, applicationId: string, docId: string) {
  return harness.app.inject({
    method: 'POST',
    url: `/v1/applications/${applicationId}/documents/${docId}/complete`,
  });
}
