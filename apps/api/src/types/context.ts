import type { UserRole } from '@visago/shared-types';

/** Contexte d'action transmis depuis les routes (audit, hash IP, acteur). */
export interface ServiceContext {
  readonly actorId?: string | null;
  readonly actorRole?: UserRole | 'SYSTEM';
  readonly ipHash?: string | null;
  readonly userAgent?: string | null;
  readonly requestId?: string;
}

export interface ReadinessProbe {
  readonly name: string;
  readonly check: () => Promise<void>;
}
