import { createHash, createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';

/** HMAC-SHA256 encodé en hexadécimal. */
export function hmacSha256Hex(secret: string, data: string): string {
  return createHmac('sha256', secret).update(data, 'utf8').digest('hex');
}

export function sha256Hex(data: string): string {
  return createHash('sha256').update(data, 'utf8').digest('hex');
}

export function randomId(): string {
  return randomUUID();
}

/** Code numérique cryptographiquement sûr (ex. OTP à 6 chiffres). */
export function randomDigits(length: number): string {
  let code = '';
  for (let index = 0; index < length; index += 1) {
    code += String(randomInt(0, 10));
  }
  return code;
}

/** Comparaison à temps constant de deux chaînes (utf8). */
export function safeEqualString(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left, 'utf8');
  const rightBuffer = Buffer.from(right, 'utf8');
  if (leftBuffer.length !== rightBuffer.length) return false;
  return timingSafeEqual(leftBuffer, rightBuffer);
}

/** Comparaison à temps constant de deux signatures hexadécimales. */
export function safeEqualHex(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  const leftBuffer = Buffer.from(left, 'hex');
  const rightBuffer = Buffer.from(right, 'hex');
  if (leftBuffer.length === 0 || leftBuffer.length !== rightBuffer.length) return false;
  return timingSafeEqual(leftBuffer, rightBuffer);
}

export function base64UrlEncode(value: string): string {
  return Buffer.from(value, 'utf8').toString('base64url');
}

export function base64UrlDecode(value: string): string {
  return Buffer.from(value, 'base64url').toString('utf8');
}
