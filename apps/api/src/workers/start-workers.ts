import { Worker } from 'bullmq';
import type { AiAnalysisJob, NotificationJob } from '../repositories/ports';
import type { AppDeps } from '../types/deps';
import { processAiAnalysisJob } from './ai-analysis.worker';
import { processNotificationJob } from './notifications.worker';

export interface Workers {
  close(): Promise<void>;
}

/** Démarre les workers BullMQ (uniquement quand Redis est configuré, hors tests). */
export function startWorkers(deps: AppDeps, redisUrl: string): Workers {
  const connection = { url: redisUrl };
  const prefix = 'visago';

  const aiWorker = new Worker<AiAnalysisJob>(
    'ai-analysis',
    async (job) => processAiAnalysisJob(deps, job.data),
    { connection, prefix, concurrency: 2 },
  );
  const notificationWorker = new Worker<NotificationJob>(
    'notifications',
    async (job) => processNotificationJob(deps, job.data),
    { connection, prefix, concurrency: 5 },
  );

  aiWorker.on('failed', (job, error) => {
    console.error(`[ai-analysis] job ${job?.id ?? '?'} échoué : ${error.message}`);
  });
  notificationWorker.on('failed', (job, error) => {
    console.error(`[notifications] job ${job?.id ?? '?'} échoué : ${error.message}`);
  });

  return {
    close: async () => {
      await Promise.all([aiWorker.close(), notificationWorker.close()]);
    },
  };
}
