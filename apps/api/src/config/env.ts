/**
 * Configuration typée de l'API.
 * Lecture paresseuse de `process.env` : aucun throw à l'import (les tests tournent sans env).
 * Les variables requises sont vérifiées au démarrage via `assertEnv('api')`.
 */

export type EmailProvider = 'console' | 'smtp' | 'resend';
export type WhatsAppProvider = 'console' | 'cloud';

export interface SupabaseConfig {
  readonly url: string;
  readonly anonKey: string;
  readonly serviceRoleKey: string;
  readonly jwtSecret: string;
  readonly bucket: string;
  readonly uploadUrlTtlSeconds: number;
  readonly viewUrlTtlSeconds: number;
}

export interface SmtpConfig {
  readonly host: string;
  readonly port: number;
  readonly user: string;
  readonly password: string;
}

export interface EmailConfig {
  readonly provider: EmailProvider;
  readonly from: string;
  readonly smtp: SmtpConfig;
  readonly resendApiKey: string | null;
}

export interface WhatsAppConfig {
  readonly provider: WhatsAppProvider;
  readonly phoneNumberId: string | null;
  readonly accessToken: string | null;
}

export interface AppConfig {
  readonly nodeEnv: string;
  readonly isTest: boolean;
  readonly isProduction: boolean;
  readonly port: number;
  readonly host: string;
  readonly webOrigin: string;
  readonly apiBaseUrl: string;
  readonly logLevel: string;
  readonly bodyLimitBytes: number;
  readonly rateLimit: { readonly windowMs: number; readonly max: number };
  readonly supabase: SupabaseConfig;
  readonly mongo: { readonly uri: string; readonly db: string };
  readonly redisUrl: string | null;
  readonly tracking: { readonly tokenSecret: string; readonly tokenTtlSeconds: number };
  readonly otp: {
    readonly secret: string;
    readonly ttlSeconds: number;
    readonly maxAttempts: number;
    readonly resendCooldownSeconds: number;
  };
  readonly ai: {
    readonly agentUrl: string;
    readonly webhookSecret: string;
    readonly timeoutMs: number;
    readonly reviewTimeoutMinutes: number;
  };
  readonly email: EmailConfig;
  readonly whatsapp: WhatsAppConfig;
  readonly consent: { readonly textVersion: string };
}

type Env = Record<string, string | undefined>;

function text(env: Env, key: string, fallback = ''): string {
  const value = env[key];
  return value === undefined || value.trim() === '' ? fallback : value.trim();
}

function integer(env: Env, key: string, fallback: number): number {
  const raw = env[key];
  if (raw === undefined || raw.trim() === '') return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function emailProvider(env: Env): EmailProvider {
  const value = text(env, 'EMAIL_PROVIDER', 'console').toLowerCase();
  return value === 'smtp' || value === 'resend' ? value : 'console';
}

function whatsappProvider(env: Env): WhatsAppProvider {
  return text(env, 'WHATSAPP_PROVIDER', 'console').toLowerCase() === 'cloud' ? 'cloud' : 'console';
}

function nullable(env: Env, key: string): string | null {
  const value = text(env, key);
  return value.length > 0 ? value : null;
}

/** Construit la configuration typée à partir d'un environnement (défaut : process.env). */
export function loadConfig(env: Env = process.env): AppConfig {
  const nodeEnv = text(env, 'NODE_ENV', 'development');
  const isProduction = nodeEnv === 'production';

  return {
    nodeEnv,
    isTest: nodeEnv === 'test',
    isProduction,
    port: integer(env, 'PORT', integer(env, 'API_PORT', 4000)),
    host: text(env, 'API_HOST', '0.0.0.0'),
    webOrigin: text(env, 'WEB_ORIGIN', 'http://localhost:3000'),
    apiBaseUrl: text(env, 'API_BASE_URL', 'http://localhost:4000'),
    logLevel: text(env, 'LOG_LEVEL', isProduction ? 'info' : 'debug'),
    bodyLimitBytes: integer(env, 'REQUEST_BODY_LIMIT_MB', 8) * 1024 * 1024,
    rateLimit: {
      windowMs: integer(env, 'RATE_LIMIT_WINDOW_MS', 60_000),
      max: integer(env, 'RATE_LIMIT_MAX', 60),
    },
    supabase: {
      url: text(env, 'SUPABASE_URL'),
      anonKey: text(env, 'SUPABASE_ANON_KEY'),
      serviceRoleKey: text(env, 'SUPABASE_SERVICE_ROLE_KEY'),
      jwtSecret: text(env, 'SUPABASE_JWT_SECRET'),
      bucket: text(env, 'SUPABASE_STORAGE_BUCKET', 'visa-documents'),
      uploadUrlTtlSeconds: Math.min(integer(env, 'SUPABASE_UPLOAD_URL_TTL_SECONDS', 600), 600),
      viewUrlTtlSeconds: Math.min(integer(env, 'SUPABASE_VIEW_URL_TTL_SECONDS', 300), 300),
    },
    mongo: {
      uri: text(env, 'MONGODB_URI'),
      db: text(env, 'MONGODB_DB', 'visago'),
    },
    redisUrl: nullable(env, 'REDIS_URL'),
    tracking: {
      tokenSecret: text(env, 'TRACKING_TOKEN_SECRET'),
      tokenTtlSeconds: integer(env, 'TRACKING_TOKEN_TTL_SECONDS', 900),
    },
    otp: {
      secret: text(env, 'OTP_SECRET'),
      ttlSeconds: integer(env, 'OTP_TTL_SECONDS', 600),
      maxAttempts: integer(env, 'OTP_MAX_ATTEMPTS', 5),
      resendCooldownSeconds: integer(env, 'OTP_RESEND_COOLDOWN_SECONDS', 60),
    },
    ai: {
      agentUrl: text(env, 'AI_AGENT_URL', 'http://localhost:8000'),
      webhookSecret: text(env, 'AI_WEBHOOK_SECRET'),
      timeoutMs: integer(env, 'AI_TIMEOUT_MS', 900_000),
      reviewTimeoutMinutes: integer(env, 'AI_REVIEW_TIMEOUT_MINUTES', 15),
    },
    email: {
      provider: emailProvider(env),
      from: text(env, 'EMAIL_FROM', 'no-reply@visago.ma'),
      smtp: {
        host: text(env, 'SMTP_HOST'),
        port: integer(env, 'SMTP_PORT', 587),
        user: text(env, 'SMTP_USER'),
        password: text(env, 'SMTP_PASSWORD'),
      },
      resendApiKey: nullable(env, 'RESEND_API_KEY'),
    },
    whatsapp: {
      provider: whatsappProvider(env),
      phoneNumberId: nullable(env, 'WHATSAPP_PHONE_NUMBER_ID'),
      accessToken: nullable(env, 'WHATSAPP_ACCESS_TOKEN'),
    },
    consent: {
      textVersion: text(env, 'CONSENT_TEXT_VERSION', 'law-09-08-v1'),
    },
  };
}
