import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { SiteFooter } from '@/components/sections/site-footer';
import { SiteHeader } from '@/components/sections/site-header';
import { isLocale, LOCALES, UI_COPY, type Locale } from '@/lib/i18n';
import { isPreviewModeInProduction } from '@/lib/preview-guard';
import '@/styles/tokens.css';
import '@/styles/preview.css';
import '@/styles/site-header.module.css';
import '@/styles/landing-hero-copy.module.css';
import '@/styles/landing-hero-art.module.css';
import '@/styles/trust-strip.module.css';
import '@/styles/site-footer.module.css';
import '@/styles/landing-responsive.module.css';
import '@/styles/landing-sections.css';
import '@/styles/landing-documents.css';
import '@/styles/landing-cards.css';
import '@/styles/flows.css';
import '@/styles/uploads.css';
import '@/styles/pack-summary.css';
import '@/styles/submission.css';
import '@/styles/landing-faq.css';
import '@/styles/tracking-overview.module.css';
import '@/styles/tracking-documents.module.css';
import '@/styles/tracking-responsive.module.css';
import '@/styles/legal.css';
import '@/styles/admin.css';
import '@/styles/rtl.css';

const arabicFont = localFont({
  src: [
    { path: '../../fonts/ibm-plex-sans-arabic-400.woff2', weight: '400' },
    { path: '../../fonts/ibm-plex-sans-arabic-500.woff2', weight: '500' },
    { path: '../../fonts/ibm-plex-sans-arabic-600.woff2', weight: '600' },
    { path: '../../fonts/ibm-plex-sans-arabic-700.woff2', weight: '700' },
  ],
  display: 'swap',
  variable: '--font-arabic',
});

const localeMetadata: Record<
  Locale,
  { title: string; description: string; openGraphLocale: string }
> = {
  fr: {
    title: 'Préparez votre dossier de visa',
    description:
      'Un accompagnement clair pour préparer votre dossier. La décision appartient aux autorités consulaires.',
    openGraphLocale: 'fr_MA',
  },
  en: {
    title: 'Prepare your visa application',
    description:
      'Clear support to prepare your application. Visa decisions belong to consular authorities.',
    openGraphLocale: 'en_MA',
  },
  ar: {
    title: 'أعد ملف طلب التأشيرة',
    description: 'مواكبة واضحة لإعداد ملفك. قرار التأشيرة من اختصاص السلطات القنصلية.',
    openGraphLocale: 'ar_MA',
  },
};

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: Readonly<{ params: Promise<{ locale: string }> }>): Promise<Metadata> {
  const { locale } = await params;
  const currentLocale = isLocale(locale) ? locale : 'fr';
  const copy = localeMetadata[currentLocale];
  return {
    title: { default: `Visago.ma — ${copy.title}`, template: '%s | Visago.ma' },
    description: copy.description,
    metadataBase: new URL('http://localhost:3000'),
    openGraph: {
      title: `Visago.ma — ${copy.title}`,
      description: copy.description,
      locale: copy.openGraphLocale,
      type: 'website',
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{ children: ReactNode; params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const showPreviewBanner = isPreviewModeInProduction({
    nodeEnv: process.env.NODE_ENV,
    apiMode: process.env.NEXT_PUBLIC_API_MODE,
    allowPreview: process.env.NEXT_PUBLIC_ALLOW_PREVIEW,
  });

  return (
    <html
      className={locale === 'ar' ? arabicFont.variable : undefined}
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      lang={locale}
    >
      <body>
        {showPreviewBanner && (
          <p className="preview-version-banner" role="note">
            {UI_COPY[locale].shell.demoVersion}
          </p>
        )}
        <a className="skip-link" href="#contenu">
          {UI_COPY[locale].shell.skip}
        </a>
        <SiteHeader locale={locale} />
        <main id="contenu">{children}</main>
        <SiteFooter locale={locale} />
      </body>
    </html>
  );
}
