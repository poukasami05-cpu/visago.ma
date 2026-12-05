import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Services } from '../services';
import type { AppDeps } from '../types/deps';
import { buildServiceContext, headerValue } from './request-context';

/** Webhook interne appelé par l'agent IA (HMAC + anti-rejeu vérifiés dans le service). */
export function registerInternalRoutes(
  app: FastifyInstance,
  deps: AppDeps,
  services: Services,
): void {
  const contextFor = (request: FastifyRequest) =>
    buildServiceContext(request, deps.config.otp.secret);

  app.post(
    '/v1/internal/ai-results',
    { schema: { tags: ['Internal'], summary: 'Réception du rapport de pré-contrôle IA' } },
    async (request, reply) => {
      const result = await services.aiResults.handle(
        request.rawBody ?? '',
        headerValue(request, 'x-visago-signature'),
        headerValue(request, 'x-visago-timestamp'),
        contextFor(request),
      );
      return reply.status(200).send(result);
    },
  );
}
