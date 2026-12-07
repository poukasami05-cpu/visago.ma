import { generateReference } from '@visago/shared-types';
import {
  createApplicationSchema,
  otpRequestSchema,
  otpSchema,
  referenceSchema,
  type CreateApplicationInput,
  type OtpRequestInput,
} from '@visago/validation';
import type { LoginIdentifier } from '../auth/identifier';

export interface CreatedApplication {
  readonly id: string;
  readonly reference: string;
}

export interface ApiHealth {
  readonly status: 'ok';
  readonly uptimeSeconds: number;
}

export interface OtpChallenge {
  readonly challengeId: string;
  readonly reference?: string;
  readonly devCode?: string;
}

export interface AuthSession {
  readonly token: string;
  readonly reference?: string;
}

export interface MobileApiClient {
  createApplication(input: CreateApplicationInput): Promise<CreatedApplication>;
  getHealth(): Promise<ApiHealth>;
  requestOtp(identifier: LoginIdentifier, reference?: string): Promise<OtpChallenge>;
  verifyOtp(challenge: OtpChallenge, code: string): Promise<AuthSession>;
}

export interface ApiClientConfig {
  readonly mode?: string;
  readonly apiUrl?: string;
  readonly isProduction?: boolean;
  readonly allowPreview?: boolean;
  readonly otpDelayMs?: number;
  readonly otpLifetimeMs?: number;
  readonly otpMaxAttempts?: number;
}

interface StoredApplication extends CreatedApplication {
  readonly input: CreateApplicationInput;
}

interface MockOtpChallenge extends OtpChallenge {
  readonly code: string;
  readonly expiresAt: number;
  attempts: number;
}

export type MobileApiErrorCode =
  | 'OTP_INVALID'
  | 'OTP_EXPIRED'
  | 'OTP_MAX_ATTEMPTS'
  | 'HTTP_AUTH_UNSUPPORTED'
  | 'OTP_REQUEST_REJECTED';

export class MobileApiError extends Error {
  constructor(
    readonly code: MobileApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'MobileApiError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function sleep(delayMs: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, delayMs));
}

function isSixDigitCode(value: string): boolean {
  return /^\d{6}$/.test(value);
}

function parseCreatedApplication(value: unknown): CreatedApplication {
  if (!isRecord(value) || typeof value.id !== 'string') {
    throw new Error('The API returned an invalid application response.');
  }

  const parsedReference = referenceSchema.safeParse(value.reference);
  if (!parsedReference.success) {
    throw new Error('The API returned an invalid application reference.');
  }

  return { id: value.id, reference: parsedReference.data };
}

function parseApiHealth(value: unknown): ApiHealth {
  if (
    !isRecord(value) ||
    value.status !== 'ok' ||
    typeof value.uptimeSeconds !== 'number' ||
    !Number.isFinite(value.uptimeSeconds)
  ) {
    throw new Error('The API returned an invalid health response.');
  }

  return { status: 'ok', uptimeSeconds: value.uptimeSeconds };
}

function createMockApiClient(config: ApiClientConfig): MobileApiClient {
  const applications = new Map<string, StoredApplication>();
  let nextId = 1;
  let nextChallengeId = 1;
  let challenge: MockOtpChallenge | null = null;
  const delayMs = config.otpDelayMs ?? 400;
  const lifetimeMs = config.otpLifetimeMs ?? 10 * 60 * 1000;
  const maxAttempts = config.otpMaxAttempts ?? 5;
  const showDevCode = (config.isProduction ?? process.env.NODE_ENV === 'production') === false;

  return {
    async createApplication(input) {
      const validatedInput = createApplicationSchema.parse(input);
      const createdApplication = {
        id: `preview-${nextId}`,
        reference: generateReference(),
      };
      nextId += 1;
      applications.set(createdApplication.id, { ...createdApplication, input: validatedInput });
      return createdApplication;
    },
    async getHealth() {
      return { status: 'ok', uptimeSeconds: 0 };
    },
    async requestOtp(_identifier) {
      await sleep(delayMs);
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const challengeId = `preview-otp-${nextChallengeId}`;
      nextChallengeId += 1;
      challenge = {
        challengeId,
        code,
        expiresAt: Date.now() + lifetimeMs,
        attempts: 0,
        ...(showDevCode ? { devCode: code } : {}),
      };

      return {
        challengeId,
        ...(showDevCode ? { devCode: code } : {}),
      };
    },
    async verifyOtp(currentChallenge, code) {
      await sleep(delayMs);
      if (!isSixDigitCode(code)) {
        throw new MobileApiError('OTP_INVALID', 'Le code doit contenir 6 chiffres.');
      }

      if (!challenge || challenge.challengeId !== currentChallenge.challengeId) {
        throw new MobileApiError('OTP_EXPIRED', 'Ce code a expiré. Demandez-en un nouveau.');
      }

      if (challenge.attempts >= maxAttempts) {
        throw new MobileApiError('OTP_MAX_ATTEMPTS', 'Nombre maximal de tentatives atteint.');
      }

      if (Date.now() >= challenge.expiresAt) {
        challenge = null;
        throw new MobileApiError('OTP_EXPIRED', 'Ce code a expiré. Demandez-en un nouveau.');
      }

      if (code !== challenge.code) {
        challenge.attempts += 1;
        if (challenge.attempts >= maxAttempts) {
          throw new MobileApiError('OTP_MAX_ATTEMPTS', 'Nombre maximal de tentatives atteint.');
        }
        throw new MobileApiError('OTP_INVALID', 'Le code saisi est incorrect.');
      }

      const session = { token: `preview-session-${challenge.challengeId}` };
      challenge = null;
      return session;
    },
  };
}

class HttpApiClient implements MobileApiClient {
  private readonly baseUrl: string;

