import type {
  ApplicationStatus,
  SignedUploadTarget,
  UploadUrlsResponse,
} from '@visago/shared-types';
import type { UploadRequestInput } from '@visago/validation';
import { AppError, conflict, notFound } from '../errors/app-error';
import type {
  ApplicationRepository,
  ConsentRepository,
  DocumentRepository,
  QueueRepository,
  StorageRepository,
} from '../repositories/ports';
import type { DocumentRecord } from '../repositories/types';
import type { ServiceContext } from '../types/context';
import type { AuditService } from './audit.service';
import {
  allRequiredPresent,
  assertSlotCapacity,
  createUploadTarget,
  readVerifiedBytes,
} from './document-operations';
import type { StatusService } from './status.service';

interface DocumentServiceDeps {
  readonly applications: ApplicationRepository;
  readonly documents: DocumentRepository;
  readonly consents: ConsentRepository;
  readonly storage: StorageRepository;
  readonly queue: QueueRepository;
  readonly status: StatusService;
  readonly audit: AuditService;
  readonly clock: () => Date;
  readonly uploadUrlTtlSeconds: number;
}

export interface CompleteUploadResult {
  readonly document: DocumentRecord;
  readonly applicationStatus: ApplicationStatus;
  readonly analysisQueued: boolean;
}

/** Gère les URLs signées d'upload, la vérification magic-bytes et le passage en revue IA. */
export class DocumentService {
  constructor(private readonly deps: DocumentServiceDeps) {}

  async requestUploadUrls(
    applicationId: string,
    input: UploadRequestInput,
    context: ServiceContext,
    options: { readonly requireAction?: boolean } = {},
  ): Promise<UploadUrlsResponse> {
    const application = await this.deps.applications.findById(applicationId);
    if (!application) throw notFound('Dossier introuvable.');
    if (options.requireAction && application.status !== 'ACTION_REQUIRED') {
      throw conflict('ACTION_NOT_ALLOWED', 'Ce dossier n’attend pas de nouveaux documents.');
    }

    const consent = await this.deps.consents.findLatestByApplication(applicationId);
    if (!consent) {
      throw new AppError(
        'CONSENT_REQUIRED',
        403,
        'Le consentement loi 09-08 doit être enregistré avant tout dépôt de document.',
      );
    }

    const existing = await this.deps.documents.listByApplication(applicationId);
    assertSlotCapacity(input.slot, input.files.length, existing);

    const uploads: SignedUploadTarget[] = [];
    for (const file of input.files) {
      uploads.push(
        await createUploadTarget(this.deps, applicationId, input.slot, file, context),
      );
    }
    return { uploads };
  }

  async completeUpload(
    applicationId: string,
    documentId: string,
    context: ServiceContext,
  ): Promise<CompleteUploadResult> {
    const application = await this.deps.applications.findById(applicationId);
    if (!application) throw notFound('Dossier introuvable.');
    const document = await this.deps.documents.findById(documentId);
    if (!document || document.applicationId !== applicationId) {
      throw notFound('Document introuvable.');
    }

    const bytes = await readVerifiedBytes(this.deps, document);
    const now = this.deps.clock();
    const updated = await this.deps.documents.update(document.id, {
      status: 'UPLOADED',
      uploadedAt: now,
      sizeBytes: bytes.byteLength,
      checksum: null,
    });
    await this.deps.audit.record({
      action: 'DOCUMENT_UPLOADED',
      entityType: 'Document',
      entityId: document.id,
      applicationId,
      actorRole: 'CLIENT',
      metadata: { slot: document.slot, sizeBytes: bytes.byteLength },
      context,
    });

    return this.advanceIfReady(applicationId, updated, context);
  }

  private async advanceIfReady(
    applicationId: string,
    document: DocumentRecord,
    context: ServiceContext,
  ): Promise<CompleteUploadResult> {
    const application = await this.deps.applications.findById(applicationId);
    if (!application) throw notFound('Dossier introuvable.');
    const documents = await this.deps.documents.listByApplication(applicationId);
    if (!allRequiredPresent(documents)) {
      return { document, applicationStatus: application.status, analysisQueued: false };
    }
    if (application.status === 'SUBMITTED') {
      await this.deps.status.transition(applicationId, 'AI_REVIEWING', {
        automatic: true,
        actorRole: null,
        reason: 'Tous les documents requis ont été téléversés.',
        context,
      });
      await this.deps.queue.enqueueAiAnalysis({ applicationId });
      return { document, applicationStatus: 'AI_REVIEWING', analysisQueued: true };
    }
    if (application.status === 'ACTION_REQUIRED') {
      await this.deps.status.transition(applicationId, 'ADVISOR_REVIEW', {
        automatic: true,
        actorRole: null,
        reason: 'Documents complémentaires reçus.',
        context,
      });
      return { document, applicationStatus: 'ADVISOR_REVIEW', analysisQueued: false };
    }
    return { document, applicationStatus: application.status, analysisQueued: false };
  }
}
