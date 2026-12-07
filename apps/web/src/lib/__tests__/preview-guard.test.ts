import { describe, expect, it } from 'vitest';
import {
  assertPreviewModeAllowed,
  isPreviewModeInProduction,
  PREVIEW_GUARD_MESSAGE,
} from '../preview-guard';

describe('preview mode guard', () => {
  it('allows mock mode outside production', () => {
    expect(() =>
      assertPreviewModeAllowed({ nodeEnv: 'development', apiMode: 'mock' }),
    ).not.toThrow();
    expect(() => assertPreviewModeAllowed({ nodeEnv: 'test' })).not.toThrow();
  });

  it('blocks mock mode in production without an explicit opt-in', () => {
    expect(() => assertPreviewModeAllowed({ nodeEnv: 'production', apiMode: 'mock' })).toThrow(
      PREVIEW_GUARD_MESSAGE,
    );
    expect(() => assertPreviewModeAllowed({ nodeEnv: 'production' })).toThrow(
      'NEXT_PUBLIC_API_MODE=http',
    );
  });

  it('allows the demo version in production only with NEXT_PUBLIC_ALLOW_PREVIEW=true', () => {
    expect(() =>
      assertPreviewModeAllowed({
        nodeEnv: 'production',
        apiMode: 'mock',
        allowPreview: 'true',
      }),
    ).not.toThrow();
    expect(() =>
      assertPreviewModeAllowed({
        nodeEnv: 'production',
        apiMode: 'mock',
        allowPreview: 'TRUE',
      }),
    ).toThrow(PREVIEW_GUARD_MESSAGE);
  });

  it('never blocks the real API mode', () => {
    expect(() =>
      assertPreviewModeAllowed({ nodeEnv: 'production', apiMode: 'http' }),
    ).not.toThrow();
  });

  it('detects only the explicitly allowed production preview', () => {
    expect(
      isPreviewModeInProduction({
        nodeEnv: 'production',
        apiMode: 'mock',
        allowPreview: 'true',
      }),
    ).toBe(true);
    expect(
      isPreviewModeInProduction({
        nodeEnv: 'development',
        apiMode: 'mock',
        allowPreview: 'true',
      }),
    ).toBe(false);
    expect(
      isPreviewModeInProduction({ nodeEnv: 'production', apiMode: 'http', allowPreview: 'true' }),
    ).toBe(false);
  });
});
