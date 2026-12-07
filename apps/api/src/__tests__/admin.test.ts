import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { UserRecord } from '../repositories/types';
import { createHarness, type TestHarness } from './support/harness';
import {
  consentViaApi,
  createApplicationViaApi,
  uploadViaApi,
  type CreatedApplication,
} from './support/api';

let harness: TestHarness;

beforeEach(async () => {
  harness = await createHarness();
});

afterEach(async () => {
  await harness.app.close();
});

function addUser(user: UserRecord, token: string): void {
  harness.fakes.users.items.push(user);
  harness.fakes.auth.register(token, { authId: user.authId ?? user.id, email: user.email });
}

function advisor(id: string, email: string): UserRecord {
  return {
    id,
    authId: `auth-${id}`,
    email,
    phone: null,
    fullName: `Conseiller ${id}`,
    role: 'ADVISOR',
  };
}

function authHeader(token: string) {
  return { authorization: `Bearer ${token}` };
}

async function seedTwoApplications(): Promise<[CreatedApplication, CreatedApplication]> {
  const first = await createApplicationViaApi(harness);
  const second = await createApplicationViaApi(harness);
  harness.fakes.applications.assignAdvisor(first.id, 'adv-a');
  harness.fakes.applications.assignAdvisor(second.id, 'adv-b');
  return [first, second];
}

describe('portée conseiller / admin', () => {
  it('un conseiller ne voit et n’ouvre que les dossiers assignés', async () => {
    const [first, second] = await seedTwoApplications();
    addUser(advisor('adv-a', 'a@visago.test'), 'token-a');
    addUser(advisor('adv-b', 'b@visago.test'), 'token-b');
    addUser(
      {
        id: 'admin-1',
        authId: 'auth-admin',
        email: 'admin@visago.test',
        phone: null,
        fullName: 'Admin',
        role: 'ADMIN',
      },
      'token-admin',
    );

    const list = await harness.app.inject({
      method: 'GET',
      url: '/v1/admin/applications',
      headers: authHeader('token-a'),
    });
    expect(list.statusCode).toBe(200);
    const items = list.json<{ items: { id: string }[] }>().items;
    expect(items.map((item) => item.id)).toEqual([first.id]);

    const forbiddenDetail = await harness.app.inject({
      method: 'GET',
      url: `/v1/admin/applications/${second.id}`,
      headers: authHeader('token-a'),
    });
    expect(forbiddenDetail.statusCode).toBe(403);

    const allowedDetail = await harness.app.inject({
      method: 'GET',
      url: `/v1/admin/applications/${first.id}`,
      headers: authHeader('token-a'),
    });
    expect(allowedDetail.statusCode).toBe(200);

    const adminList = await harness.app.inject({
      method: 'GET',
      url: '/v1/admin/applications',
      headers: authHeader('token-admin'),
    });
    expect(adminList.json<{ items: unknown[] }>().items).toHaveLength(2);
  });

  it('refuse les requêtes sans jeton ou avec un rôle client', async () => {
    addUser(
      {
        id: 'client-1',
        authId: 'auth-client',
        email: 'client@visago.test',
        phone: null,
        fullName: 'Client',
        role: 'CLIENT',
      },
      'token-client',
    );

    const anonymous = await harness.app.inject({ method: 'GET', url: '/v1/admin/applications' });
    expect(anonymous.statusCode).toBe(401);

    const client = await harness.app.inject({
      method: 'GET',
      url: '/v1/admin/applications',
      headers: authHeader('token-client'),
    });
    expect(client.statusCode).toBe(403);
  });

  it('limite l’accès aux URLs signées de lecture du dossier', async () => {
    const [first] = await seedTwoApplications();
    addUser(advisor('adv-a', 'a@visago.test'), 'token-a');
    addUser(advisor('adv-b', 'b@visago.test'), 'token-b');

    await consentViaApi(harness, first.id);
    const target = await uploadViaApi(harness, first.id, 'photo');

    const allowed = await harness.app.inject({
      method: 'GET',
      url: `/v1/admin/documents/${target.docId}/view-url`,
      headers: authHeader('token-a'),
    });
    expect(allowed.statusCode).toBe(200);
    expect(allowed.json<{ url: string }>().url).toContain('storage.test/view');

    const forbidden = await harness.app.inject({
      method: 'GET',
      url: `/v1/admin/documents/${target.docId}/view-url`,
      headers: authHeader('token-b'),
    });
    expect(forbidden.statusCode).toBe(403);
  });
});
