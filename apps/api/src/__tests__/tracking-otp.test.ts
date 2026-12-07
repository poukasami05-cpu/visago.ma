import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { generateReference } from '@visago/shared-types';
import { createHarness, type TestHarness } from './support/harness';
import { createApplicationViaApi } from './support/api';

let harness: TestHarness;

beforeEach(async () => {
  harness = await createHarness();
});

afterEach(async () => {
  await harness.app.close();
});

function extractCode(text: string): string {
  const match = text.match(/(\d{6})/);
  if (!match?.[1]) throw new Error(`Aucun code trouvé dans : ${text}`);
  return match[1];
}

function wrongCode(code: string): string {
  return code === '000000' ? '111111' : '000000';
}

async function requestOtp(reference: string, email: string) {
  return harness.app.inject({
    method: 'POST',
    url: '/v1/tracking/otp',
    payload: { reference, email },
  });
}

async function verifyOtp(reference: string, code: string) {
  return harness.app.inject({
    method: 'POST',
    url: '/v1/tracking/verify',
    payload: { reference, code },
  });
}

describe('OTP de suivi', () => {
  it('renvoie une réponse identique sans énumérer les dossiers', async () => {
    const application = await createApplicationViaApi(harness);

    const known = await requestOtp(application.reference, 'ahmed.alami@example.test');
    const unknown = await requestOtp('VSG-26-ABCD', 'ahmed.alami@example.test');
    const wrongEmail = await requestOtp(application.reference, 'autre@example.test');

    expect(known.statusCode).toBe(202);
    expect(known.body).toBe(unknown.body);
    expect(known.body).toBe(wrongEmail.body);
    expect(harness.fakes.email.sent).toHaveLength(1);
  });

  it('vérifie le bon code et refuse la réutilisation', async () => {
    const application = await createApplicationViaApi(harness);
    await requestOtp(application.reference, 'ahmed.alami@example.test');
    const code = extractCode(harness.fakes.email.sent[0]?.text ?? '');

    const bad = await verifyOtp(application.reference, wrongCode(code));
    expect(bad.statusCode).toBe(401);

    const good = await verifyOtp(application.reference, code);
    expect(good.statusCode).toBe(200);
    expect(good.json<{ token: string }>().token.length).toBeGreaterThan(10);

    const reused = await verifyOtp(application.reference, code);
    expect(reused.statusCode).toBe(401);
  });

  it('refuse un code expiré', async () => {
    const application = await createApplicationViaApi(harness);
    await requestOtp(application.reference, 'ahmed.alami@example.test');
    const code = extractCode(harness.fakes.email.sent[0]?.text ?? '');

    harness.clock.advance(601_000);
    const expired = await verifyOtp(application.reference, code);
    expect(expired.statusCode).toBe(401);
    expect(expired.json<{ code: string }>().code).toBe('INVALID_OTP');
  });

  it('limite les envois à trois par contact sur quinze minutes, tous dossiers confondus', async () => {
    const applications = await Promise.all(
      Array.from({ length: 4 }, () => createApplicationViaApi(harness)),
    );
    const responses = await Promise.all(
      applications.map((application) =>
        requestOtp(application.reference, 'ahmed.alami@example.test'),
      ),
    );

    expect(responses.map((response) => response.statusCode)).toEqual([202, 202, 202, 202]);
    expect(responses.map((response) => response.body)).toEqual([
      responses[0]?.body,
      responses[0]?.body,
      responses[0]?.body,
      responses[0]?.body,
    ]);
    expect(harness.fakes.email.sent).toHaveLength(3);
  });

  it('limite les envois à dix par contact sur vingt-quatre heures', async () => {
    for (let index = 0; index < 11; index += 1) {
      if (index > 0 && index % 3 === 0) {
        harness.clock.advance(15 * 60 * 1000 + 1);
      }

      const application = await harness.fakes.applications.create({
        reference: generateReference(),
        packId: 'premium',
        locale: 'fr',
        firstName: 'Ahmed',
        lastName: 'Alami',
        email: 'ahmed.alami@example.test',
        phone: '0612345678',
        birthDate: null,
        nationality: null,
        city: null,
        address: null,
        plannedReturnDate: null,
        status: 'SUBMITTED',
      });

      await expect(
        harness.services.otp.request(
          { reference: application.reference, email: application.email },
          {},
        ),
      ).resolves.toEqual({ sent: true });
    }

    expect(harness.fakes.email.sent).toHaveLength(10);
  });
});
