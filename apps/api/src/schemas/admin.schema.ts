import {
  APPLICATION_STATUSES,
  PACK_IDS,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from '@visago/shared-types';
import { dateStringSchema } from '@visago/validation';
import { z } from 'zod';

export const adminListQuerySchema = z.object({
  status: z.enum(APPLICATION_STATUSES).optional(),
  packId: z.enum(PACK_IDS).optional(),
  advisorId: z.string().trim().min(1).optional(),
  search: z.string().trim().max(120).optional(),
  from: dateStringSchema.optional(),
  to: dateStringSchema.optional(),
  cursor: z.string().trim().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const noteInputSchema = z.object({
  body: z.string().trim().min(1, 'La note ne peut pas être vide.').max(4000, 'Note trop longue.'),
  visibility: z.enum(['INTERNAL', 'CLIENT']).default('INTERNAL'),
});

export const paymentInputSchema = z.object({
  method: z.enum(PAYMENT_METHODS, { error: 'Moyen de paiement invalide.' }),
  amountMad: z.number().int('Montant entier attendu.').positive('Montant invalide.'),
  status: z.enum(PAYMENT_STATUSES).default('PAID'),
  reference: z.string().trim().max(200).optional(),
  note: z.string().trim().max(2000).optional(),
});

export type AdminListQuery = z.infer<typeof adminListQuerySchema>;
export type NoteInput = z.infer<typeof noteInputSchema>;
export type PaymentInput = z.infer<typeof paymentInputSchema>;
