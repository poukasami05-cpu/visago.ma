import { parseLoginIdentifier } from '../../auth/identifier';
import { createApiClient } from '../api';

const emailIdentifier = parseLoginIdentifier('sana@example.ma');

if (!emailIdentifier.success) {
  throw new Error('Test email identifier must be valid.');
}

describe('mock API OTP behavior', () => {
  it('rejects expired OTPs', async () => {
    const client = createApiClient({
      mode: 'mock',
      isProduction: false,
      otpDelayMs: 0,
      otpLifetimeMs: 0,
    });
    const challenge = await client.requestOtp(emailIdentifier.data);

    await expect(client.verifyOtp(challenge, challenge.devCode ?? '')).rejects.toMatchObject({
      code: 'OTP_EXPIRED',
    });
  });

  it('blocks verification after the maximum number of incorrect attempts', async () => {
    const client = createApiClient({
      mode: 'mock',
      isProduction: false,
      otpDelayMs: 0,
      otpMaxAttempts: 1,
    });
    const challenge = await client.requestOtp(emailIdentifier.data);
    const wrongCode = challenge.devCode === '000000' ? '111111' : '000000';

    await expect(client.verifyOtp(challenge, wrongCode)).rejects.toMatchObject({
      code: 'OTP_MAX_ATTEMPTS',
    });
    await expect(client.verifyOtp(challenge, challenge.devCode ?? '')).rejects.toMatchObject({
      code: 'OTP_MAX_ATTEMPTS',
    });
  });

  it('does not expose a preview code in production', async () => {
    const client = createApiClient({
      mode: 'mock',
      isProduction: true,
      allowPreview: true,
      otpDelayMs: 0,
    });

    const challenge = await client.requestOtp(emailIdentifier.data);

    expect(challenge.devCode).toBeUndefined();
  });

  it('reports the unsupported identifier-only HTTP flow clearly', async () => {
    const client = createApiClient({ mode: 'http', apiUrl: 'https://api.example.ma' });

    await expect(client.requestOtp(emailIdentifier.data)).rejects.toMatchObject({
      code: 'HTTP_AUTH_UNSUPPORTED',
    });
  });
});
