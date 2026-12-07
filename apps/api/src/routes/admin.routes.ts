import type { FastifyInstance, FastifyRequest } from 'fastify';
import { statusUpdateSchema } from '@visago/validation';
import { parseWith } from '../errors/validation';
import type { Services } from '../services';
import type { AppDeps } from '../types/deps';
import { adminListQuerySchema, noteInputSchema, paymentInputSchema } from '../schemas/admin.schema';
import { idParamsSchema } from '../schemas/params';
import type { UserRecord } from '../repositories/types';
import { buildServiceContext, extractBearerToken } from './request-context';

/** Back-office : toutes les routes exigent un JWT Supabase rôle ADVISOR/ADMIN. */
export function registerAdminRoutes(app: FastifyInstance, deps: AppDeps, services: Services): void {
  const authenticate = (request: FastifyRequest): Promise<UserRecord> =>
    services.admin.authenticate(extractBearerToken(request));
  const contextFor = (request: FastifyRequest) =>
    buildServiceContext(request, deps.config.otp.secret);

  app.get(
    '/v1/admin/applications',
    { schema: { tags: ['Admin'], summary: 'Lister les dossiers (filtres + pagination)' } },
    async (request, reply) => {
      const user = await authenticate(request);
      const query = parseWith(adminListQuerySchema, request.query);
      return reply.status(200).send(await services.admin.listApplications(user, query));
    },
  );

  app.get(
    '/v1/admin/applications/:id',
    { schema: { tags: ['Admin'], summary: 'Détail complet d’un dossier' } },
    async (request, reply) => {
      const user = await authenticate(request);
      const { id } = parseWith(idParamsSchema, request.params);
      return reply.status(200).send(await services.admin.getDetail(user, id));
    },
  );

  app.get(
    '/v1/admin/documents/:id/view-url',
    { schema: { tags: ['Admin'], summary: 'URL signée de lecture d’un document' } },
    async (request, reply) => {
      const user = await authenticate(request);
      const { id } = parseWith(idParamsSchema, request.params);
      const result = await services.adminActions.getDocumentViewUrl(user, id, contextFor(request));
      return reply.status(200).send(result);
    },
  );

  app.patch(
    '/v1/admin/applications/:id/status',
    { schema: { tags: ['Admin'], summary: 'Changer le statut (machine à états)' } },
    async (request, reply) => {
      const user = await authenticate(request);
      const { id } = parseWith(idParamsSchema, request.params);
      const input = parseWith(statusUpdateSchema, request.body);
      const result = await services.adminActions.updateStatus(user, id, input, contextFor(request));
      return reply.status(200).send(result);
    },
  );

  app.post(
    '/v1/admin/applications/:id/notes',
    { schema: { tags: ['Admin'], summary: 'Ajouter une note interne ou client' } },
    async (request, reply) => {
      const user = await authenticate(request);
      const { id } = parseWith(idParamsSchema, request.params);
      const input = parseWith(noteInputSchema, request.body);
      const result = await services.adminActions.addNote(user, id, input, contextFor(request));
      return reply.status(201).send(result);
    },
  );

  app.post(
    '/v1/admin/applications/:id/payments',
    { schema: { tags: ['Admin'], summary: 'Enregistrer un paiement manuel' } },
    async (request, reply) => {
      const user = await authenticate(request);
      const { id } = parseWith(idParamsSchema, request.params);
      const input = parseWith(paymentInputSchema, request.body);
      const result = await services.adminActions.recordPayment(
        user,
        id,
        input,
        contextFor(request),
      );
      return reply.status(201).send(result);
    },
  );
}
