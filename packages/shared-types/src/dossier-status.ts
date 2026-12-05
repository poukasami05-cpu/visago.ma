export const APPLICATION_STATUSES = [
  'SUBMITTED',
  'AI_REVIEWING',
  'ADVISOR_REVIEW',
  'ACTION_REQUIRED',
  'READY_FOR_DEPOSIT',
  'COMPLETED',
  'CLOSED',
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const FINAL_STATUSES: readonly ApplicationStatus[] = ['COMPLETED', 'CLOSED'];

export const STATUS_TRANSITIONS: Readonly<Record<ApplicationStatus, readonly ApplicationStatus[]>> =
  {
    SUBMITTED: ['AI_REVIEWING', 'CLOSED'],
    AI_REVIEWING: ['ADVISOR_REVIEW', 'CLOSED'],
    ADVISOR_REVIEW: ['ACTION_REQUIRED', 'READY_FOR_DEPOSIT', 'CLOSED'],
    ACTION_REQUIRED: ['ADVISOR_REVIEW', 'CLOSED'],
    READY_FOR_DEPOSIT: ['COMPLETED', 'CLOSED'],
    COMPLETED: [],
    CLOSED: [],
  };

export const STATUS_LABELS_FR: Readonly<Record<ApplicationStatus, string>> = {
  SUBMITTED: 'Dossier soumis',
  AI_REVIEWING: 'Pré-contrôle IA en cours',
  ADVISOR_REVIEW: 'En cours de vérification',
  ACTION_REQUIRED: 'Action requise',
  READY_FOR_DEPOSIT: 'Prêt pour le dépôt',
  COMPLETED: 'Dossier terminé',
  CLOSED: 'Dossier clôturé',
};

export function isApplicationStatus(value: unknown): value is ApplicationStatus {
  return typeof value === 'string' && (APPLICATION_STATUSES as readonly string[]).includes(value);
}

export function isFinalStatus(status: ApplicationStatus): boolean {
  return FINAL_STATUSES.includes(status);
}

export function getAllowedTransitions(status: ApplicationStatus): readonly ApplicationStatus[] {
  return STATUS_TRANSITIONS[status];
}

/**
 * Vérifie si une transition d'état est autorisée par la machine à états.
 * La restriction « CLOSED réservé aux admins » est appliquée par l'API.
 */
export function canTransition(from: ApplicationStatus, to: ApplicationStatus): boolean {
  return STATUS_TRANSITIONS[from].includes(to);
}
