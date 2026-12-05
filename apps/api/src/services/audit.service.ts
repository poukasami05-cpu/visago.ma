import type { AuditAction, AuditActorRole } from '@visago/database';
import type { AuditLogRepository } from '../repositories/ports';
import type { AuditRecord } from '../repositories/types';
import type { ServiceContext } from '../types/context';

export interface AuditEvent {
  readonly action: AuditAction;
  readonly entityType: AuditRecord['entityType'];
  readonly entityId: string;
  readonly applicationId: string | null;
  readonly actorId?: string | null;
  readonly actorRole?: AuditActorRole;
  readonly metadata?: Readonly<Record<string, unknown>>;
  readonly context?: ServiceContext;
}

/** Écrit des journaux d'audit sans aucune donnée sensible en clair. */
export class AuditService {
  constructor(
    private readonly repository: AuditLogRepository,
    private readonly clock: () => Date,
  ) {}

  async record(event: AuditEvent): Promise<void> {
    await this.repository.write({
      actorId: event.actorId ?? event.context?.actorId ?? null,
      actorRole: event.actorRole ?? 'SYSTEM',
      action: event.action,
      entityType: event.entityType,
      entityId: event.entityId,
      applicationId: event.applicationId,
      metadata: event.metadata ?? {},
      ipHash: event.context?.ipHash ?? null,
      userAgent: event.context?.userAgent ?? null,
      createdAt: this.clock(),
    });
  }
}
