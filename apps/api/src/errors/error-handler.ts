import type { FastifyError, FastifyInstance } from 'fastify';
import { ZodError } from 'zod';
import { isAppError } from './app-error';
import { toErrorDetails } from './validation';

/** Gestionnaire d'erreurs global : jamais de stack trace vers le client. */
export function registerErrorHandler(app: FastifyInstance): void {
  app.setNotFoundHandler((request, reply) => {
    void reply.status(404).send({
      code: 'NOT_FOUND',
      message: 'Ressource introuvable.',
      requestId: request.id,
    });
  });

  app.setErrorHandler((error: FastifyError | Error, request, reply) => {
    if (isAppError(error)) {
      void reply.status(error.status).send({
        code: error.code,
        message: error.message,
        requestId: request.id,
        ...(error.details ? { details: error.details } : {}),
      });
      return;
    }
    if (error instanceof ZodError) {
      void reply.status(400).send({
        code: 'VALIDATION_ERROR',
        message: 'Les données envoyées sont invalides.',
        requestId: request.id,
        details: toErrorDetails(error),
      });
      return;
    }
    const status = (error as FastifyError).statusCode ?? 500;
    if (status >= 500) request.log.error({ err: error }, 'Erreur non gérée');
    void reply.status(status >= 400 && status < 600 ? status : 500).send({
      code: status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR',
      message:
        status >= 500
          ? 'Une erreur interne est survenue. Réessayez plus tard.'
          : 'Requête invalide.',
      requestId: request.id,
    });
  });
}
