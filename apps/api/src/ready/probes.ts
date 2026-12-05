import type { PrismaClient } from '@visago/database';
import type { Db } from 'mongodb';
import type Redis from 'ioredis';
import type { ReadinessProbe } from '../types/context';

interface ProbeDeps {
  readonly prisma: PrismaClient;
  readonly db: Db;
  readonly redis: Redis | null;
}

/** Sondes `/ready` : Postgres, MongoDB puis Redis (si configuré). */
export function createReadinessProbes(deps: ProbeDeps): readonly ReadinessProbe[] {
  const probes: ReadinessProbe[] = [
    {
      name: 'postgres',
      check: async () => {
        await deps.prisma.$queryRaw`SELECT 1`;
      },
    },
    {
      name: 'mongodb',
      check: async () => {
        await deps.db.command({ ping: 1 });
      },
    },
  ];
  if (deps.redis) {
    const redis = deps.redis;
    probes.push({
      name: 'redis',
      check: async () => {
        const pong = await redis.ping();
        if (pong !== 'PONG') throw new Error('réponse inattendue');
      },
    });
  }
  return probes;
}
