import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  INVALID_PNG_DECLARED,
  VALID_PNG,
  createHarness,
  type TestHarness,
} from './support/harness';
import {
  completeViaApi,
  consentViaApi,
  createApplicationViaApi,
  uploadViaApi,
} from './support/api';

let harness: TestHarness;

beforeEach(async () => {
  harness = await createHarness();
});

afterEach(async () => {
  await harness.app.close();
});

async function readyApplication() {
  const application = await createApplicationViaApi(harness);
  await consentViaApi(harness, application.id);
  return application;
}

describe('règles de créneaux (upload-urls)', () => {
  it('refuse trop de fichiers pour un créneau unique et pour les extras', async () => {
    const application = await readyApplication();

    const twoPhotos = await harness.app.inject({
      method: 'POST',
      url: `/v1/applications/${application.id}/upload-urls`,
      payload: {
        slot: 'photo',
        files: [
          { fileName: 'a.png', mimeType: 'image/png', sizeBytes: 12 },
          { fileName: 'b.png', mimeType: 'image/png', sizeBytes: 12 },
        ],
      },
    });
    expect(twoPhotos.statusCode).toBe(400);

    const sixExtras = await harness.app.inject({
      method: 'POST',
      url: `/v1/applications/${application.id}/upload-urls`,
      payload: {
        slot: 'extras',
        files: Array.from({ length: 6 }, (_value, index) => ({
          fileName: `extra-${index}.png`,
          mimeType: 'image/png',
          sizeBytes: 12,
        })),
      },
    });
    expect(sixExtras.statusCode).toBe(400);
  });

  it('refuse un MIME non accepté et bloque un second dépôt sur un slot unique', async () => {
    const application = await readyApplication();

    const invalid = await harness.app.inject({
      method: 'POST',
      url: `/v1/applications/${application.id}/upload-urls`,
      payload: {
        slot: 'photo',
        files: [{ fileName: 'photo.gif', mimeType: 'image/gif', sizeBytes: 12 }],
      },
    });
    expect(invalid.statusCode).toBe(400);

    await uploadViaApi(harness, application.id, 'passport', {
      fileName: 'passport.png',
      mimeType: 'image/png',
    });
    const duplicate = await harness.app.inject({
      method: 'POST',
      url: `/v1/applications/${application.id}/upload-urls`,
      payload: {
        slot: 'passport',
        files: [{ fileName: 'passport-2.png', mimeType: 'image/png', sizeBytes: 12 }],
      },
    });
    expect(duplicate.statusCode).toBe(409);
    expect(duplicate.json<{ code: string }>().code).toBe('SLOT_LIMIT_REACHED');
  });

  it('accepte jusqu’à 5 justificatifs complémentaires', async () => {
    const application = await readyApplication();
    const response = await harness.app.inject({
      method: 'POST',
      url: `/v1/applications/${application.id}/upload-urls`,
      payload: {
        slot: 'extras',
        files: Array.from({ length: 5 }, (_value, index) => ({
          fileName: `extra-${index}.png`,
          mimeType: 'image/png',
          sizeBytes: 12,
        })),
      },
    });
    expect(response.statusCode).toBe(201);
    expect(response.json<{ uploads: unknown[] }>().uploads).toHaveLength(5);
  });
});

describe('confirmation d’upload (magic bytes)', () => {
  it('rejette un fichier dont les octets ne correspondent pas au MIME déclaré', async () => {
    const application = await readyApplication();
    const target = await uploadViaApi(harness, application.id, 'photo');
    harness.fakes.storage.put(target.storagePath, INVALID_PNG_DECLARED);

    const response = await completeViaApi(harness, application.id, target.docId);
    expect(response.statusCode).toBe(422);
    expect(response.json<{ code: string }>().code).toBe('INVALID_FILE_TYPE');
    expect((await harness.fakes.documents.findById(target.docId))?.status).toBe('REJECTED');
  });

  it('valide les 4 documents requis puis passe en AI_REVIEWING et enfile le job', async () => {
    const application = await readyApplication();
    const slots = ['photo', 'passport', 'cinRecto', 'cinVerso'] as const;
    let lastStatus = '';

    for (const slot of slots) {
      const target = await uploadViaApi(harness, application.id, slot);
      harness.fakes.storage.put(target.storagePath, VALID_PNG);
      const response = await completeViaApi(harness, application.id, target.docId);
      expect(response.statusCode).toBe(200);
      lastStatus = response.json<{ applicationStatus: string }>().applicationStatus;
    }

    expect(lastStatus).toBe('AI_REVIEWING');
    expect(harness.fakes.queue.aiJobs).toHaveLength(1);
    expect((await harness.fakes.applications.findById(application.id))?.status).toBe(
      'AI_REVIEWING',
    );
  });

  it('refuse un PDF déclaré qui est en réalité une image PNG', async () => {
    const application = await readyApplication();
    const target = await uploadViaApi(harness, application.id, 'passport', {
      fileName: 'passeport.pdf',
      mimeType: 'application/pdf',
    });
    harness.fakes.storage.put(target.storagePath, VALID_PNG);

    const response = await completeViaApi(harness, application.id, target.docId);
    expect(response.statusCode).toBe(422);
    expect(response.json<{ code: string }>().code).toBe('INVALID_FILE_TYPE');
  });
});
