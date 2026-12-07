import { ar } from './messages/ar';
import { en } from './messages/en';
import { fr } from './messages/fr';
import type { Messages } from './messages/types';

export const LOCALES = ['fr', 'ar', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export type { Messages } from './messages/types';

export const UI_COPY: Record<Locale, Messages> = { fr, ar, en };

export function isLocale(value: string): value is Locale {
  return LOCALES.some((locale) => locale === value);
}

export function translateValidationMessage(message: string, locale: Locale): string {
  const copy = UI_COPY[locale];
  const normalized = message.toLocaleLowerCase('fr-MA');
  if (normalized.includes('e-mail')) return copy.errors.email;
  if (normalized.includes('téléphone') || normalized.includes('téléphonique'))
    return copy.errors.phone;
  if (normalized.includes('date')) return copy.errors.date;
  if (normalized.includes('ville')) return copy.errors.city;
  if (normalized.includes('référence')) return copy.errors.reference;
  if (normalized.includes('code')) return copy.tracking.invalidCode;
  if (
    normalized.includes('fichier') ||
    normalized.includes('document') ||
    normalized.includes('format')
  ) {
    if (normalized.includes('volumineux') || normalized.includes('taille'))
      return copy.form.fileTooLarge;
    if (normalized.includes('trop de fichiers') || normalized.includes('maximum'))
      return copy.form.fileCount;
    if (normalized.includes('format') || normalized.includes('extension'))
      return copy.form.fileType;
    return copy.form.fileInvalid;
  }
  if (normalized.includes('requis') || normalized.includes('obligatoire'))
    return copy.errors.required;
  return copy.errors.field;
}
