import 'fastify';

declare module 'fastify' {
  interface FastifyRequest {
    /** Corps brut conservé pour vérifier la signature HMAC des webhooks. */
    rawBody?: string;
  }
}
