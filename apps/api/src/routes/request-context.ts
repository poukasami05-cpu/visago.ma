import type { FastifyRequest } from 'fastify';
import { hmacSha256Hex } from '../lib/crypto';
import type { ServiceContext } from '../types/context';

/** Construit le contexte d'action : hash HMAC de l'IP (jamais l'IP en clair), user-agent. */
export function buildServiceContext(
  request: FastifyRequest,
  ipHashSecret: string,
): ServiceContext {
  const userAgent = request.headers['user-agent'];
  return {
    ipHash: request.ip ? hmacSha256Hex(ipHashSecret, request.ip) : null,
    userAgent: typeof userAgent === 'string' ? userAgent : null,
    requestId: request.id,
  };
}

export function extractBearerToken(request: FastifyRequest): string | undefined {
  const header = request.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : undefined;
}

export function headerValue(
  request: FastifyRequest,
  name: string,
): string | undefined {
  const value = request.headers[name];
  if (Array.isArray(value)) return value[0];
  return typeof value === 'string' ? value : undefined;
}
