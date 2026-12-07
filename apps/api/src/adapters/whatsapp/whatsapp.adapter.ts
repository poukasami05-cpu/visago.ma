import type { AppConfig } from '../../config/env';
import type { WhatsAppPort } from '../../repositories/ports';
import { AppError } from '../../errors/app-error';

class ConsoleWhatsAppAdapter implements WhatsAppPort {
  async send(message: { to: string; body: string }): Promise<void> {
    console.warn(`[whatsapp:console] to=${message.to} body=${JSON.stringify(message.body)}`);
  }
}

class CloudWhatsAppAdapter implements WhatsAppPort {
  constructor(
    private readonly phoneNumberId: string,
    private readonly accessToken: string,
  ) {}

  async send(message: { to: string; body: string }): Promise<void> {
    const response = await fetch(
      `https://graph.facebook.com/v20.0/${this.phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: message.to,
          type: 'text',
          text: { body: message.body },
        }),
      },
    );
    if (!response.ok) {
      throw new AppError('WHATSAPP_ERROR', 502, 'L’envoi WhatsApp a échoué.');
    }
  }
}

function buildWhatsAppAdapter(config: AppConfig['whatsapp']): WhatsAppPort {
  if (config.provider === 'cloud' && config.phoneNumberId && config.accessToken) {
    return new CloudWhatsAppAdapter(config.phoneNumberId, config.accessToken);
  }
  return new ConsoleWhatsAppAdapter();
}

export { buildWhatsAppAdapter, CloudWhatsAppAdapter, ConsoleWhatsAppAdapter };
