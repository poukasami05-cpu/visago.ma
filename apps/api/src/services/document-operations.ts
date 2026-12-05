import {
  DOCUMENT_SLOT_DEFINITIONS,
  MAX_FILE_SIZE_BYTES,
  REQUIRED_DOCUMENT_SLOTS,
  detectFileType,
  extensionForMime,
  isAcceptedMimeType,
  mimeForDetectedType,
  type AcceptedMimeType,
  type DocumentSlot,
  type SignedUploadTarget,
} from '@visago/shared-types';
import { AppError, conflict } from '../errors/app-error';
import { randomId } from '../lib/crypto';
import type { DocumentRepository, StorageRepository } from '../repositories/ports';
import type { DocumentRecord } from '../repositories/types';
import type { ServiceContext } from '../types/context';
import type { AuditService } from './audit.service';

export interface UploadOperationsDeps {
  readonly documents: DocumentRepository;
  readonly storage: StorageRepository;
  readonly audit: AuditService;
  readonly uploadUrlTtlSeconds: number;
}

export interface VerificationDeps {
  readonly documents: DocumentRepository;
  readonly storage: StorageRepository;
}

const USABLE_DOCUMENT_STATUSES = new Set(['UPLOADED', 'AI_CHECKED', 'ACCEPTED']);

function requiredMime(fileMime: string): AcceptedMimeType {
  if (!isAcceptedMimeType(fileMime)) {
    throw new AppError('INVALID_MIME_TYPE', 422, 'Format non accepté. Utilisez PDF, JPG ou PNG.');
  }
  return fileMime;
}

export function assertSlotCapacity(
  slot: DocumentSlot,
  incoming: number,
  existing: readonly DocumentRecord[],
): void {
  const definition = DOCUMENT_SLOT_DEFINITIONS[slot];
  const active = existing.filter(
    (document) =>
      document.slot === slot && document.status !== 'PURGED' && document.status !== 'REJECTED',
  ).length;
  if (active + incoming > definition.maxFiles) {
    throw conflict(
      'SLOT_LIMIT_REACHED',
      `Trop de fichiers pour ${definition.label} (maximum ${definition.maxFiles}).`,
    );
  }
}

export async function createUploadTarget(
  deps: UploadOperationsDeps,
  applicationId: string,
  slot: DocumentSlot,
  file: { fileName: string; mimeType: string; sizeBytes: number },
  context: ServiceContext,
): Promise<SignedUploadTarget> {
  const mime = requiredMime(file.mimeType);
  const documentId = randomId();
  const storagePath = `applications/${applicationId}/${slot}/${documentId}${extensionForMime(mime)}`;
  await deps.documents.create({
    id: documentId,
    applicationId,
    slot,
    storagePath,
    fileName: file.fileName,
    mimeType: mime,
    sizeBytes: file.sizeBytes,
  });
  const signed = await deps.storage.createSignedUploadUrl(
    storagePath,
    deps.uploadUrlTtlSeconds,
  );
  await deps.audit.record({
    action: 'DOCUMENT_UPLOAD_URL_ISSUED',
    entityType: 'Application',
    entityId: applicationId,
    applicationId,
    actorRole: 'CLIENT',
    metadata: { slot, fileName: file.fileName },
    context,
  });
  return {
    docId: documentId,
    slot,
    storagePath,
    uploadUrl: signed.url,
    token: signed.token,
    expiresAt: signed.expiresAt.toISOString(),
  };
}

export async function readVerifiedBytes(
  deps: VerificationDeps,
  document: DocumentRecord,
): Promise<Uint8Array> {
  const exists = await deps.storage.exists(document.storagePath);
  if (!exists) {
    throw conflict('DOCUMENT_NOT_UPLOADED', 'Le fichier n’a pas encore été téléversé.');
  }
  const bytes = await deps.storage.download(document.storagePath);
  if (bytes.byteLength > MAX_FILE_SIZE_BYTES) {
    await rejectDocument(deps.documents, document.id);
    throw new AppError('FILE_TOO_LARGE', 422, 'Fichier trop volumineux (5 Mo maximum).');
  }
  const detected = detectFileType(bytes);
  if (!detected || mimeForDetectedType(detected) !== document.mimeType) {
    await rejectDocument(deps.documents, document.id);
    throw new AppError(
      'INVALID_FILE_TYPE',
      422,
      'Le fichier ne correspond pas au format annoncé (PDF, JPG, PNG).',
    );
  }
  return bytes;
}

async function rejectDocument(documents: DocumentRepository, documentId: string): Promise<void> {
  await documents.update(documentId, { status: 'REJECTED', aiVerdict: null });
}

export function allRequiredPresent(documents: readonly DocumentRecord[]): boolean {
  return REQUIRED_DOCUMENT_SLOTS.every((slot) =>
    documents.some((item) => item.slot === slot && USABLE_DOCUMENT_STATUSES.has(item.status)),
  );
}
