import { canTransition, type ApplicationStatus, type UserRole } from '@visago/shared-types';
import { AppError, badRequest, forbidden, notFound } from '../errors/app-error';
import type { ApplicationRepository, StatusEventRepository } from '../repositories/ports';
import type { ApplicationRecord } from '../repositories/types';
import type { ServiceContext } from '../types/context';
import type { AuditService } from './audit.service';
import type { NotificationService } from './notification.service';

export interface TransitionOptions {
  readonly automatic: boolean;
  readonly actorRole: UserRole | null;
  readonly reason?: string | null;
  readonly messageToClient?: string | null;
  readonly context?: ServiceContext;
}

interface StatusServiceDeps {
  readonly applications: ApplicationRepository;
  readonly statusEvents: StatusEventRepository;
  readonly audit: AuditService;
  readonly notifications: NotificationService;
  readonly clock: () => Date;
}

/** Machine à états : toute transition non autorisée renvoie 409. */
export class StatusService {
  constructor(private readonly deps: StatusServiceDeps) {}

  async transition(
    applicationId: string,
    to: ApplicationStatus,
    options: TransitionOptions,
  ): Promise<ApplicationRecord> {
    const application = await this.deps.applications.findById(applicationId);
    if (!application) throw notFound('Dossier introuvable.');
    this.assertAllowed(application, to, options);
    if (application.status === to) return application;

    const now = this.deps.clock();
    const updated = await this.deps.applications.updateStatus(applicationId, to, {
      completedAt: to === 'COMPLETED' ? now : undefined,
      closedAt: to === 'CLOSED' ? now : undefined,
    });

    await this.deps.statusEvents.create({
      applicationId,
      fromStatus: application.status,
      toStatus: to,
      reason: options.reason ?? null,
      automatic: options.automatic,
      actorId: options.context?.actorId ?? null,
      actorRole: options.actorRole,
      createdAt: now,
    });
    await this.deps.audit.record({
      action: 'STATUS_CHANGED',
      entityType: 'Application',
      entityId: applicationId,
      applicationId,
      actorRole: options.actorRole ?? 'SYSTEM',
      metadata: { from: application.status, to, automatic: options.automatic },
      context: options.context,
    });
    await this.deps.notifications.statusChanged(application, to, options.messageToClient);
    return updated;
  }

  private assertAllowed(
    application: ApplicationRecord,
    to: ApplicationStatus,
    options: TransitionOptions,
  ): void {
    if (to === 'CLOSED') {
      if (options.actorRole !== 'ADMIN') {
        throw forbidden('Seul un administrateur peut clôturer un dossier.');
      }
      if (!options.reason) {
        throw badRequest(
          'CLOSE_REASON_REQUIRED',
          'Un motif est obligatoire pour clôturer un dossier.',
        );
      }
    }
    if (application.status !== to && !canTransition(application.status, to)) {
      throw new AppError(
        'INVALID_STATUS_TRANSITION',
        409,
        `Transition de « ${application.status} » vers « ${to} » non autorisée.`,
      );
    }
  }
}
