import type { AppConfig } from '../config/env';
import type {
  AiReportRepository,
  ApplicationRepository,
  AuditLogRepository,
  AuthRepository,
  ConsentRepository,
  DocumentRepository,
  EmailPort,
  NoteRepository,
  OtpRepository,
  OtpContactRateLimiter,
  PaymentRepository,
  QueueRepository,
  StatusEventRepository,
  StorageRepository,
  UserRepository,
  WhatsAppPort,
} from '../repositories/ports';
import type { ReadinessProbe } from './context';

export interface Repositories {
  readonly applications: ApplicationRepository;
  readonly documents: DocumentRepository;
  readonly consents: ConsentRepository;
  readonly otp: OtpRepository;
  readonly statusEvents: StatusEventRepository;
  readonly notes: NoteRepository;
  readonly payments: PaymentRepository;
  readonly users: UserRepository;
  readonly aiReports: AiReportRepository;
  readonly auditLogs: AuditLogRepository;
  readonly storage: StorageRepository;
}

export interface Adapters {
  readonly auth: AuthRepository;
  readonly email: EmailPort;
  readonly whatsapp: WhatsAppPort;
  readonly queue: QueueRepository;
  readonly otpContactRateLimiter: OtpContactRateLimiter;
}

export interface AppDeps {
  readonly config: AppConfig;
  readonly clock: () => Date;
  readonly repositories: Repositories;
  readonly adapters: Adapters;
  readonly readiness: readonly ReadinessProbe[];
}
