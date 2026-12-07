import { afterEach, beforeEach, describe, expect, it } from 'vitest';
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
});
