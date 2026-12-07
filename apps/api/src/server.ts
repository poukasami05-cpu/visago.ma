import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AI_ANALYSIS_COLLECTION, AUDIT_LOG_COLLECTION, PrismaClient } from '@visago/database';
import { assertEnv } from '@visago/validation';
import { MongoClient } from 'mongodb';
import Redis from 'ioredis';
import { loadConfig } from './config/env';
import { buildApp } from './app';
import { buildEmailAdapter } from './adapters/email/email.adapter';
import { buildWhatsAppAdapter } from './adapters/whatsapp/whatsapp.adapter';
import { BullMqQueueRepository } from './adapters/queue/bullmq-queue.adapter';
import { RedisOtpContactRateLimiter } from './adapters/otp-contact-rate-limit.redis';
import { SupabaseAuthRepository } from './adapters/supabase-auth.repository';
import { PrismaApplicationRepository } from './repositories/prisma/application.repository';
import { PrismaConsentRepository } from './repositories/prisma/consent.repository';
import { PrismaDocumentRepository } from './repositories/prisma/document.repository';
import { PrismaNoteRepository } from './repositories/prisma/note.repository';
import { PrismaOtpRepository } from './repositories/prisma/otp.repository';
import { PrismaPaymentRepository } from './repositories/prisma/payment.repository';
import { PrismaStatusEventRepository } from './repositories/prisma/status-event.repository';
import { PrismaUserRepository } from './repositories/prisma/user.repository';
import {
  MongoAiReportRepository,
  MongoAuditLogRepository,
} from './repositories/mongo/mongo.repositories';
import { ensureMongoIndexes } from './repositories/mongo/indexes';
import { SupabaseStorageRepository } from './repositories/supabase/supabase-storage.repository';
import type { AiReportRecord, AuditRecord } from './repositories/types';
import { createReadinessProbes } from './ready/probes';
import type { AppDeps } from './types/deps';
import { startWorkers, type Workers } from './workers/start-workers';

function supabaseAdminClient(url: string, serviceRoleKey: string): SupabaseClient {
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function main(): Promise<void> {
  assertEnv('api');
  const config = loadConfig(process.env);
  const clock = () => new Date();

  const redis = config.redisUrl ? new Redis(config.redisUrl, { maxRetriesPerRequest: null }) : null;
  if (!redis) {
    throw new Error('REDIS_URL is required for OTP contact rate limiting.');
  }
  const otpContactRateLimiter = new RedisOtpContactRateLimiter(redis);

  const prisma = new PrismaClient();
  const mongoClient = new MongoClient(config.mongo.uri);
  await mongoClient.connect();
  const db = mongoClient.db(config.mongo.db);
  await ensureMongoIndexes(db);

  const aiCollection = db.collection<AiReportRecord>(AI_ANALYSIS_COLLECTION);
  const auditCollection = db.collection<AuditRecord>(AUDIT_LOG_COLLECTION);
  const adminClient = supabaseAdminClient(config.supabase.url, config.supabase.serviceRoleKey);
  const authClient = supabaseAdminClient(config.supabase.url, config.supabase.anonKey);
  const queue = new BullMqQueueRepository({ url: config.redisUrl ?? 'redis://localhost:6379' });

  const deps: AppDeps = {
    config,
    clock,
    repositories: {
      applications: new PrismaApplicationRepository(prisma),
      documents: new PrismaDocumentRepository(prisma),
      consents: new PrismaConsentRepository(prisma),
      otp: new PrismaOtpRepository(prisma),
      statusEvents: new PrismaStatusEventRepository(prisma),
      notes: new PrismaNoteRepository(prisma),
      payments: new PrismaPaymentRepository(prisma),
      users: new PrismaUserRepository(prisma),
      aiReports: new MongoAiReportRepository(aiCollection),
      auditLogs: new MongoAuditLogRepository(auditCollection),
      storage: new SupabaseStorageRepository(adminClient, config.supabase.bucket),
    },
    adapters: {
      auth: new SupabaseAuthRepository(authClient),
      email: buildEmailAdapter(config.email),
      whatsapp: buildWhatsAppAdapter(config.whatsapp),
      queue,
      otpContactRateLimiter,
    },
    readiness: createReadinessProbes({ prisma, db, redis }),
  };

  const app = await buildApp(deps);
  let workers: Workers | null = null;
  if (config.redisUrl && !config.isTest) {
    workers = startWorkers(deps, config.redisUrl);
  }

  let stopping = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (stopping) return;
    stopping = true;
    app.log.info({ signal }, 'Arrêt gracieux de l’API');
    try {
      await app.close();
      if (workers) await workers.close();
      await queue.close();
      await prisma.$disconnect();
      await mongoClient.close();
      if (redis) redis.disconnect();
    } finally {
      process.exit(0);
    }
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));

  await app.listen({ port: config.port, host: config.host });
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? (error.stack ?? error.message) : String(error);
  process.stderr.write(`Démarrage de l'API impossible : ${message}\n`);
  process.exit(1);
});
