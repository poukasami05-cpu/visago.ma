import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  APPLICATION_STATUSES,
  DOCUMENT_SLOTS,
  DOCUMENT_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  USER_ROLES,
} from '@visago/shared-types';

const prismaSchema = readFileSync(new URL('../../prisma/schema.prisma', import.meta.url), 'utf8');

function readPrismaEnum(name: string): string[] {
  const match = prismaSchema.match(new RegExp(`enum\\s+${name}\\s*\\{([^}]*)\\}`));
  assert.ok(match, `Prisma schema must declare enum ${name}.`);

  return (match[1] ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('//'));
}

function toPrismaSlot(value: string): string {
  return value.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase();
}

test('Prisma enums stay synchronized with @visago/shared-types', () => {
  assert.deepEqual(readPrismaEnum('ApplicationStatus'), [...APPLICATION_STATUSES]);
  assert.deepEqual(readPrismaEnum('DocumentSlot'), DOCUMENT_SLOTS.map(toPrismaSlot));
  assert.deepEqual(readPrismaEnum('DocumentStatus'), [...DOCUMENT_STATUSES]);
  assert.deepEqual(readPrismaEnum('UserRole'), [...USER_ROLES]);
  assert.deepEqual(readPrismaEnum('PaymentMethod'), [...PAYMENT_METHODS]);
  assert.deepEqual(readPrismaEnum('PaymentStatus'), [...PAYMENT_STATUSES]);
});
