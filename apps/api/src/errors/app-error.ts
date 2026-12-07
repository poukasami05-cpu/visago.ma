export interface AppErrorDetail {
  readonly path: string;
  readonly message: string;
}

/** Erreur applicative typée : code stable, statut HTTP et message utilisateur en français. */
export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: readonly AppErrorDetail[];

  constructor(code: string, status: number, message: string, details?: readonly AppErrorDetail[]) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function unauthorized(message = 'Authentification requise.'): AppError {
  return new AppError('UNAUTHORIZED', 401, message);
}

export function forbidden(message = 'Accès interdit.'): AppError {
  return new AppError('FORBIDDEN', 403, message);
}

export function notFound(message = 'Ressource introuvable.'): AppError {
  return new AppError('NOT_FOUND', 404, message);
}

export function conflict(code: string, message: string): AppError {
  return new AppError(code, 409, message);
}

export function badRequest(code: string, message: string): AppError {
  return new AppError(code, 400, message);
}
