/**
 * Alphabet sans caractères ambigus : pas de 0/O ni de 1/I.
 */
export const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' as const;

export const REFERENCE_CODE_LENGTH = 4;

export const REFERENCE_PATTERN = /^VSG-\d{2}-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/;

export type RandomSource = () => number;

export interface GenerateReferenceOptions {
  readonly now?: Date;
  readonly random?: RandomSource;
}

function defaultRandom(): number {
  const cryptoObject = globalThis.crypto;
  if (cryptoObject && typeof cryptoObject.getRandomValues === 'function') {
    const buffer = new Uint32Array(1);
    cryptoObject.getRandomValues(buffer);
    const value = buffer[0] ?? 0;
    return value / 0x1_0000_0000;
  }
  return Math.random();
}

function pickIndex(random: RandomSource, length: number): number {
  const raw = random();
  const normalized = Number.isFinite(raw) ? Math.min(Math.max(raw, 0), 0.999999999) : 0;
  return Math.floor(normalized * length);
}

/**
 * Génère une référence de dossier au format `VSG-YY-XXXX`.
 * L'unicité en base est garantie par une contrainte + retry en cas de collision.
 */
export function generateReference(options: GenerateReferenceOptions = {}): string {
  const now = options.now ?? new Date();
  const random = options.random ?? defaultRandom;
  const year = String(now.getFullYear() % 100).padStart(2, '0');
  let code = '';
  for (let index = 0; index < REFERENCE_CODE_LENGTH; index += 1) {
    const alphabetIndex = pickIndex(random, REFERENCE_ALPHABET.length);
    code += REFERENCE_ALPHABET[alphabetIndex] ?? '';
  }
  return `VSG-${year}-${code}`;
}

export function normalizeReference(value: string): string {
  return value.trim().toUpperCase();
}

export function isReference(value: unknown): value is string {
  return typeof value === 'string' && REFERENCE_PATTERN.test(value);
}
