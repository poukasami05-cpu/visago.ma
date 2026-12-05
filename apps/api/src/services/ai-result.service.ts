import type { ApplicationStatus } from '@visago/shared-types';
import { AppError, badRequest, notFound, unauthorized } from '../errors/app-error';
import { hmacSha256Hex, safeEqualHex } from '../lib/crypto';
import { maskFullName, maskSensitiveNumber } from '../lib/mask';
import { parseWith } from '../errors/validation';
import type {
  AiReportRepository,
  ApplicationRepository,
  DocumentRepository,
} from '../repositories/ports';
import type { AiDocumentFindingRecord, AiReportRecord } from '../repositories/types';
import {
  aiResultSchema,
  type AiFindingInput,
  type AiResultInput,
} from '../schemas/ai-result.schema';
import type { ServiceContext } from '../types/context';
import type { AuditService } from './audit.service';
import type { StatusService } from './status.service';

interface AiResultServiceDeps {
  readonly applications: ApplicationRepository;
  readonly documents: DocumentRepository;
  readonly aiReports: AiReportRepository;
  readonly status: StatusService;
  readonly audit: AuditService;
  readonly clock: () => Date;
  readonly webhookSecret: string;
  readonly replayWindowSeconds?: number;
}

export interface AiResultOutcome {
  readonly received: true;
  readonly statusChanged: boolean;
  readonly status: ApplicationStatus;
}

const DEFAULT_REPLAY_WINDOW_SECONDS = 300;

/** Webhook IA signé (HMAC + fenêtre anti-rejeu) : rapport Mongo, verdicts docs, transition. */
export class AiResultService {
  constructor(private readonly deps: AiResultServiceDeps) {}

  async handle(
    rawBody: string,
    signature: string | undefined,
    timestamp: string | undefined,
    context: ServiceContext = {},
  ): Promise<AiResultOutcome> {
    const now = this.deps.clock();
    this.verifySignature(rawBody, signature, timestamp, now);
    const payload = this.parsePayload(rawBody);

    const application = await this.deps.applications.findById(payload.applicationId);
    if (!application) throw notFound('Dossier introuvable.');
    if (application.reference !== payload.reference) {
      throw badRequest('APPLICATION_MISMATCH', 'La référence ne correspond pas au dossier.');
    }

    const report = this.buildReport(payload, now);
    await this.deps.aiReports.save(report);
    await this.applyFindings(payload, application.id);
    await this.deps.audit.record({
      action: 'AI_REPORT_RECEIVED',
      entityType: 'Application',
      entityId: application.id,
      applicationId: application.id,
      actorRole: 'SYSTEM',
      metadata: {
        provider: report.provider,
        overallVerdict: report.overallVerdict,
        documentCount: report.documents.length,
      },
      context,
    });

    const statusChanged = application.status === 'AI_REVIEWING';
    if (statusChanged) {
      await this.deps.status.transition(application.id, 'ADVISOR_REVIEW', {
        automatic: true,
        actorRole: null,
        reason: 'Rapport de pré-contrôle IA reçu.',
        context,
      });
    }
    return {
      received: true,
      statusChanged,
      status: statusChanged ? 'ADVISOR_REVIEW' : application.status,
    };
  }

  private verifySignature(
    rawBody: string,
    signature: string | undefined,
    timestamp: string | undefined,
    now: Date,
  ): void {
    if (!signature || !timestamp) throw unauthorized('Signature du webhook manquante.');
    const seconds = Number.parseInt(timestamp, 10);
    if (!Number.isFinite(seconds)) throw unauthorized('Horodatage du webhook invalide.');
    const nowSeconds = Math.floor(now.getTime() / 1000);
    const window = this.deps.replayWindowSeconds ?? DEFAULT_REPLAY_WINDOW_SECONDS;
    if (Math.abs(nowSeconds - seconds) > window) {
      throw new AppError('REPLAY_WINDOW_EXPIRED', 401, 'Webhook expiré (fenêtre anti-rejeu).');
    }
    const expected = hmacSha256Hex(this.deps.webhookSecret, `${timestamp}.${rawBody}`);
    if (!safeEqualHex(expected, signature.toLowerCase())) {
      throw unauthorized('Signature du webhook invalide.');
    }
  }

  private parsePayload(rawBody: string): AiResultInput {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawBody);
    } catch {
      throw badRequest('INVALID_AI_PAYLOAD', 'Le corps du webhook n’est pas un JSON valide.');
    }
    return parseWith(aiResultSchema, parsed);
  }

  private buildReport(payload: AiResultInput, now: Date): AiReportRecord {
    const generated = payload.generatedAt ? new Date(payload.generatedAt) : now;
    return {
      applicationId: payload.applicationId,
      reference: payload.reference,
      provider: payload.provider,
      model: payload.model ?? null,
      documents: payload.documents.map((finding) => this.toFinding(finding)),
      overallVerdict: payload.overallVerdict,
      summary: payload.summary,
      generatedAt: Number.isNaN(generated.getTime()) ? now : generated,
      createdAt: now,
    };
  }

  private toFinding(finding: AiFindingInput): AiDocumentFindingRecord {
    return {
      documentId: finding.documentId,
      slot: finding.slot,
      verdict: finding.verdict,
      confidence: finding.confidence,
      reasons: finding.reasons,
      quality: {
        blurScore: finding.quality?.blurScore ?? null,
        resolution: finding.quality?.resolution ?? null,
        glareScore: finding.quality?.glareScore ?? null,
      },
      extracted: {
        fullNameMasked: maskFullName(finding.extracted?.fullNameMasked),
        documentNumberMasked: maskSensitiveNumber(finding.extracted?.documentNumberMasked),
        expiryDate: finding.extracted?.expiryDate ?? null,
        mrzValid: finding.extracted?.mrzValid ?? null,
      },
    };
  }

  private async applyFindings(payload: AiResultInput, applicationId: string): Promise<void> {
    for (const finding of payload.documents) {
      const document = await this.deps.documents.findById(finding.documentId);
      if (!document || document.applicationId !== applicationId) continue;
      await this.deps.documents.update(document.id, {
        aiVerdict: finding.verdict,
        status: 'AI_CHECKED',
      });
    }
  }
}
