import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BASE_APPLICANT, createHarness, type TestHarness } from './support/harness';
import {
  consentViaApi,
  createApplicationViaApi,
  type CreatedApplication,
} from './support/api';

let harness: TestHarness;

beforeEach(async () => {
  harness = await createHarness();
});

afterEach(async () => {
  await harness.app.close();
});

describe('POST /v1/applications', () => {
  it('crée un dossier avec une référence unique et un événement initial', async () => {
    const response = await harness.app.inject({
      method: 'POST',
      url: '/v1/applications',
      payload: { packId: 'premium', applicant: BASE_APPLICANT, locale: 'fr' },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json<CreatedApplication>();
    expect(body.reference).toMatch(/^VSG-\d{2}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/);
    expect(body.status).toBe('SUBMITTED');
    expect(harness.fakes.statusEvents.items).toHaveLength(1);
    expect(harness.fakes.auditLogs.items.some((e) => e.action === 'APPLICATION_CREATED')).toBe(
      true,
    );
  });

  it('rejette un pack inconnu avec un détail de validation', async () => {
    const response = await harness.app.inject({
      method: 'POST',
      url: '/v1/applications',
      payload: { packId: 'platinum', applicant: BASE_APPLICANT },
    });

    expect(response.statusCode).toBe(400);
    const body = response.json<{ code: string; details: unknown[] }>();
    expect(body.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(body.details)).toBe(true);
  });
});

describe('consentement loi 09-08', () => {
  it('interdit tout upload tant que le consentement n’est pas enregistré', async () => {
    const application = await createApplicationViaApi(harness);
    const blocked = await harness.app.inject({
      method: 'POST',
      url: `/v1/applications/${application.id}/upload-urls`,
      payload: {
        slot: 'photo',
        files: [{ fileName: 'photo.png', mimeType: 'image/png', sizeBytes: 12 }],
      },
    });
    expect(blocked.statusCode).toBe(403);
    expect(blocked.json<{ code: string }>().code).toBe('CONSENT_REQUIRED');

    const refused = await harness.app.inject({
      method: 'POST',
      url: `/v1/applications/${application.id}/consent`,
      payload: { accepted: false, consentVersion: 'law-09-08-v1' },
    });
    expect(refused.statusCode).toBe(400);

    const consent = await consentViaApi(harness, application.id);
    expect(consent.statusCode).toBe(201);
    const stored = harness.fakes.consents.items[0];
    expect(stored?.textHash).toHaveLength(64);
    expect(stored?.textVersion).toBe('law-09-08-v1');
    expect(stored?.ipHash).not.toContain('127.0.0.1');
  });
});