  constructor(apiUrl: string) {
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(apiUrl);
    } catch {
      throw new Error('EXPO_PUBLIC_API_URL must be a valid HTTP or HTTPS URL.');
    }

    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      throw new Error('EXPO_PUBLIC_API_URL must use HTTP or HTTPS.');
    }

    this.baseUrl = parsedUrl.toString().replace(/\/+$/, '');
  }

  async createApplication(input: CreateApplicationInput): Promise<CreatedApplication> {
    const validatedInput = createApplicationSchema.parse(input);
    const response = await fetch(`${this.baseUrl}/v1/applications`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(validatedInput),
    });

    if (!response.ok) {
      throw new Error(`Application creation failed with HTTP ${response.status}.`);
    }

    const responseBody: unknown = await response.json();
    return parseCreatedApplication(responseBody);
  }

  async getHealth(): Promise<ApiHealth> {
    const response = await fetch(`${this.baseUrl}/health`);

    if (!response.ok) {
      throw new Error(`API health check failed with HTTP ${response.status}.`);
    }

    const responseBody: unknown = await response.json();
    return parseApiHealth(responseBody);
  }

  async requestOtp(identifier: LoginIdentifier, reference?: string): Promise<OtpChallenge> {
    if (!reference) {
      throw new MobileApiError(
        'HTTP_AUTH_UNSUPPORTED',
        'La connexion HTTP nécessite une référence de dossier. Le serveur ne prend pas encore en charge la connexion par adresse ou téléphone seul.',
      );
    }

    const requestBody: OtpRequestInput = otpRequestSchema.parse({
      reference,
      [identifier.type]: identifier.value,
    });
    const response = await fetch(`${this.baseUrl}/v1/tracking/otp`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      throw new Error(`OTP request failed with HTTP ${response.status}.`);
    }

    const responseBody: unknown = await response.json();
    if (!isRecord(responseBody) || responseBody.sent !== true) {
      throw new MobileApiError('OTP_REQUEST_REJECTED', 'Le code n’a pas pu être envoyé.');
    }

    const parsedReference = referenceSchema.parse(reference);
    return { challengeId: parsedReference, reference: parsedReference };
  }

  async verifyOtp(challenge: OtpChallenge, code: string): Promise<AuthSession> {
    if (!challenge.reference) {
      throw new MobileApiError(
        'HTTP_AUTH_UNSUPPORTED',
        'La vérification HTTP nécessite une référence de dossier.',
      );
    }

    const requestBody = otpSchema.parse({ reference: challenge.reference, code });
    const response = await fetch(`${this.baseUrl}/v1/tracking/verify`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new MobileApiError('OTP_INVALID', 'Le code saisi est incorrect ou expiré.');
      }
      throw new Error(`OTP verification failed with HTTP ${response.status}.`);
    }

    const responseBody: unknown = await response.json();
    if (!isRecord(responseBody) || typeof responseBody.token !== 'string') {
      throw new Error('The API returned an invalid tracking session.');
    }

    const parsedReference = referenceSchema.parse(responseBody.reference);
    return { token: responseBody.token, reference: parsedReference };
  }
}

export function assertMockAllowed(isProduction: boolean, allowPreview: boolean): void {
  if (isProduction && !allowPreview) {
    throw new Error(
      'Mock API is disabled in production. Set EXPO_PUBLIC_ALLOW_PREVIEW=true to allow preview builds.',
    );
  }
}

export function createApiClient(config: ApiClientConfig = {}): MobileApiClient {
  const mode = config.mode ?? 'mock';

  if (mode === 'mock') {
    assertMockAllowed(config.isProduction ?? false, config.allowPreview ?? false);
    return createMockApiClient(config);
  }

  if (mode === 'http') {
    if (!config.apiUrl) {
      throw new Error('EXPO_PUBLIC_API_URL is required when EXPO_PUBLIC_API_MODE=http.');
    }

    return new HttpApiClient(config.apiUrl);
  }

  throw new Error(`Unsupported API mode: ${mode}. Use "mock" or "http".`);
}

export const apiClient = createApiClient({
  mode: process.env.EXPO_PUBLIC_API_MODE ?? 'mock',
  apiUrl: process.env.EXPO_PUBLIC_API_URL,
  isProduction: process.env.NODE_ENV === 'production',
  allowPreview: process.env.EXPO_PUBLIC_ALLOW_PREVIEW === 'true',
});
