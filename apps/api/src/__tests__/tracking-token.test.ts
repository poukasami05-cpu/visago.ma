import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { isAppError } from '../errors/app-error';
import { createHarness, type TestHarness } from './support/harness';

let harness: TestHarness;

beforeEach(async () => {
  harness = await createHarness();
});

afterEach(async () => {
  await harness.app.close();
});

function expectCode(run: () => void, code: string): void {
  try {
    run();
    throw new Error('Une erreur applicative était attendue.');
  } catch (error) {
    expect(isAppError(error)).toBe(true);
    if (isAppError(error)) expect(error.code).toBe(code);
  }
}

describe('jeton de suivi HMAC', () => {
  it('émet puis vérifie un jeton valide', () => {
    const issued = harness.services.trackingTokens.issue('VSG-26-ABCD', 'application-1');
    const payload = harness.services.trackingTokens.verify(issued.token);
    expect(payload.reference).toBe('VSG-26-ABCD');
    expect(payload.applicationId).toBe('application-1');
  });

  it('rejette un jeton falsifié', () => {
    const issued = harness.services.trackingTokens.issue('VSG-26-ABCD', 'application-1');
    const tampered = `${issued.token.slice(0, -1)}${issued.token.endsWith('a') ? 'b' : 'a'}`;
    expectCode(() => harness.services.trackingTokens.verify(tampered), 'TRACKING_TOKEN_INVALID');
  });

  it('rejette un jeton expiré', () => {
    const issued = harness.services.trackingTokens.issue('VSG-26-ABCD', 'application-1');
    harness.clock.advance((harness.config.tracking.tokenTtlSeconds + 1) * 1000);
    expectCode(
      () => harness.services.trackingTokens.verify(issued.token),
      'TRACKING_TOKEN_EXPIRED',
    );
  });
});
