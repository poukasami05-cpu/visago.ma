import type { FastifyInstance } from 'fastify';
import { buildApp } from '../../app';
import { loadConfig, type AppConfig } from '../../config/env';
import { createServices, type Services } from '../../services';
import type { AppDeps } from '../../types/deps';
import { createClock, type TestClock } from './clock';
import {
  FakeAuthRepository,
  FakeEmailPort,
  InMemoryOtpContactRateLimiter,
  FakeQueueRepository,
  FakeStorageRepository,
  FakeWhatsAppPort,
} from './adapters.fakes';
import {
  InMemoryApplicationRepository,
  InMemoryConsentRepository,
  InMemoryDocumentRepository,
  InMemoryOtpRepository,
  InMemoryStatusEventRepository,
} from './repositories.fakes';
import {
  InMemoryAiReportRepository,
  InMemoryAuditLogRepository,
  InMemoryNoteRepository,
  InMemoryPaymentRepository,
  InMemoryUserRepository,
} from './workflow.fakes';

const TEST_ENV: Record<string, string> = {
  NODE_ENV: 'test',
  WEB_ORIGIN: 'http://localhost:3000',
  API_BASE_URL: 'http://localhost:4000',
  SUPABASE_UPLOAD_URL_TTL_SECONDS: '600',
  SUPABASE_VIEW_URL_TTL_SECONDS: '300',
  TRACKING_TOKEN_SECRET: 'test-tracking-secret-0123456789',
  OTP_SECRET: 'test-otp-secret-0123456789',
  OTP_TTL_SECONDS: '600',
  OTP_MAX_ATTEMPTS: '5',
  OTP_RESEND_COOLDOWN_SECONDS: '0',
  AI_WEBHOOK_SECRET: 'test-webhook-secret-0123456789',
  RATE_LIMIT_MAX: '1000',
  RATE_LIMIT_WINDOW_MS: '60000',
};

export interface TestFakes {
  readonly applications: InMemoryApplicationRepository;
  readonly documents: InMemoryDocumentRepository;
  readonly consents: InMemoryConsentRepository;
  readonly otp: InMemoryOtpRepository;
  readonly statusEvents: InMemoryStatusEventRepository;
  readonly notes: InMemoryNoteRepository;
  readonly payments: InMemoryPaymentRepository;
  readonly users: InMemoryUserRepository;
  readonly aiReports: InMemoryAiReportRepository;
  readonly auditLogs: InMemoryAuditLogRepository;
  readonly storage: FakeStorageRepository;
  readonly auth: FakeAuthRepository;
  readonly email: FakeEmailPort;
  readonly whatsapp: FakeWhatsAppPort;
  readonly queue: FakeQueueRepository;
  readonly otpContactRateLimiter: InMemoryOtpContactRateLimiter;
}

export interface TestHarness {
  readonly app: FastifyInstance;
  readonly deps: AppDeps;
  readonly services: Services;
  readonly fakes: TestFakes;
  readonly clock: TestClock;
  readonly config: AppConfig;
}

/** Construit une application API complète avec des dépendances 100 % en mémoire. */
export async function createHarness(): Promise<TestHarness> {
  const clock = createClock();
  const config = loadConfig(TEST_ENV);
  const fakes: TestFakes = {
    applications: new InMemoryApplicationRepository(clock),
    documents: new InMemoryDocumentRepository(clock),
    consents: new InMemoryConsentRepository(),
    otp: new InMemoryOtpRepository(),
    statusEvents: new InMemoryStatusEventRepository(),
    notes: new InMemoryNoteRepository(),
    payments: new InMemoryPaymentRepository(),
    users: new InMemoryUserRepository(),
    aiReports: new InMemoryAiReportRepository(),
    auditLogs: new InMemoryAuditLogRepository(),
    storage: new FakeStorageRepository(),
    auth: new FakeAuthRepository(),
    email: new FakeEmailPort(),
    whatsapp: new FakeWhatsAppPort(),
    queue: new FakeQueueRepository(),
    otpContactRateLimiter: new InMemoryOtpContactRateLimiter(),
  };

  const deps: AppDeps = {
    config,
    clock,
    repositories: {
      applications: fakes.applications,
      documents: fakes.documents,
      consents: fakes.consents,
      otp: fakes.otp,
      statusEvents: fakes.statusEvents,
      notes: fakes.notes,
      payments: fakes.payments,
      users: fakes.users,
      aiReports: fakes.aiReports,
      auditLogs: fakes.auditLogs,
      storage: fakes.storage,
    },
    adapters: {
      auth: fakes.auth,
      email: fakes.email,
      whatsapp: fakes.whatsapp,
      queue: fakes.queue,
      otpContactRateLimiter: fakes.otpContactRateLimiter,
    },
    readiness: [{ name: 'fake', check: async () => undefined }],
  };

  const app = await buildApp(deps);
  const services = createServices(deps);
  return { app, deps, services, fakes, clock, config };
}

export const BASE_APPLICANT = {
  firstName: 'Ahmed',
  lastName: 'Alami',
  email: 'ahmed.alami@example.test',
  phone: '0612345678',
  birthDate: '1990-05-10',
  nationality: 'MA',
  city: 'Casablanca',
  plannedReturnDate: '2026-09-01',
};

export const VALID_PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);

export const INVALID_PNG_DECLARED = new Uint8Array([0x25, 0x25, 0x25, 0x25]);
