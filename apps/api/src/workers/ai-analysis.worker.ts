import type { AiAnalysisJob } from '../repositories/ports';
import { hmacSha256Hex } from '../lib/crypto';
import type { AppDeps } from '../types/deps';

function isoDate(value: Date | null): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

/** Construit et signe (HMAC) l'appel à l'agent IA avec des URLs signées TTL 300 s. */
export async function processAiAnalysisJob(
  deps: AppDeps,
  job: AiAnalysisJob,
): Promise<void> {
  const application = await deps.repositories.applications.findById(job.applicationId);
  if (!application) throw new Error(`Dossier introuvable : ${job.applicationId}`);

  const documents = (await deps.repositories.documents.listByApplication(application.id)).filter(
    (document) => document.status === 'UPLOADED' || document.status === 'AI_CHECKED',
  );
  const documentsPayload = await Promise.all(
    documents.map(async (document) => {
      const signed = await deps.repositories.storage.createSignedUrl(document.storagePath, 300);
      return {
        documentId: document.id,
        slot: document.slot,
        fileName: document.fileName,
        mimeType: document.mimeType,
        sizeBytes: document.sizeBytes,
        downloadUrl: signed.url,
      };
    }),
  );

  const rawBody = JSON.stringify({
    applicationId: application.id,
    reference: application.reference,
    locale: application.locale,
    applicant: {
      firstName: application.firstName,
      lastName: application.lastName,
      birthDate: isoDate(application.birthDate),
      nationality: application.nationality,
      plannedReturnDate: isoDate(application.plannedReturnDate),
    },
    documents: documentsPayload,
  });
  const timestamp = String(Math.floor(deps.clock().getTime() / 1000));
  const signature = hmacSha256Hex(deps.config.ai.webhookSecret, `${timestamp}.${rawBody}`);
  const endpoint = `${deps.config.ai.agentUrl.replace(/\/$/, '')}/v1/analyze`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-visago-signature': signature,
      'x-visago-timestamp': timestamp,
    },
    body: rawBody,
    signal: AbortSignal.timeout(deps.config.ai.timeoutMs),
  });
  if (!response.ok) {
    throw new Error(`L'agent IA a répondu ${response.status}.`);
  }
}
