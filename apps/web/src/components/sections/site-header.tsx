'use client';

import Link from 'next/link';
import { useState } from 'react';

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="header-inner page-wrap">
        <Link aria-label="Visago.ma — accueil" className="brand" href="/fr">
          <span aria-hidden="true" className="brand-mark">
            v
          </span>
          <span className="brand-name">
            visago<span>.ma</span>
          </span>
        </Link>
        <button
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          className="menu-toggle"
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          <span />
          <span />
        </button>
        <nav
          aria-label="Navigation principale"
          className={menuOpen ? 'main-nav is-open' : 'main-nav'}
        >
          <Link href="/fr/#accompagnement" onClick={() => setMenuOpen(false)}>
            Notre accompagnement
          </Link>
          <Link href="/fr/#packs" onClick={() => setMenuOpen(false)}>
            Nos packs
          </Link>
          <Link href="/fr/confidentialite" onClick={() => setMenuOpen(false)}>
            Confidentialité
          </Link>
          <Link className="nav-tracking" href="/fr/suivi" onClick={() => setMenuOpen(false)}>
            Suivre mon dossier <span aria-hidden="true">↗</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
