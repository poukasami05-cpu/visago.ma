import { beforeEach, describe, expect, it } from 'vitest';
import { createMockClient } from '../mock/client';
import { mockStore } from '../mock/store';

const client = createMockClient();

describe('preview API client', () => {
  beforeEach(() => {
    mockStore.applications.clear();
    mockStore.references.clear();
    mockStore.seeded = false;
  });

  it('creates a validated dossier and requires its OTP for tracking', async () => {
    const created = await client.createApplication({
      packId: 'premium',
      locale: 'fr',
      applicant: {
        firstName: 'Samira',
        lastName: 'Amrani',
        email: 'samira@example.ma',
        phone: '0612345678',
        birthDate: '1990-01-01',
        nationality: 'MA',
      },
    });

    expect(created.reference).toMatch(/^VSG-\d{2}-[A-HJ-NP-Z2-9]{4}$/);
    await expect(client.getTracking(created.reference, 'wrong-token')).rejects.toThrow();

    const otp = await client.requestTrackingOtp({
      reference: created.reference,
      email: 'samira@example.ma',
    });
    expect(otp.accepted).toBe(true);
    expect(otp.devCode).toMatch(/^\d{6}$/);

    const session = await client.verifyTrackingOtp({
      reference: created.reference,
      code: otp.devCode ?? '',
    });
    const record = await client.getTracking(created.reference, session.token);

    expect(record.reference).toBe(created.reference);
    expect(record.packId).toBe('premium');
    expect(record.status).toBe('SUBMITTED');
    expect(record.documents).toHaveLength(5);
  });

  it('rejects invalid applicant data with the shared schema', async () => {
    await expect(
      client.createApplication({
        packId: 'gold',
        locale: 'fr',
        applicant: {
          firstName: '',
          lastName: 'Amrani',
          email: 'incorrect',
          phone: '123',
        },
      }),
    ).rejects.toThrow();
  });
});
