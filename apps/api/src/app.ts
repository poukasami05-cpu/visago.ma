import { randomUUID } from 'node:crypto';
import Fastify, { type FastifyInstance } from 'fastify';
import { registerErrorHandler } from './errors/error-handler';
import { registerSecurity } from './plugins/security.plugin';
import { registerSwagger } from './plugins/swagger.plugin';
import { registerAdminRoutes } from './routes/admin.routes';
import { registerApplicationRoutes } from './routes/applications.routes';
import { registerHealthRoutes } from './routes/health.routes';
import { registerInternalRoutes } from './routes/internal.routes';
import { registerTrackingRoutes } from './routes/tracking.routes';
import { createServices } from './services';
import type { AppDeps } from './types/deps';

const REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-visago-signature"]',
  'req.headers["x-tracking-token"]',
  'res.headers["set-cookie"]',
  '*.signedUrl',
  '*.uploadUrl',
  '*.downloadUrl',
  '*.passportNumber',
  '*.cinNumber',
  '*.documentNumber',
  '*.documentNumberMasked',
  '*.fullNameMasked',
];

function installRawBodyParser(app: FastifyInstance): void {
  app.removeContentTypeParser('application/json');
  app.addContentTypeParser('application/json', { parseAs: 'string' }, (request, body, done) => {
    const raw = typeof body === 'string' ? body : String(body);
    request.rawBody = raw;
    if (raw.trim().length === 0) {
      done(null, {});
      return;
    }
    try {
      done(null, JSON.parse(raw));
    } catch (error) {
      done(error as Error, undefined);
    }
  });
}

/** Assemble l'application Fastify avec les dépendances injectées (réelles ou fakes). */
export async function buildApp(deps: AppDeps): Promise<FastifyInstance> {
  const app = Fastify({
    logger: deps.config.isTest
      ? false
      : { level: deps.config.logLevel, redact: REDACT_PATHS },
    bodyLimit: deps.config.bodyLimitBytes,
    genReqId: () => randomUUID(),
    trustProxy: true,
  });

  installRawBodyParser(app);
  registerErrorHandler(app);
  await registerSecurity(app, deps.config);
  await registerSwagger(app);

  const services = createServices(deps);
  registerHealthRoutes(app, deps, services);
  registerApplicationRoutes(app, deps, services);
  registerTrackingRoutes(app, deps, services);
  registerInternalRoutes(app, deps, services);
  registerAdminRoutes(app, deps, services);

  return app;
}
