import type { StatusUpdateInput } from '@visago/shared-types';
import { notFound } from '../errors/app-error';
import type {
  ApplicationRepository,
  DocumentRepository,
  NoteRepository,
  PaymentRepository,
  StorageRepository,
} from '../repositories/ports';
import type { UserRecord } from '../repositories/types';
import type { NoteInput, PaymentInput } from '../schemas/admin.schema';
import type { ServiceContext } from '../types/context';
import { loadScopedApplication } from './admin-scope';
import type { AuditService } from './audit.service';
import type { NotificationService } from './notification.service';
import type { StatusService } from './status.service';

interface AdminActionsDeps {
  readonly config: { readonly supabase: { readonly viewUrlTtlSeconds: number } };
  readonly applications: ApplicationRepository;
  readonly documents: DocumentRepository;
  readonly notes: NoteRepository;
  readonly payments: PaymentRepository;
  readonly storage: StorageRepository;
  readonly status: StatusService;
  readonly notifications: NotificationService;
  readonly audit: AuditService;
  readonly clock: () => Date;
}

/** Actions de gestion back-office : lecture document, changement de statut, notes, paiements. */
export class AdminActionsService {
  constructor(private readonly deps: AdminActionsDeps) {}

  async getDocumentViewUrl(
    user: UserRecord,
    documentId: string,
    context: ServiceContext,
  ): Promise<{ readonly url: string; readonly expiresAt: string }> {
    const document = await this.deps.documents.findById(documentId);
    if (!document) throw notFound('Document introuvable.');
    await loadScopedApplication(this.deps.applications, user, document.applicationId);
    const signed = await this.deps.storage.createSignedUrl(
      document.storagePath,
      this.deps.config.supabase.viewUrlTtlSeconds,
    );
    await this.deps.audit.record({
      action: 'DOCUMENT_VIEWED',
      entityType: 'Document',
      entityId: document.id,
      applicationId: document.applicationId,
      actorId: user.id,
      actorRole: user.role,
      metadata: { slot: document.slot },
      context,
    });
    return { url: signed.url, expiresAt: signed.expiresAt.toISOString() };
  }

  async updateStatus(
    user: UserRecord,
    applicationId: string,
    input: StatusUpdateInput,
    context: ServiceContext,
  ) {
    await loadScopedApplication(this.deps.applications, user, applicationId);
    return this.deps.status.transition(applicationId, input.to, {
      automatic: false,
      actorRole: user.role,
      reason: input.reason ?? null,
      messageToClient: input.messageToClient ?? null,
      context: { ...context, actorId: user.id, actorRole: user.role },
    });
  }

  async addNote(
    user: UserRecord,
    applicationId: string,
    input: NoteInput,
    context: ServiceContext,
  ) {
    const application = await loadScopedApplication(this.deps.applications, user, applicationId);
    const note = await this.deps.notes.create({
      applicationId,
      authorId: user.id,
      body: input.body,
      visibility: input.visibility,
      createdAt: this.deps.clock(),
    });
    await this.deps.audit.record({
      action: 'NOTE_ADDED',
      entityType: 'Application',
      entityId: applicationId,
      applicationId,
      actorId: user.id,
      actorRole: user.role,
      metadata: { visibility: input.visibility },
      context,
    });
    if (input.visibility === 'CLIENT') {
      await this.deps.notifications.clientMessage(application, input.body);
    }
    return note;
  }

  async recordPayment(
    user: UserRecord,
    applicationId: string,
    input: PaymentInput,
    context: ServiceContext,
  ) {
    const application = await loadScopedApplication(this.deps.applications, user, applicationId);
    const payment = await this.deps.payments.create({
      applicationId,
      method: input.method,
      amountMad: input.amountMad,
      status: input.status,
      reference: input.reference ?? null,
      note: input.note ?? null,
      recordedById: user.id,
      recordedAt: this.deps.clock(),
    });
    await this.deps.audit.record({
      action: 'PAYMENT_RECORDED',
      entityType: 'Payment',
      entityId: payment.id,
      applicationId: application.id,
      actorId: user.id,
      actorRole: user.role,
      metadata: { method: input.method, status: input.status },
      context,
    });
    return payment;
  }
}
