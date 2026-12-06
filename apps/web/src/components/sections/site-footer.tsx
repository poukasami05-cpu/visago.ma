import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="page-wrap footer-main">
        <Link aria-label="Visago.ma — accueil" className="brand footer-brand" href="/fr">
          <span aria-hidden="true" className="brand-mark">
            v
          </span>
          <span className="brand-name">
            visago<span>.ma</span>
          </span>
        </Link>
        <p>
          Nous préparons votre dossier avec soin. La décision de visa appartient exclusivement aux
          autorités consulaires.
        </p>
        <nav aria-label="Informations légales" className="footer-links">
          <Link href="/fr/confidentialite">Confidentialité</Link>
          <Link href="/fr/mentions-legales">Mentions légales</Link>
          <Link href="/fr/suivi">Suivre mon dossier</Link>
        </nav>
      </div>
      <div className="footer-bottom">
        <div className="page-wrap">© {new Date().getFullYear()} Visago.ma · Maroc</div>
      </div>
    </footer>
  );
}
