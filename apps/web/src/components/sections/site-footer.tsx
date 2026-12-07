import Link from 'next/link';
import { type Locale } from '@/lib/i18n';
import { LocaleSwitcher } from '@/components/ui/locale-switcher';
import { UI_COPY } from '@/lib/i18n';

export function SiteFooter({ locale }: { readonly locale: Locale }) {
  const copy = UI_COPY[locale].shell;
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
        <p>{copy.footer}</p>
        <nav aria-label={copy.legalInfo} className="footer-links">
          <Link href={`/${locale}/confidentialite`}>{copy.privacy}</Link>
          <Link href={`/${locale}/mentions-legales`}>{copy.legal}</Link>
          <Link href={`/${locale}/suivi`}>{copy.tracking}</Link>
        </nav>
      </div>
      <div className="footer-bottom">
        <div className="page-wrap">
          © {new Date().getFullYear()} Visago.ma · {copy.copyright}
        </div>
        <LocaleSwitcher locale={locale} />
      </div>
    </footer>
  );
}
