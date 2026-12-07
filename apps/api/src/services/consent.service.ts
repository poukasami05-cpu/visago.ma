import { sha256Hex, hmacSha256Hex } from '../lib/crypto';
import { CONSENT_TEXT_FR, CONSENT_TEXT_VERSION } from '../content/consent';
import { notFound } from '../errors/app-error';
import type { ApplicationRepository, ConsentRepository } from '../repositories/ports';
import type { ServiceContext } from '../types/context';
import type { AuditService } from './audit.service';

interface ConsentServiceDeps {
  readonly applications: ApplicationRepository;
  readonly consents: ConsentRepository;
  readonly audit: AuditService;
  readonly clock: () => Date;
  readonly otpSecret: string;
}

export interface ConsentRecorded {
  readonly textVersion: string;
  readonly textHash: string;
  readonly acceptedAt: string;
}

/** Enregistre le consentement loi 09-08 (version + hash du texte, hash IP, user-agent). */
export class ConsentService {
  constructor(private readonly deps: ConsentServiceDeps) {}

  async record(
    applicationId: string,
    _input: { readonly accepted: true; readonly consentVersion: string },
    context: ServiceContext,
  ): Promise<ConsentRecorded> {
    const application = await this.deps.applications.findById(applicationId);
    if (!application) throw notFound('Dossier introuvable.');

    const now = this.deps.clock();
    const textVersion = CONSENT_TEXT_VERSION;
    const textHash = sha256Hex(`${textVersion}\n${CONSENT_TEXT_FR}`);
    const ipHash = context.ipHash ?? hmacSha256Hex(this.deps.otpSecret, 'unknown');

    await this.deps.consents.create({
      applicationId,
      textVersion,
      textHash,
      accepted: true,
      ipHash,
      userAgent: context.userAgent ?? null,
      acceptedAt: now,
    });
    await this.deps.audit.record({
      action: 'CONSENT_RECORDED',
      entityType: 'ConsentLog',
      entityId: applicationId,
      applicationId,
      actorRole: 'CLIENT',
      metadata: { textVersion, textHash },
      context,
    });

    return { textVersion, textHash, acceptedAt: now.toISOString() };
  }
}
