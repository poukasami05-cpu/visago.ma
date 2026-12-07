import { describe, expect, it } from 'vitest';
import { maskFullName, maskSensitiveNumber } from '../lib/mask';

describe('masquage des données sensibles', () => {
  it('ne conserve que les 4 derniers caractères', () => {
    expect(maskSensitiveNumber('AB1234567')).toBe('*****4567');
    expect(maskSensitiveNumber('X123456')).toBe('***3456');
    expect(maskSensitiveNumber('1234')).toBe('1234');
    expect(maskSensitiveNumber(null)).toBeNull();
    expect(maskSensitiveNumber('')).toBeNull();
  });

  it('réduit un nom complet à ses initiales', () => {
    expect(maskFullName('Ahmed Alami')).toBe('A. A.');
    expect(maskFullName(null)).toBeNull();
  });
});
