import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/sections/site-footer';
import { SiteHeader } from '@/components/sections/site-header';
import { LocaleDocument } from '@/components/ui/locale-document';
import { isLocale, LOCALES } from '@/lib/i18n';
import { UI_COPY } from '@/lib/i18n';

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{ children: ReactNode; params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <div dir={locale === 'ar' ? 'rtl' : 'ltr'} lang={locale}>
      <LocaleDocument />
      <a className="skip-link" href="#contenu">{UI_COPY[locale].shell.skip}</a>
      <SiteHeader locale={locale} />
      <main id="contenu">{children}</main>
      <SiteFooter locale={locale} />
    </div>
  );
}
