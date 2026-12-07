import {
  DocumentSlot as PrismaDocumentSlot,
  NoteVisibility as PrismaNoteVisibility,
  OtpChannel as PrismaOtpChannel,
} from '@visago/database';
import type {
  ApplicationStatus as PrismaApplicationStatus,
  DocumentStatus as PrismaDocumentStatus,
  PaymentMethod as PrismaPaymentMethod,
  PaymentStatus as PrismaPaymentStatus,
  UserRole as PrismaUserRole,
} from '@visago/database';
import type {
  ApplicationStatus,
  DocumentSlot,
  DocumentStatus,
  PaymentMethod,
  PaymentStatus,
  UserRole,
} from '@visago/shared-types';
import type { NoteVisibility, OtpChannel } from '../types';

export function toPrismaSlot(slot: DocumentSlot): PrismaDocumentSlot {
  switch (slot) {
    case 'photo':
      return PrismaDocumentSlot.PHOTO;
    case 'passport':
      return PrismaDocumentSlot.PASSPORT;
    case 'cinRecto':
      return PrismaDocumentSlot.CIN_RECTO;
    case 'cinVerso':
      return PrismaDocumentSlot.CIN_VERSO;
    case 'extras':
      return PrismaDocumentSlot.EXTRAS;
  }
}

const SLOT_FROM_PRISMA: Readonly<Record<string, DocumentSlot>> = {
  PHOTO: 'photo',
  PASSPORT: 'passport',
  CIN_RECTO: 'cinRecto',
  CIN_VERSO: 'cinVerso',
  EXTRAS: 'extras',
};

export function fromPrismaSlot(slot: string): DocumentSlot {
  const mapped = SLOT_FROM_PRISMA[slot];
  if (!mapped) throw new Error(`Créneau document inconnu : ${slot}`);
  return mapped;
}

export function toPrismaStatus(status: ApplicationStatus): PrismaApplicationStatus {
  return status as unknown as PrismaApplicationStatus;
}

export function fromPrismaStatus(status: string): ApplicationStatus {
  return status as ApplicationStatus;
}

export function toPrismaDocumentStatus(status: DocumentStatus): PrismaDocumentStatus {
  return status as unknown as PrismaDocumentStatus;
}

export function fromPrismaDocumentStatus(status: string): DocumentStatus {
  return status as DocumentStatus;
}

export function toPrismaPaymentMethod(method: PaymentMethod): PrismaPaymentMethod {
  return method as unknown as PrismaPaymentMethod;
}

export function toPrismaPaymentStatus(status: PaymentStatus): PrismaPaymentStatus {
  return status as unknown as PrismaPaymentStatus;
}

export function fromPrismaUserRole(role: string): UserRole {
  return role as UserRole;
}

export function toPrismaUserRole(role: UserRole): PrismaUserRole {
  return role as unknown as PrismaUserRole;
}

export function toPrismaNoteVisibility(visibility: NoteVisibility): PrismaNoteVisibility {
  return visibility === 'CLIENT' ? PrismaNoteVisibility.CLIENT : PrismaNoteVisibility.INTERNAL;
}

export function fromPrismaNoteVisibility(visibility: string): NoteVisibility {
  return visibility === 'CLIENT' ? 'CLIENT' : 'INTERNAL';
}

export function toPrismaOtpChannel(channel: OtpChannel): PrismaOtpChannel {
  return channel === 'EMAIL' ? PrismaOtpChannel.EMAIL : PrismaOtpChannel.SMS;
}

export function fromPrismaOtpChannel(channel: string): OtpChannel {
  return channel === 'EMAIL' ? 'EMAIL' : 'SMS';
}

export function fromPrismaUserRoleOrNull(role: string | null): UserRole | null {
  return role === null ? null : fromPrismaUserRole(role);
}
