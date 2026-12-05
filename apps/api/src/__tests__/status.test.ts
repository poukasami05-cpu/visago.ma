import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { isAppError } from '../errors/app-error';
import { createHarness, type TestHarness } from './support/harness';
import { createApplicationViaApi } from './support/api';

let harness: TestHarness;

beforeEach(async () => {
  harness = await createHarness();
});

afterEach(async () => {
  await harness.app.close();
});

async function expectAppError(promise: Promise<unknown>, code: string): Promise<void> {
  try {
    await promise;
    throw new Error('Une erreur applicative était attendue.');
  } catch (error) {
    expect(isAppError(error)).toBe(true);
    if (isAppError(error)) expect(error.code).toBe(code);
  }
}

describe('machine à états', () => {
  it('autorise SUBMITTED → AI_REVIEWING et refuse les transitions invalides', async () => {
    const application = await createApplicationViaApi(harness);

    await expectAppError(
      harness.services.status.transition(application.id, 'COMPLETED', {
        automatic: false,
        actorRole: 'ADMIN',
      }),
      'INVALID_STATUS_TRANSITION',
    );

    const updated = await harness.services.status.transition(application.id, 'AI_REVIEWING', {
      automatic: true,
      actorRole: null,
      reason: 'Documents complets',
    });
    expect(updated.status).toBe('AI_REVIEWING');
    expect(harness.fakes.statusEvents.items).toHaveLength(2);
    expect(harness.fakes.queue.notifications.length).toBeGreaterThan(0);
  });

  it('réserve CLOSED aux administrateurs avec un motif obligatoire', async () => {
    const application = await createApplicationViaApi(harness);
    await harness.services.status.transition(application.id, 'AI_REVIEWING', {
      automatic: true,
      actorRole: null,
    });

    await expectAppError(
      harness.services.status.transition(application.id, 'CLOSED', {
        automatic: false,
        actorRole: 'ADVISOR',
        reason: 'Doublon',
      }),
      'FORBIDDEN',
    );

    await expectAppError(
      harness.services.status.transition(application.id, 'CLOSED', {
        automatic: false,
        actorRole: 'ADMIN',
      }),
      'CLOSE_REASON_REQUIRED',
    );

    const closed = await harness.services.status.transition(application.id, 'CLOSED', {
      automatic: false,
      actorRole: 'ADMIN',
      reason: 'Demande du client',
    });
    expect(closed.status).toBe('CLOSED');
    expect(closed.closedAt).not.toBeNull();
  });
});
