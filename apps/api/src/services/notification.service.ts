import { STATUS_LABELS_FR, type ApplicationStatus } from '@visago/shared-types';
import type { NotificationJob, QueueRepository } from '../repositories/ports';
import type { ApplicationRecord } from '../repositories/types';

/** Enfile les notifications client (e-mail + WhatsApp) traitées par le worker. */
export class NotificationService {
  constructor(private readonly queue: QueueRepository) {}

  async statusChanged(
    application: ApplicationRecord,
    status: ApplicationStatus,
    message?: string | null,
  ): Promise<void> {
    const label = STATUS_LABELS_FR[status];
    const lines = [`Votre dossier ${application.reference} : ${label}.`];
    if (message) lines.push(message);
    lines.push('Suivez votre dossier en ligne à tout moment.');
    await this.sendAll(`Visago – ${label}`, lines.join('\n'), application);
  }

  async clientMessage(application: ApplicationRecord, body: string): Promise<void> {
    await this.sendAll(
      `Message de votre conseiller – ${application.reference}`,
      body,
      application,
    );
  }

  private async sendAll(
    subject: string,
    body: string,
    application: ApplicationRecord,
  ): Promise<void> {
    const jobs: NotificationJob[] = [
      { channel: 'EMAIL', to: application.email, subject, body },
    ];
    if (application.phone) {
      jobs.push({ channel: 'WHATSAPP', to: application.phone, subject, body });
    }
    for (const job of jobs) {
      await this.queue.enqueueNotification(job);
    }
  }
}
