'use client';

import Link from 'next/link';
import { useState } from 'react';
import { type Locale } from '@/lib/i18n';
import { useMessages } from '@/lib/use-messages';

export function SiteHeader({ locale }: { readonly locale: Locale }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { messages } = useMessages();
  const copy = messages.shell;

  return (
    <header className="site-header">
      <div className="header-inner page-wrap">
        <Link aria-label="Visago.ma" className="brand" href={`/${locale}`}>
          <span aria-hidden="true" className="brand-mark">
            v
          </span>
          <span className="brand-name">
            visago<span>.ma</span>
          </span>
        </Link>
        <button
          aria-expanded={menuOpen}
          aria-label={menuOpen ? copy.closeMenu : copy.openMenu}
          className="menu-toggle"
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          <span />
          <span />
        </button>
        <nav
          aria-label={copy.navigation}
          className={menuOpen ? 'main-nav is-open' : 'main-nav'}
        >
          <Link href={`/${locale}#accompagnement`} onClick={() => setMenuOpen(false)}>
            {copy.accompaniment}
          </Link>
          <Link href={`/${locale}#packs`} onClick={() => setMenuOpen(false)}>
            {copy.packs}
          </Link>
          <Link href={`/${locale}/confidentialite`} onClick={() => setMenuOpen(false)}>
            {copy.privacy}
          </Link>
          <Link className="nav-tracking" href={`/${locale}/suivi`} onClick={() => setMenuOpen(false)}>
            {copy.tracking} <span aria-hidden="true">↗</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
