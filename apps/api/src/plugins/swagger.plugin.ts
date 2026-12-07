import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import type { FastifyInstance } from 'fastify';

/** Documentation OpenAPI interactive servie sur `/docs`. */
export async function registerSwagger(app: FastifyInstance): Promise<void> {
  await app.register(swagger, {
    openapi: {
      openapi: '3.1.0',
      info: {
        title: 'Visago API',
        version: '1.0.0',
        description:
          'API de préparation de dossiers de visa Visago.ma. Les documents sont stockés de façon privée.',
      },
      tags: [
        { name: 'Applications', description: 'Demandes et documents du candidat' },
        { name: 'Tracking', description: 'Suivi client par référence + OTP' },
        { name: 'Internal', description: 'Webhooks internes (agent IA)' },
        { name: 'Admin', description: 'Back-office conseiller / administrateur' },
        { name: 'Health', description: 'Sonde de disponibilité' },
      ],
    },
  });
  await app.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: { docExpansion: 'list', deepLinking: true },
  });
}
