import { describe, expect, it } from 'vitest';
import {
  REFERENCE_ALPHABET,
  REFERENCE_PATTERN,
  generateReference,
  isReference,
  normalizeReference,
} from '../index';

describe('générateur de référence', () => {
  it('respecte le format VSG-YY-XXXX', () => {
    const reference = generateReference({ now: new Date(2026, 2, 14, 10, 0, 0) });
    expect(reference).toMatch(REFERENCE_PATTERN);
    expect(reference).toMatch(/^VSG-26-[A-Z2-9]{4}$/);
  });

  it('est déterministe avec une source aléatoire fixe', () => {
    expect(generateReference({ now: new Date(2026, 0, 1), random: () => 0 })).toBe('VSG-26-AAAA');
    expect(generateReference({ now: new Date(2026, 0, 1), random: () => 0.999999 })).toBe(
      'VSG-26-9999',
    );
  });

  it('n’utilise jamais les caractères ambigus 0, O, 1, I', () => {
    for (let index = 0; index < 500; index += 1) {
      const reference = generateReference();
      const code = reference.slice(-4);
      for (const char of code) {
        expect(REFERENCE_ALPHABET).toContain(char);
        expect(['0', 'O', '1', 'I']).not.toContain(char);
      }
    }
  });

  it('gère l’année sur deux chiffres', () => {
    expect(generateReference({ now: new Date(2031, 11, 31), random: () => 0 })).toContain(
      'VSG-31-',
    );
  });

  it('normalise et valide les références saisies', () => {
    expect(normalizeReference('  vsg-26-abcd ')).toBe('VSG-26-ABCD');
    expect(isReference('VSG-26-ABCD')).toBe(true);
    expect(isReference('VSG-26-AB0D')).toBe(false);
    expect(isReference('VSG-2026-ABCD')).toBe(false);
    expect(isReference(42)).toBe(false);
  });
});
