import type { TrackingTokenResponse } from '@visago/shared-types';
import { AppError } from '../errors/app-error';
import { base64UrlDecode, base64UrlEncode, hmacSha256Hex, safeEqualHex } from '../lib/crypto';

export interface TrackingTokenPayload {
  readonly reference: string;
  readonly applicationId: string;
  readonly iat: number;
  readonly exp: number;
}

function invalidToken(): AppError {
  return new AppError('TRACKING_TOKEN_INVALID', 401, 'Lien de suivi invalide.');
}

function isPayload(value: unknown): value is TrackingTokenPayload {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.reference === 'string' &&
    typeof candidate.applicationId === 'string' &&
    typeof candidate.iat === 'number' &&
    typeof candidate.exp === 'number'
  );
}

/** Jeton de suivi HMAC-SHA256 à durée de vie limitée (reference + applicationId). */
export class TrackingTokenService {
  constructor(
    private readonly secret: string,
    private readonly ttlSeconds: number,
    private readonly clock: () => Date,
  ) {}

  issue(reference: string, applicationId: string): TrackingTokenResponse {
    const now = Math.floor(this.clock().getTime() / 1000);
    const exp = now + this.ttlSeconds;
    const payload: TrackingTokenPayload = { reference, applicationId, iat: now, exp };
    const encoded = base64UrlEncode(JSON.stringify(payload));
    const signature = hmacSha256Hex(this.secret, encoded);
    return { token: `${encoded}.${signature}`, expiresAt: new Date(exp * 1000).toISOString() };
  }

  verify(token: string): TrackingTokenPayload {
    const parts = token.split('.');
    if (parts.length !== 2) throw invalidToken();
    const encoded = parts[0] ?? '';
    const signature = parts[1] ?? '';
    if (encoded.length === 0 || signature.length === 0) throw invalidToken();

    const expected = hmacSha256Hex(this.secret, encoded);
    if (!safeEqualHex(expected, signature)) throw invalidToken();

    let payload: unknown;
    try {
      payload = JSON.parse(base64UrlDecode(encoded));
    } catch {
      throw invalidToken();
    }
    if (!isPayload(payload)) throw invalidToken();

    const nowSeconds = Math.floor(this.clock().getTime() / 1000);
    if (payload.exp <= nowSeconds) {
      throw new AppError('TRACKING_TOKEN_EXPIRED', 401, 'Votre session de suivi a expiré.');
    }
    return payload;
  }
}
