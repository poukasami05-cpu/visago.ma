export interface AuthenticatedUser {
  readonly authId: string;
  readonly email: string;
}

export interface AuthRepository {
  getUserFromToken(token: string): Promise<AuthenticatedUser | null>;
}

export interface AiAnalysisJob {
  readonly applicationId: string;
}

export type NotificationChannel = 'EMAIL' | 'WHATSAPP';

export interface NotificationJob {
  readonly channel: NotificationChannel;
  readonly to: string;
  readonly subject: string;
  readonly body: string;
}

export interface QueueRepository {
  enqueueAiAnalysis(job: AiAnalysisJob): Promise<void>;
  enqueueNotification(job: NotificationJob): Promise<void>;
  close(): Promise<void>;
}

export interface EmailMessage {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
}

export interface EmailPort {
  send(message: EmailMessage): Promise<void>;
}

export interface WhatsAppMessage {
  readonly to: string;
  readonly body: string;
}

export interface WhatsAppPort {
  send(message: WhatsAppMessage): Promise<void>;
}
