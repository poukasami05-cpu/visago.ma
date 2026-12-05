import { describe, expect, it } from 'vitest';
import { formatFileSize, formatPrice } from '../index';

describe('formatPrice', () => {
  it('formate les tarifs en dirhams', () => {
    expect(formatPrice(300)).toBe('300 DH');
    expect(formatPrice(500)).toBe('500 DH');
    expect(formatPrice(3000)).toBe('3 000 DH');
  });

  it('gère les grands montants et les décimales', () => {
    expect(formatPrice(1234567)).toBe('1 234 567 DH');
    expect(formatPrice(12.4)).toBe('12 DH');
    expect(formatPrice(12.6)).toBe('13 DH');
  });

  it('accepte un suffixe personnalisé et les négatifs', () => {
    expect(formatPrice(300, { suffix: 'MAD' })).toBe('300 MAD');
    expect(formatPrice(-1500)).toBe('-1 500 DH');
  });

  it('rejette les montants non finis', () => {
    expect(() => formatPrice(Number.NaN)).toThrow(TypeError);
    expect(() => formatPrice(Number.POSITIVE_INFINITY)).toThrow(TypeError);
  });
});

describe('formatFileSize', () => {
  it('formate les petites tailles en octets', () => {
    expect(formatFileSize(0)).toBe('0 o');
    expect(formatFileSize(512)).toBe('512 o');
  });

  it('formate en Ko, Mo et Go', () => {
    expect(formatFileSize(1024)).toBe('1 Ko');
    expect(formatFileSize(1536)).toBe('1,5 Ko');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5 Mo');
    expect(formatFileSize(1024 * 1024 * 1024)).toBe('1 Go');
  });

  it('rejette les tailles invalides', () => {
    expect(() => formatFileSize(-1)).toThrow(TypeError);
    expect(() => formatFileSize(Number.NaN)).toThrow(TypeError);
  });
});
