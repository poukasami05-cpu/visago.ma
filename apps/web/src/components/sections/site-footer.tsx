import Link from 'next/link';
import { type Locale, UI_COPY } from '@/lib/i18n';
import { LocaleSwitcher } from '@/components/ui/locale-switcher';

export function SiteFooter({ locale }: { readonly locale: Locale }) {
  const copy = UI_COPY[locale];
  return (
    <footer className="site-footer">
      <div className="page-wrap footer-main">
        <Link aria-label="Visago.ma" className="brand footer-brand" href={`/${locale}`}>
          <span aria-hidden="true" className="brand-mark">
            v
          </span>
          <span className="brand-name">
            visago<span>.ma</span>
          </span>
        </Link>
        <p>{copy.footerDescription}</p>
        <nav aria-label={copy.legalInfo} className="footer-links">
          <Link href={`/${locale}/confidentialite`}>{copy.privacy}</Link>
          <Link href={`/${locale}/mentions-legales`}>{locale === 'fr' ? 'Mentions légales' : copy.legalInfo}</Link>
          <Link href={`/${locale}/suivi`}>{copy.tracking}</Link>
        </nav>
      </div>
      <div className="footer-bottom">
        <div className="page-wrap">© {new Date().getFullYear()} Visago.ma · Maroc</div>
        <LocaleSwitcher locale={locale} />
        {locale !== 'fr' && <p className="legal-locale-notice">{copy.legalNotice}</p>}
      </div>
    </footer>
  );
}
