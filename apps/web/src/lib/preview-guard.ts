export interface PreviewModeEnv {
  readonly nodeEnv?: string;
  readonly apiMode?: string;
  readonly allowPreview?: string;
}

export const PREVIEW_GUARD_MESSAGE =
  'Preview (mock) mode is not allowed in production. Set NEXT_PUBLIC_API_MODE=http to use the real API, ' +
  'or explicitly set NEXT_PUBLIC_ALLOW_PREVIEW=true to run the demo version.';

export function isHttpApiMode(apiMode: string | undefined): boolean {
  return apiMode?.trim().toLowerCase() === 'http';
}

export function isPreviewMode(apiMode: string | undefined): boolean {
  return !isHttpApiMode(apiMode);
}

export function isPreviewAllowed(env: PreviewModeEnv): boolean {
  return env.nodeEnv !== 'production' || env.allowPreview === 'true';
}

/** Vrai uniquement pour la version de démonstration explicitement autorisée en production. */
export function isPreviewModeInProduction(env: PreviewModeEnv): boolean {
  return env.nodeEnv === 'production' && isPreviewMode(env.apiMode) && env.allowPreview === 'true';
}

/**
 * Bloque le mode aperçu (mock) en production, sauf si `NEXT_PUBLIC_ALLOW_PREVIEW=true`.
 * Appelé au chargement de `next.config.ts`, donc en `next build` et `next start`.
 */
export function assertPreviewModeAllowed(
  env: PreviewModeEnv = {
    nodeEnv: process.env.NODE_ENV,
    apiMode: process.env.NEXT_PUBLIC_API_MODE,
    allowPreview: process.env.NEXT_PUBLIC_ALLOW_PREVIEW,
  },
): void {
  if (!isPreviewMode(env.apiMode)) return;
  if (isPreviewAllowed(env)) return;
  throw new Error(PREVIEW_GUARD_MESSAGE);
}
