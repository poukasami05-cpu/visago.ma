import { beforeEach, describe, expect, it } from 'vitest';
import {
  getPaymentSummary,
  getRoleAllowedTransitions,
  isApplicationVisibleTo,
  maskIdentifier,
  type AdminSession,
} from '../admin-types';
import { createMockAdminClient } from '../mock/admin-client';
import { ensureAdminSeed } from '../mock/admin-data';
import { mockStore } from '../mock/store';

const client = createMockAdminClient();

const advisorSession: AdminSession = {
  email: 'conseiller@visago.demo',
  name: 'Nadia El Fassi',
  role: 'ADVISOR',
  advisorId: 'adv-1',
};

const adminSession: AdminSession = {
  email: 'admin@visago.demo',
  name: 'Directeur Démo',
  role: 'ADMIN',
  advisorId: null,
};

describe('admin helpers', () => {
  it('exposes only role-allowed status transitions', () => {
    const advisor = getRoleAllowedTransitions('ADVISOR_REVIEW', 'ADVISOR');
    expect(advisor).toContain('ACTION_REQUIRED');
    expect(advisor).toContain('READY_FOR_DEPOSIT');
    expect(advisor).not.toContain('CLOSED');

    const admin = getRoleAllowedTransitions('ADVISOR_REVIEW', 'ADMIN');
    expect(admin).toContain('CLOSED');
  });

  it('computes paid and due totals from settled payments only', () => {
    const summary = getPaymentSummary(500, [
      { amountMad: 200, status: 'PAID' },
      { amountMad: 100, status: 'PENDING' },
    ]);
    expect(summary).toEqual({ packPriceMad: 500, paidMad: 200, dueMad: 300 });
  });

  it('keeps advisor visibility scoped to assigned applications', () => {
    expect(isApplicationVisibleTo(advisorSession, { advisorId: 'adv-1' })).toBe(true);
    expect(isApplicationVisibleTo(advisorSession, { advisorId: 'adv-2' })).toBe(false);
    expect(isApplicationVisibleTo(advisorSession, { advisorId: null })).toBe(false);
    expect(isApplicationVisibleTo(adminSession, { advisorId: 'adv-2' })).toBe(true);
  });

  it('masks identifier values except the last four characters', () => {
    expect(maskIdentifier('AB123456')).toBe('••••3456');
    expect(maskIdentifier('')).toBe('');
  });
});

describe('mock admin client', () => {
  beforeEach(() => {
    mockStore.applications.clear();
    mockStore.references.clear();
    mockStore.seeded = false;
  });

  it('lists all dossiers for admins and only assigned ones for advisors', async () => {
    const advisorResult = await client.listApplications({ limit: 100 }, advisorSession);
    expect(advisorResult.items.length).toBeGreaterThan(0);
    expect(advisorResult.items.every((item) => item.advisorId === 'adv-1')).toBe(true);

    const adminResult = await client.listApplications({ limit: 100 }, adminSession);
    expect(adminResult.items).toHaveLength(25);
    expect(adminResult.counters.ADVISOR_REVIEW).toBeGreaterThan(0);
  });

  it('paginates with a cursor and filters by status', async () => {
    const first = await client.listApplications(
      { limit: 5, status: 'ADVISOR_REVIEW' },
      adminSession,
    );
    expect(first.items).toHaveLength(5);
    expect(first.nextCursor).toBe('offset:5');
    const second = await client.listApplications(
      { limit: 5, status: 'ADVISOR_REVIEW', cursor: first.nextCursor ?? undefined },
      adminSession,
    );
    expect(second.items[0]?.id).not.toBe(first.items[0]?.id);
    expect(second.items.every((item) => item.status === 'ADVISOR_REVIEW')).toBe(true);
  });

  it('enforces the state machine and syncs client-visible messages', async () => {
    const list = await client.listApplications(
      { limit: 100, status: 'ADVISOR_REVIEW' },
      advisorSession,
    );
    const target = list.items[0];
    if (!target) throw new Error('Expected a seeded dossier');

    await expect(
      client.updateStatus(target.id, { to: 'ACTION_REQUIRED' }, advisorSession),
    ).rejects.toMatchObject({ code: 'VALIDATION' });

    await expect(
      client.updateStatus(target.id, { to: 'COMPLETED' }, advisorSession),
    ).rejects.toMatchObject({ code: 'INVALID_TRANSITION' });

    const actionRequired = await client.updateStatus(
      target.id,
      { to: 'ACTION_REQUIRED', messageToClient: 'Merci de renvoyer le passeport.' },
      advisorSession,
    );
    expect(actionRequired.status).toBe('ACTION_REQUIRED');
    expect(actionRequired.statusHistory.at(-1)?.toStatus).toBe('ACTION_REQUIRED');
    expect(actionRequired.auditLog.some((entry) => entry.action === 'STATUS_CHANGED')).toBe(true);

    const stored = mockStore.applications.get(target.id);
    expect(
      stored?.advisorMessages.some(
        (message) => message.message === 'Merci de renvoyer le passeport.',
      ),
    ).toBe(true);

    const back = await client.updateStatus(
      target.id,
      { to: 'ADVISOR_REVIEW', messageToClient: 'Merci, nous vérifions à nouveau.' },
      advisorSession,
    );
    expect(back.status).toBe('ADVISOR_REVIEW');

    const ready = await client.updateStatus(target.id, { to: 'READY_FOR_DEPOSIT' }, advisorSession);
    expect(ready.status).toBe('READY_FOR_DEPOSIT');

    const completed = await client.updateStatus(target.id, { to: 'COMPLETED' }, advisorSession);
    expect(completed.status).toBe('COMPLETED');
  });

  it('records payments and updates the due amount', async () => {
    ensureAdminSeed();
    const ready = await client.listApplications(
      { limit: 100, status: 'READY_FOR_DEPOSIT' },
      adminSession,
    );
    const target = ready.items[0];
    if (!target) throw new Error('Expected a seeded ready dossier');

    const updated = await client.recordPayment(
      target.id,
      { amountMad: 100, method: 'CASH' },
      adminSession,
    );
    expect(updated.payments.some((payment) => payment.amountMad === 100)).toBe(true);
    expect(updated.auditLog.some((entry) => entry.action === 'PAYMENT_RECORDED')).toBe(true);
  });

  it('blocks advisors from opening dossiers assigned to someone else', async () => {
    ensureAdminSeed();
    const other = Array.from(mockStore.applications.values()).find(
      (application) => application.advisorId === 'adv-2',
    );
    if (!other) throw new Error('Expected a dossier assigned to adv-2');
    await expect(client.getApplication(other.id, advisorSession)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });
});
