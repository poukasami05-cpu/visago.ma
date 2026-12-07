import { generateReference } from '@visago/shared-types';
import {
  createApplicationSchema,
  referenceSchema,
  type CreateApplicationInput,
} from '@visago/validation';

export interface CreatedApplication {
  readonly id: string;
  readonly reference: string;
}

export interface ApiHealth {
  readonly status: 'ok';
  readonly uptimeSeconds: number;
}

export interface MobileApiClient {
  createApplication(input: CreateApplicationInput): Promise<CreatedApplication>;
  getHealth(): Promise<ApiHealth>;
}

export interface ApiClientConfig {
  readonly mode?: string;
  readonly apiUrl?: string;
  readonly isProduction?: boolean;
  readonly allowPreview?: boolean;
}

interface StoredApplication extends CreatedApplication {
  readonly input: CreateApplicationInput;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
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

function createMockApiClient(): MobileApiClient {
  const applications = new Map<string, StoredApplication>();
  let nextId = 1;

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
    return createMockApiClient();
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
