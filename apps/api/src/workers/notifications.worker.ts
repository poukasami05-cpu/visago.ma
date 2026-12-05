import type { NotificationJob } from '../repositories/ports';
import type { AppDeps } from '../types/deps';

/** Envoie une notification via l'adaptateur e-mail ou WhatsApp configuré. */
export async function processNotificationJob(
  deps: AppDeps,
  job: NotificationJob,
): Promise<void> {
  if (job.channel === 'EMAIL') {
    await deps.adapters.email.send({ to: job.to, subject: job.subject, text: job.body });
    return;
  }
  await deps.adapters.whatsapp.send({ to: job.to, body: job.body });
}
