import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { hmacSha256Hex } from '../lib/crypto';
import { createHarness, type TestHarness } from './support/harness';
import { createApplicationViaApi } from './support/api';

let harness: TestHarness;

beforeEach(async () => {
  harness = await createHarness();
});

afterEach(async () => {
  await harness.app.close();
});

function buildPayload(applicationId: string, reference: string) {
  return {
    applicationId,
    reference,
    provider: 'ai-agent-test',
    model: null,
    overallVerdict: 'WARNING',
    summary: 'Une pièce est légèrement floue.',
    generatedAt: harness.clock().toISOString(),
    documents: [
      {
        documentId: 'inconnu-mais-toléré',
        slot: 'passport',
        verdict: 'WARNING',
        confidence: 0.82,
        reasons: ['Photo légèrement floue'],
        quality: { blurScore: 12.5, resolution: { width: 800, height: 600 }, glareScore: 0.1 },
        extracted: {
          fullNameMasked: 'Ahmed Alami',
          documentNumberMasked: 'AB1234567',
          expiryDate: '2030-01-01',
          mrzValid: true,
        },
      },
    ],
  };
}

function signedHeaders(rawBody: string, seconds: number) {
  const signature = hmacSha256Hex(harness.config.ai.webhookSecret, `${seconds}.${rawBody}`);
  return {
    'content-type': 'application/json',
    'x-visago-signature': signature,
    'x-visago-timestamp': String(seconds),
  };
}

async function sendWebhook(rawBody: string, headers: Record<string, string>) {
  return harness.app.inject({
    method: 'POST',
    url: '/v1/internal/ai-results',
    headers,
    payload: rawBody,
  });
}

describe('webhook IA', () => {
  it('accepte une signature valide, masque les données et passe en ADVISOR_REVIEW', async () => {
    const application = await createApplicationViaApi(harness);
    await harness.services.status.transition(application.id, 'AI_REVIEWING', {
      automatic: true,
      actorRole: null,
    });

    const rawBody = JSON.stringify(buildPayload(application.id, application.reference));
    const seconds = Math.floor(harness.clock().getTime() / 1000);
    const response = await sendWebhook(rawBody, signedHeaders(rawBody, seconds));

    expect(response.statusCode).toBe(200);
    expect(response.json<{ statusChanged: boolean }>().statusChanged).toBe(true);
    expect((await harness.fakes.applications.findById(application.id))?.status).toBe(
      'ADVISOR_REVIEW',
    );
    const report = harness.fakes.aiReports.items[0];
    expect(report?.documents[0]?.extracted.documentNumberMasked).toBe('*****4567');
    expect(report?.documents[0]?.extracted.fullNameMasked).toBe('A. A.');
    expect(harness.fakes.auditLogs.items.some((e) => e.action === 'AI_REPORT_RECEIVED')).toBe(
      true,
    );
  });

  it('refuse une signature invalide et un rejeu hors fenêtre', async () => {
    const application = await createApplicationViaApi(harness);
    const rawBody = JSON.stringify(buildPayload(application.id, application.reference));
    const seconds = Math.floor(harness.clock().getTime() / 1000);

    const forged = await sendWebhook(rawBody, {
      ...signedHeaders(rawBody, seconds),
      'x-visago-signature': '0'.repeat(64),
    });
    expect(forged.statusCode).toBe(401);

    const headers = signedHeaders(rawBody, seconds);
    const valid = await sendWebhook(rawBody, headers);
    expect(valid.statusCode).toBe(200);

    harness.clock.advance(301_000);
    const replay = await sendWebhook(rawBody, headers);
    expect(replay.statusCode).toBe(401);
    expect(replay.json<{ code: string }>().code).toBe('REPLAY_WINDOW_EXPIRED');
  });

  it('refuse un webhook sans en-tête de signature', async () => {
    const response = await sendWebhook('{}', { 'content-type': 'application/json' });
    expect(response.statusCode).toBe(401);
  });
});
