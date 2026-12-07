import type { AppDeps } from '../types/deps';
import { AdminActionsService } from './admin-actions.service';
import { AdminService } from './admin.service';
import { AiResultService } from './ai-result.service';
import { ApplicationService } from './application.service';
import { AuditService } from './audit.service';
import { ConsentService } from './consent.service';
import { DocumentService } from './document.service';
import { NotificationService } from './notification.service';
import { OtpService } from './otp.service';
import { StatusService } from './status.service';
import { TrackingService } from './tracking.service';
import { TrackingTokenService } from './tracking-token.service';

export interface Services {
  readonly audit: AuditService;
  readonly notifications: NotificationService;
  readonly status: StatusService;
  readonly applications: ApplicationService;
  readonly consents: ConsentService;
  readonly documents: DocumentService;
  readonly trackingTokens: TrackingTokenService;
  readonly otp: OtpService;
  readonly tracking: TrackingService;
  readonly aiResults: AiResultService;
  readonly admin: AdminService;
  readonly adminActions: AdminActionsService;
}

/** Construit les services métier à partir des dépendances injectées (réelles ou fakes). */
export function createServices(deps: AppDeps): Services {
  const { config, clock, repositories, adapters } = deps;
  const audit = new AuditService(repositories.auditLogs, clock);
  const notifications = new NotificationService(adapters.queue);
  const status = new StatusService({
    applications: repositories.applications,
    statusEvents: repositories.statusEvents,
    audit,
    notifications,
    clock,
  });
  const applications = new ApplicationService({
    applications: repositories.applications,
    statusEvents: repositories.statusEvents,
    audit,
    clock,
  });
  const consents = new ConsentService({
    applications: repositories.applications,
    consents: repositories.consents,
    audit,
    clock,
    otpSecret: config.otp.secret,
  });
  const documents = new DocumentService({
    applications: repositories.applications,
    documents: repositories.documents,
    consents: repositories.consents,
    storage: repositories.storage,
    queue: adapters.queue,
    status,
    audit,
    clock,
    uploadUrlTtlSeconds: config.supabase.uploadUrlTtlSeconds,
  });
  const trackingTokens = new TrackingTokenService(
    config.tracking.tokenSecret,
    config.tracking.tokenTtlSeconds,
    clock,
  );
  const otp = new OtpService({
    otp: repositories.otp,
    contactRateLimiter: adapters.otpContactRateLimiter,
    applications: repositories.applications,
    audit,
    email: adapters.email,
    whatsapp: adapters.whatsapp,
    trackingTokens,
    clock,
    secret: config.otp.secret,
    ttlSeconds: config.otp.ttlSeconds,
    maxAttempts: config.otp.maxAttempts,
    cooldownSeconds: config.otp.resendCooldownSeconds,
  });
  const tracking = new TrackingService({
    applications: repositories.applications,
    documents: repositories.documents,
    statusEvents: repositories.statusEvents,
    notes: repositories.notes,
    aiReports: repositories.aiReports,
    trackingTokens,
  });
  const aiResults = new AiResultService({
    applications: repositories.applications,
    documents: repositories.documents,
    aiReports: repositories.aiReports,
    status,
    audit,
    clock,
    webhookSecret: config.ai.webhookSecret,
  });
  const admin = new AdminService({
    applications: repositories.applications,
    documents: repositories.documents,
    statusEvents: repositories.statusEvents,
    notes: repositories.notes,
    payments: repositories.payments,
    users: repositories.users,
    aiReports: repositories.aiReports,
    auditLogs: repositories.auditLogs,
    auth: adapters.auth,
  });
  const adminActions = new AdminActionsService({
    config,
    applications: repositories.applications,
    documents: repositories.documents,
    notes: repositories.notes,
    payments: repositories.payments,
    storage: repositories.storage,
    status,
    notifications,
    audit,
    clock,
  });

  return {
    audit,
    notifications,
    status,
    applications,
    consents,
    documents,
    trackingTokens,
    otp,
    tracking,
    aiResults,
    admin,
    adminActions,
  };
}
