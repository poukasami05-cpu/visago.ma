'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { type Locale, UI_COPY } from '@/lib/i18n';

const localeLabels: Record<Locale, string> = { fr: 'FR', ar: 'AR', en: 'EN' };

export function LocaleSwitcher({ locale }: { readonly locale: Locale }) {
  const pathname = usePathname();
  const pathWithoutLocale = pathname.replace(/^\/(fr|ar|en)(?=\/|$)/, '');

  return (
    <nav aria-label={UI_COPY[locale].shell.locale} className="locale-switcher">
      {(['fr', 'ar', 'en'] as const).map((nextLocale) => (
        <Link
          aria-current={locale === nextLocale ? 'page' : undefined}
          href={`/${nextLocale}${pathWithoutLocale}`}
          key={nextLocale}
        >
          {localeLabels[nextLocale]}
        </Link>
      ))}
    </nav>
  );
}
