import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import type { AppConfig } from '../../config/env';
import type { EmailPort } from '../../repositories/ports';

class ConsoleEmailAdapter implements EmailPort {
  async send(message: { to: string; subject: string; text: string }): Promise<void> {
    console.warn(`[email:console] to=${message.to} subject=${JSON.stringify(message.subject)}`);
  }
}

class SmtpEmailAdapter implements EmailPort {
  private readonly transport: Transporter;

  constructor(
    private readonly from: string,
    config: AppConfig['email']['smtp'],
  ) {
    this.transport = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      auth: config.user ? { user: config.user, pass: config.password } : undefined,
    });
  }

  async send(message: { to: string; subject: string; text: string }): Promise<void> {
    await this.transport.sendMail({
      from: this.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
    });
  }
}

class ResendEmailAdapter implements EmailPort {
  constructor(
    private readonly from: string,
    private readonly apiKey: string,
  ) {}

  async send(message: { to: string; subject: string; text: string }): Promise<void> {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        from: this.from,
        to: message.to,
        subject: message.subject,
        text: message.text,
      }),
    });
    if (!response.ok) {
      throw new Error(`Resend a refusé l’envoi (${response.status}).`);
    }
  }
}

function buildEmailAdapter(config: AppConfig['email']): EmailPort {
  if (config.provider === 'smtp' && config.smtp.host) {
    return new SmtpEmailAdapter(config.from, config.smtp);
  }
  if (config.provider === 'resend' && config.resendApiKey) {
    return new ResendEmailAdapter(config.from, config.resendApiKey);
  }
  return new ConsoleEmailAdapter();
}

export { buildEmailAdapter, ConsoleEmailAdapter, ResendEmailAdapter, SmtpEmailAdapter };
