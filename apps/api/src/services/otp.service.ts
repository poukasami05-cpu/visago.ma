import type { TrackingTokenResponse } from '@visago/shared-types';
import type { OtpInput, OtpRequestInput } from '@visago/validation';
import { AppError } from '../errors/app-error';
import { hmacSha256Hex, randomDigits, safeEqualString } from '../lib/crypto';
import type { OtpContactRateLimiter } from '../repositories/ports';
import type {
  ApplicationRepository,
  EmailPort,
  OtpRepository,
  WhatsAppPort,
} from '../repositories/ports';
import type { ApplicationRecord, OtpChallengeRecord } from '../repositories/types';
import type { ServiceContext } from '../types/context';
import type { AuditService } from './audit.service';
import type { TrackingTokenService } from './tracking-token.service';

interface OtpServiceDeps {
  readonly otp: OtpRepository;
  readonly contactRateLimiter: OtpContactRateLimiter;
  readonly applications: ApplicationRepository;
  readonly audit: AuditService;
  readonly email: EmailPort;
  readonly whatsapp: WhatsAppPort;
  readonly trackingTokens: TrackingTokenService;
  readonly clock: () => Date;
  readonly secret: string;
  readonly ttlSeconds: number;
  readonly maxAttempts: number;
  readonly cooldownSeconds: number;
}

function normalizePhone(value: string): string {
  return value.replace(/[\s.-]/g, '');
}

function invalidOtp(): AppError {
  return new AppError('INVALID_OTP', 401, 'Code invalide ou expiré.');
}

/** OTP à 6 chiffres, haché en HMAC, sans énumération de dossiers. */
export class OtpService {
  constructor(private readonly deps: OtpServiceDeps) {}

  async request(input: OtpRequestInput, context: ServiceContext): Promise<{ readonly sent: true }> {
    const application = await this.deps.applications.findByReference(input.reference);
    if (!application || !this.contactMatches(application, input)) return { sent: true };

    const now = this.deps.clock();
    const latest = await this.deps.otp.findLatestByReference(input.reference);
    const cooldownMs = this.deps.cooldownSeconds * 1000;
    if (latest && now.getTime() - latest.createdAt.getTime() < cooldownMs) {
      return { sent: true };
    }
    const channel = input.email ? 'EMAIL' : 'SMS';
    const contact = input.email?.trim().toLowerCase() ?? normalizePhone(input.phone ?? '');
    const contactHash = hmacSha256Hex(this.deps.secret, `otp-contact:${channel}:${contact}`);
    if (!(await this.deps.contactRateLimiter.allowSend(contactHash, now))) {
      return { sent: true };
    }

    await this.issue(application, input, now, context);
    return { sent: true };
  }

  async verify(input: OtpInput, context: ServiceContext): Promise<TrackingTokenResponse> {
    const now = this.deps.clock();
    const candidates = await this.deps.otp.listUnconsumedByReference(input.reference);
    const expected = hmacSha256Hex(this.deps.secret, `${input.reference}:${input.code}`);
    const match = candidates.find(
      (candidate) =>
        candidate.expiresAt.getTime() > now.getTime() &&
        candidate.attempts < this.deps.maxAttempts &&
        safeEqualString(candidate.codeHash, expected),
    );
    if (!match) {
      await this.penalize(candidates);
      throw invalidOtp();
    }

    await this.deps.otp.consume(match.id, now);
    const application = await this.deps.applications.findByReference(input.reference);
    if (!application) throw invalidOtp();

    const token = this.deps.trackingTokens.issue(application.reference, application.id);
    await this.deps.audit.record({
      action: 'OTP_VERIFIED',
      entityType: 'Application',
      entityId: application.id,
      applicationId: application.id,
      actorRole: 'CLIENT',
      metadata: { reference: application.reference },
      context,
    });
    return token;
  }

  private contactMatches(application: ApplicationRecord, input: OtpRequestInput): boolean {
    if (input.email && input.email.toLowerCase() === application.email.toLowerCase()) return true;
    if (input.phone && normalizePhone(input.phone) === normalizePhone(application.phone))
      return true;
    return false;
  }

  private async issue(
    application: ApplicationRecord,
    input: OtpRequestInput,
    now: Date,
    context: ServiceContext,
  ): Promise<void> {
    const reference = application.reference;
    const contact = (input.email ?? input.phone ?? '').toLowerCase();
    const code = randomDigits(6);
    const channel = input.email ? 'EMAIL' : 'SMS';
    await this.deps.otp.create({
      reference,
      applicationId: application.id,
      contactHash: hmacSha256Hex(this.deps.secret, `${reference}:${contact}`),
      codeHash: hmacSha256Hex(this.deps.secret, `${reference}:${code}`),
      channel,
      expiresAt: new Date(now.getTime() + this.deps.ttlSeconds * 1000),
      createdAt: now,
    });
    await this.deliver(channel, input, application, code);
    await this.deps.audit.record({
      action: 'OTP_SENT',
      entityType: 'Application',
      entityId: application.id,
      applicationId: application.id,
      actorRole: 'CLIENT',
      metadata: { channel },
      context,
    });
  }

  private async deliver(
    channel: 'EMAIL' | 'SMS',
    input: OtpRequestInput,
    application: ApplicationRecord,
    code: string,
  ): Promise<void> {
    const minutes = Math.max(1, Math.round(this.deps.ttlSeconds / 60));
    const text = `Votre code de suivi Visago est : ${code}. Il est valable ${minutes} minutes. Dossier ${application.reference}.`;
    if (channel === 'EMAIL' && input.email) {
      await this.deps.email.send({
        to: input.email,
        subject: `Code de suivi Visago – ${application.reference}`,
        text,
      });
    } else if (input.phone) {
      await this.deps.whatsapp.send({ to: input.phone, body: text });
    }
  }

  private async penalize(candidates: readonly OtpChallengeRecord[]): Promise<void> {
    const latest = candidates[0];
    if (!latest) return;
    const attempts = await this.deps.otp.incrementAttempts(latest.id);
    if (attempts >= this.deps.maxAttempts) {
      await this.deps.otp.consume(latest.id, this.deps.clock());
    }
  }
}
