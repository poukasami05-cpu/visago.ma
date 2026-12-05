import type { FastifyInstance } from 'fastify';
import type { Services } from '../services';
import type { AppDeps } from '../types/deps';
import type { ReadinessProbe } from '../types/context';

const PROBE_TIMEOUT_MS = 2_000;

interface ProbeResult {
  readonly name: string;
  readonly ok: boolean;
  readonly error?: string;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('délai dépassé')), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      },
    );
  });
}

async function runProbe(probe: ReadinessProbe): Promise<ProbeResult> {
  try {
    await withTimeout(probe.check(), PROBE_TIMEOUT_MS);
    return { name: probe.name, ok: true };
  } catch (error) {
    return {
      name: probe.name,
      ok: false,
      error: error instanceof Error ? error.message : 'indisponible',
    };
  }
}

/** `/health` (liveness) et `/ready` (dépendances avec timeout court). */
export function registerHealthRoutes(
  app: FastifyInstance,
  _deps: AppDeps,
  _services: Services,
): void {
  app.get('/health', { schema: { tags: ['Health'] } }, async (_request, reply) =>
    reply.status(200).send({ status: 'ok', uptimeSeconds: Math.round(process.uptime()) }),
  );

  app.get('/ready', { schema: { tags: ['Health'] } }, async (_request, reply) => {
    const results = await Promise.all(_deps.readiness.map(runProbe));
    const ready = results.every((result) => result.ok);
    return reply.status(ready ? 200 : 503).send({
      status: ready ? 'ready' : 'degraded',
      dependencies: results,
    });
  });
}
