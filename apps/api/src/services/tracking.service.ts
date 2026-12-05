import {
  normalizeReference,
  type TrackingSummary,
} from '@visago/shared-types';
import { forbidden, notFound } from '../errors/app-error';
import type {
  AiReportRepository,
  ApplicationRepository,
  DocumentRepository,
  NoteRepository,
  StatusEventRepository,
} from '../repositories/ports';
import type { TrackingTokenService } from './tracking-token.service';

interface TrackingServiceDeps {
  readonly applications: ApplicationRepository;
  readonly documents: DocumentRepository;
  readonly statusEvents: StatusEventRepository;
  readonly notes: NoteRepository;
  readonly aiReports: AiReportRepository;
  readonly trackingTokens: TrackingTokenService;
}

/** Vue client sécurisée d'un dossier : nécessite un jeton de suivi valide. */
export class TrackingService {
  constructor(private readonly deps: TrackingServiceDeps) {}

  async get(reference: string, token: string): Promise<TrackingSummary> {
    const payload = this.deps.trackingTokens.verify(token);
    const normalized = normalizeReference(reference);
    if (payload.reference !== normalized) {
      throw forbidden('Ce jeton ne correspond pas à ce dossier.');
    }

    const application = await this.deps.applications.findByReference(normalized);
    if (!application) throw notFound('Dossier introuvable.');

    const [documents, events, report, notes] = await Promise.all([
      this.deps.documents.listByApplication(application.id),
      this.deps.statusEvents.listByApplication(application.id),
      this.deps.aiReports.findLatestByApplication(application.id),
      this.deps.notes.listByApplication(application.id),
    ]);

    return {
      reference: application.reference,
      packId: application.packId,
      status: application.status,
      applicantFirstName: application.firstName,
      createdAt: application.createdAt.toISOString(),
      updatedAt: application.updatedAt.toISOString(),
      documents: documents.map((document) => ({
        id: document.id,
        slot: document.slot,
        status: document.status,
        fileName: document.fileName,
        mimeType: document.mimeType,
        sizeBytes: document.sizeBytes,
        uploadedAt: document.uploadedAt?.toISOString() ?? null,
        viewAvailable: false,
      })),
      timeline: events.map((event) => ({
        id: event.id,
        fromStatus: event.fromStatus,
        toStatus: event.toStatus,
        reason: event.reason,
        automatic: event.automatic,
        createdAt: event.createdAt.toISOString(),
      })),
      aiSummary: report
        ? {
            verdict: report.overallVerdict,
            summary: report.summary,
            reasons: report.documents.flatMap((finding) => finding.reasons).slice(0, 12),
            generatedAt: report.generatedAt.toISOString(),
          }
        : null,
      advisorMessages: notes
        .filter((note) => note.visibility === 'CLIENT')
        .map((note) => ({
          id: note.id,
          body: note.body,
          authorRole: 'ADVISOR',
          createdAt: note.createdAt.toISOString(),
        })),
    };
  }
}
