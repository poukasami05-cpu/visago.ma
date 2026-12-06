'use client';

import { usePathname } from 'next/navigation';
import { isLocale, type Locale, UI_COPY } from '@/lib/i18n';

export function localeFromPathname(pathname: string): Locale {
  const segment = pathname.split('/')[1] ?? '';
  return isLocale(segment) ? segment : 'fr';
}

export function useMessages() {
  const locale = localeFromPathname(usePathname());
  return { locale, messages: UI_COPY[locale] } as const;
}
