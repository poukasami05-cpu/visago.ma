import {
  ACCEPTED_EXTENSIONS,
  APPLICATION_STATUSES,
  DOCUMENT_SLOT_DEFINITIONS,
  DOCUMENT_SLOTS,
  LOCALES,
  PACK_IDS,
  REFERENCE_PATTERN,
  isAcceptedFileSize,
  isAcceptedMimeType,
} from '@visago/shared-types';
import { z } from 'zod';

export const MOROCCAN_PHONE_REGEX = /^(\+212|0)[5-7]\d{8}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateString(value: string): boolean {
  if (!DATE_REGEX.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export const phoneSchema = z
  .string({ error: 'Le numéro de téléphone est requis.' })
  .transform((value) => value.replace(/[\s.-]/g, ''))
  .pipe(
    z
      .string()
      .regex(
        MOROCCAN_PHONE_REGEX,
        'Numéro de téléphone marocain invalide (ex. 06XXXXXXXX ou +2126XXXXXXXX).',
      ),
  );

export const emailSchema = z
  .string({ error: 'L’adresse e-mail est requise.' })
  .trim()
  .toLowerCase()
  .regex(EMAIL_REGEX, 'Adresse e-mail invalide.');

export const nameSchema = z
  .string({ error: 'Ce champ est requis.' })
  .trim()
  .min(2, 'Ce champ doit contenir au moins 2 caractères.')
  .max(60, 'Ce champ ne peut pas dépasser 60 caractères.')
  .regex(
    /^[\p{L}\p{M}\s'-]+$/u,
    'Ce champ ne peut contenir que des lettres, espaces, apostrophes et tirets.',
  );

export const dateStringSchema = z
  .string()
  .regex(DATE_REGEX, 'Date au format AAAA-MM-JJ.')
  .refine(isValidDateString, 'Date invalide.');

export const referenceSchema = z
  .string({ error: 'La référence du dossier est requise.' })
  .trim()
  .toUpperCase()
  .pipe(z.string().regex(REFERENCE_PATTERN, 'Référence invalide (format attendu : VSG-YY-XXXX).'));

export const applicantSchema = z.object({
  firstName: nameSchema,
  lastName: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  birthDate: dateStringSchema.optional(),
  nationality: z
    .string()
    .trim()
    .length(2, 'Le code pays doit contenir 2 lettres.')
    .transform((value) => value.toUpperCase())
    .optional(),
  city: z.string().trim().min(2, 'Ville invalide.').max(80, 'Ville trop longue.').optional(),
  address: z
    .string()
    .trim()
    .min(5, 'Adresse trop courte.')
    .max(200, 'Adresse trop longue.')
    .optional(),
  plannedReturnDate: dateStringSchema.optional(),
});

export const createApplicationSchema = z.object({
  packId: z.enum(PACK_IDS, { error: 'Pack invalide.' }),
  applicant: applicantSchema,
  locale: z.enum(LOCALES, { error: 'Langue invalide.' }).default('fr'),
});

export const consentSchema = z.object({
  accepted: z.boolean({ error: 'Le consentement est requis.' }).refine((value) => value === true, {
    message: 'Le consentement est obligatoire pour poursuivre la demande.',
  }),
  consentVersion: z.string().trim().min(1, 'Version du consentement manquante.'),
});

export const uploadFileSchema = z.object({
  fileName: z
    .string({ error: 'Le nom du fichier est requis.' })
    .trim()
    .min(1, 'Le nom du fichier est requis.')
    .max(255, 'Le nom du fichier est trop long.'),
  mimeType: z.string({ error: 'Le type du fichier est requis.' }),
  sizeBytes: z
    .number({ error: 'La taille du fichier est requise.' })
    .int('La taille du fichier doit être un entier.')
    .positive('La taille du fichier doit être positive.'),
});

export const uploadRequestSchema = z
  .object({
    slot: z.enum(DOCUMENT_SLOTS, { error: 'Type de document invalide.' }),
    files: z
      .array(uploadFileSchema, { error: 'La liste des fichiers est requise.' })
      .min(1, 'Au moins un fichier est requis.'),
  })
  .superRefine((value, ctx) => {
    const definition = DOCUMENT_SLOT_DEFINITIONS[value.slot];

    if (value.files.length > definition.maxFiles) {
      ctx.addIssue({
        code: 'custom',
        path: ['files'],
        message: `Trop de fichiers pour « ${definition.label} » (maximum ${definition.maxFiles}).`,
      });
    }

    value.files.forEach((file, index) => {
      if (!isAcceptedMimeType(file.mimeType)) {
        ctx.addIssue({
          code: 'custom',
          path: ['files', index, 'mimeType'],
          message: 'Format non accepté. Utilisez PDF, JPG ou PNG.',
        });
      }

      const lowerName = file.fileName.toLowerCase();
      if (!ACCEPTED_EXTENSIONS.some((extension) => lowerName.endsWith(extension))) {
        ctx.addIssue({
          code: 'custom',
          path: ['files', index, 'fileName'],
          message: 'Extension non acceptée. Utilisez .pdf, .jpg, .jpeg ou .png.',
        });
      }

      if (!isAcceptedFileSize(file.sizeBytes)) {
        ctx.addIssue({
          code: 'custom',
          path: ['files', index, 'sizeBytes'],
          message: 'Fichier trop volumineux (5 Mo maximum).',
        });
      }
    });
  });

export const statusUpdateSchema = z
  .object({
    to: z.enum(APPLICATION_STATUSES, { error: 'Statut cible invalide.' }),
    reason: z.string().trim().max(1000, 'Motif trop long (1000 caractères maximum).').optional(),
    messageToClient: z
      .string()
      .trim()
      .max(2000, 'Message trop long (2000 caractères maximum).')
      .optional(),
  })
  .superRefine((value, ctx) => {
    if (value.to === 'CLOSED' && !value.reason) {
      ctx.addIssue({
        code: 'custom',
        path: ['reason'],
        message: 'Un motif est obligatoire pour clôturer un dossier.',
      });
    }
  });

export const otpSchema = z.object({
  reference: referenceSchema,
  code: z
    .string({ error: 'Le code est requis.' })
    .trim()
    .regex(/^\d{6}$/, 'Le code doit contenir exactement 6 chiffres.'),
});

export const otpRequestSchema = z
  .object({
    reference: referenceSchema,
    email: emailSchema.optional(),
    phone: phoneSchema.optional(),
  })
  .refine((value) => Boolean(value.email) || Boolean(value.phone), {
    message: 'Renseignez une adresse e-mail ou un numéro de téléphone.',
    path: ['email'],
  });

export type ApplicantInput = z.infer<typeof applicantSchema>;
export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
export type ConsentInput = z.infer<typeof consentSchema>;
export type UploadRequestInput = z.infer<typeof uploadRequestSchema>;
export type StatusUpdateInput = z.infer<typeof statusUpdateSchema>;
export type OtpInput = z.infer<typeof otpSchema>;
export type OtpRequestInput = z.infer<typeof otpRequestSchema>;
