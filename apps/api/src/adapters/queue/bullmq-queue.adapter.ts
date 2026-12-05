import type { ConnectionOptions } from 'bullmq';
import { Queue } from 'bullmq';
import type { QueueRepository } from '../../repositories/ports';

export class BullMqQueueRepository implements QueueRepository {
  private readonly aiAnalysisQueue: Queue;
  private readonly notificationQueue: Queue;

  constructor(connection: ConnectionOptions, prefix = 'visago') {
    this.aiAnalysisQueue = new Queue('ai-analysis', { connection, prefix });
    this.notificationQueue = new Queue('notifications', { connection, prefix });
  }

  async enqueueAiAnalysis(job: { applicationId: string }): Promise<void> {
    await this.aiAnalysisQueue.add('analyze', job, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5_000 },
      removeOnComplete: 500,
      removeOnFail: 1_000,
    });
  }

  async enqueueNotification(job: {
    channel: 'EMAIL' | 'WHATSAPP';
    to: string;
    subject: string;
    body: string;
  }): Promise<void> {
    await this.notificationQueue.add('send', job, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5_000 },
      removeOnComplete: 1_000,
      removeOnFail: 2_000,
    });
  }

  async close(): Promise<void> {
    await Promise.all([this.aiAnalysisQueue.close(), this.notificationQueue.close()]);
  }
}
