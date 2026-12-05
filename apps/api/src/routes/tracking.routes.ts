import type { FastifyInstance, FastifyRequest } from 'fastify';
import { normalizeReference } from '@visago/shared-types';
import { otpRequestSchema, otpSchema, uploadRequestSchema } from '@visago/validation';
import { forbidden, unauthorized } from '../errors/app-error';
import { parseWith } from '../errors/validation';
import type { Services } from '../services';
import type { AppDeps } from '../types/deps';
import { referenceParamsSchema } from '../schemas/params';
import { buildServiceContext, extractBearerToken, headerValue } from './request-context';

function trackingToken(request: FastifyRequest): string {
  const token =
    headerValue(request, 'x-tracking-token') ?? extractBearerToken(request);
  if (!token) throw unauthorized('Jeton de suivi requis.');
  return token;
}

/** Suivi client : OTP, vérification puis lecture sécurisée du dossier. */
export function registerTrackingRoutes(
  app: FastifyInstance,
  deps: AppDeps,
  services: Services,
): void {
  const contextFor = (request: FastifyRequest) =>
    buildServiceContext(request, deps.config.otp.secret);

  app.post(
    '/v1/tracking/otp',
    {
      config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
      schema: { tags: ['Tracking'], summary: 'Envoyer un code de suivi' },
    },
    async (request, reply) => {
      const input = parseWith(otpRequestSchema, request.body);
      const result = await services.otp.request(input, contextFor(request));
      return reply.status(202).send(result);
    },
  );

  app.post(
    '/v1/tracking/verify',
    {
      config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
      schema: { tags: ['Tracking'], summary: 'Vérifier le code et obtenir un jeton' },
    },
    async (request, reply) => {
      const input = parseWith(otpSchema, request.body);
      const result = await services.otp.verify(input, contextFor(request));
      return reply.status(200).send(result);
    },
  );

  app.get(
    '/v1/tracking/:reference',
    { schema: { tags: ['Tracking'], summary: 'Consulter le suivi du dossier' } },
    async (request, reply) => {
      const { reference } = parseWith(referenceParamsSchema, request.params);
      const result = await services.tracking.get(reference, trackingToken(request));
      return reply.status(200).send(result);
    },
  );

  app.post(
    '/v1/tracking/:reference/documents',
    {
      config: { rateLimit: { max: 20, timeWindow: '1 minute' } },
      schema: { tags: ['Tracking'], summary: 'Re-déposer des documents (action requise)' },
    },
    async (request, reply) => {
      const { reference } = parseWith(referenceParamsSchema, request.params);
      const input = parseWith(uploadRequestSchema, request.body);
      const payload = services.trackingTokens.verify(trackingToken(request));
      if (payload.reference !== normalizeReference(reference)) {
        throw forbidden('Ce jeton ne correspond pas à ce dossier.');
      }
      const result = await services.documents.requestUploadUrls(
        payload.applicationId,
        input,
        contextFor(request),
        { requireAction: true },
      );
      return reply.status(201).send(result);
    },
  );
}
