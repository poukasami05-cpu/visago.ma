import type { FastifyInstance, FastifyRequest } from 'fastify';
import {
  consentSchema,
  createApplicationSchema,
  uploadRequestSchema,
} from '@visago/validation';
import { parseWith } from '../errors/validation';
import type { Services } from '../services';
import type { AppDeps } from '../types/deps';
import { applicationDocumentParamsSchema, idParamsSchema } from '../schemas/params';
import { buildServiceContext } from './request-context';

/** Routes publiques de création de dossier et de dépôt de documents. */
export function registerApplicationRoutes(
  app: FastifyInstance,
  deps: AppDeps,
  services: Services,
): void {
  const contextFor = (request: FastifyRequest) =>
    buildServiceContext(request, deps.config.otp.secret);

  app.post(
    '/v1/applications',
    {
      config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
      schema: { tags: ['Applications'], summary: 'Créer une demande de visa' },
    },
    async (request, reply) => {
      const input = parseWith(createApplicationSchema, request.body);
      const created = await services.applications.create(input, contextFor(request));
      return reply.status(201).send(created);
    },
  );

  app.post(
    '/v1/applications/:id/consent',
    {
      config: { rateLimit: { max: 20, timeWindow: '1 minute' } },
      schema: { tags: ['Applications'], summary: 'Enregistrer le consentement loi 09-08' },
    },
    async (request, reply) => {
      const { id } = parseWith(idParamsSchema, request.params);
      const input = parseWith(consentSchema, request.body);
      const result = await services.consents.record(
        id,
        { accepted: true, consentVersion: input.consentVersion },
        contextFor(request),
      );
      return reply.status(201).send(result);
    },
  );

  app.post(
    '/v1/applications/:id/upload-urls',
    {
      config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
      schema: { tags: ['Applications'], summary: 'Obtenir des URLs signées d’upload' },
    },
    async (request, reply) => {
      const { id } = parseWith(idParamsSchema, request.params);
      const input = parseWith(uploadRequestSchema, request.body);
      const result = await services.documents.requestUploadUrls(
        id,
        input,
        contextFor(request),
      );
      return reply.status(201).send(result);
    },
  );

  app.post(
    '/v1/applications/:id/documents/:docId/complete',
    {
      config: { rateLimit: { max: 60, timeWindow: '1 minute' } },
      schema: { tags: ['Applications'], summary: 'Confirmer un upload et vérifier le fichier' },
    },
    async (request, reply) => {
      const { id, docId } = parseWith(applicationDocumentParamsSchema, request.params);
      const result = await services.documents.completeUpload(id, docId, contextFor(request));
      return reply.status(200).send(result);
    },
  );
}
