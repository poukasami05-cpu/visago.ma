import { OTP_CONTACT_RATE_LIMIT } from '../../config/otp-contact-rate-limit';
import type {
  AuthRepository,
  AuthenticatedUser,
  EmailMessage,
  EmailPort,
  NotificationJob,
  OtpContactRateLimiter,
  QueueRepository,
  SignedUpload,
  StorageRepository,
  WhatsAppMessage,
  WhatsAppPort,
} from '../../repositories/ports';

export class InMemoryOtpContactRateLimiter implements OtpContactRateLimiter {
  private readonly sendsByContact = new Map<string, number[]>();

  async allowSend(contactHash: string, now: Date): Promise<boolean> {
    const nowMs = now.getTime();
    const existing = this.sendsByContact.get(contactHash) ?? [];
    const retained = existing.filter(
      (sentAt) => sentAt > nowMs - OTP_CONTACT_RATE_LIMIT.oneDayMs && sentAt <= nowMs,
    );
    const recentSends = retained.filter(
      (sentAt) => sentAt > nowMs - OTP_CONTACT_RATE_LIMIT.fifteenMinutesMs,
    );

    this.sendsByContact.set(contactHash, retained);
    if (
      recentSends.length >= OTP_CONTACT_RATE_LIMIT.fifteenMinutesMax ||
      retained.length >= OTP_CONTACT_RATE_LIMIT.oneDayMax
    ) {
      return false;
    }

    retained.push(nowMs);
    return true;
  }
}

export class FakeStorageRepository implements StorageRepository {
  readonly objects = new Map<string, Uint8Array>();
  readonly issuedUploadPaths: string[] = [];
  readonly issuedViewPaths: string[] = [];

  put(path: string, bytes: Uint8Array): void {
    this.objects.set(path, bytes);
  }

  async createSignedUploadUrl(path: string, ttlSeconds: number): Promise<SignedUpload> {
    this.issuedUploadPaths.push(path);
    return {
      url: `https://storage.test/upload/${encodeURIComponent(path)}`,
      token: 'fake-upload-token',
      expiresAt: new Date(Date.now() + ttlSeconds * 1000),
    };
  }

  async createSignedUrl(path: string, ttlSeconds: number): Promise<SignedUpload> {
    this.issuedViewPaths.push(path);
    return {
      url: `https://storage.test/view/${encodeURIComponent(path)}`,
      token: '',
      expiresAt: new Date(Date.now() + ttlSeconds * 1000),
    };
  }

  async exists(path: string): Promise<boolean> {
    return this.objects.has(path);
  }

  async download(path: string): Promise<Uint8Array> {
    const bytes = this.objects.get(path);
    if (!bytes) throw new Error(`Objet absent : ${path}`);
    return bytes;
  }
}

export class FakeAuthRepository implements AuthRepository {
  private readonly tokens = new Map<string, AuthenticatedUser>();

  register(token: string, user: AuthenticatedUser): void {
    this.tokens.set(token, user);
  }

  async getUserFromToken(token: string): Promise<AuthenticatedUser | null> {
    return this.tokens.get(token) ?? null;
  }
}

export class FakeEmailPort implements EmailPort {
  readonly sent: EmailMessage[] = [];

  async send(message: EmailMessage): Promise<void> {
    this.sent.push(message);
  }
}

export class FakeWhatsAppPort implements WhatsAppPort {
  readonly sent: WhatsAppMessage[] = [];

  async send(message: WhatsAppMessage): Promise<void> {
    this.sent.push(message);
  }
}

export class FakeQueueRepository implements QueueRepository {
  readonly aiJobs: { applicationId: string }[] = [];
  readonly notifications: NotificationJob[] = [];
  closed = false;

  async enqueueAiAnalysis(job: { applicationId: string }): Promise<void> {
    this.aiJobs.push(job);
  }

  async enqueueNotification(job: NotificationJob): Promise<void> {
    this.notifications.push(job);
  }

  async close(): Promise<void> {
    this.closed = true;
  }
}
