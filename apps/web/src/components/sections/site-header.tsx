'use client';

import Link from 'next/link';
import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { type Locale } from '@/lib/i18n';
import { useMessages } from '@/lib/use-messages';

export function SiteHeader({ locale }: { readonly locale: Locale }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const { messages } = useMessages();
  const copy = messages.shell;
  const links = [
    { href: `/${locale}#accompagnement`, label: copy.accompaniment },
    { href: `/${locale}#packs`, label: copy.packs },
    { href: `/${locale}/confidentialite`, label: copy.privacy },
    { href: `/${locale}/suivi`, label: copy.tracking, tracking: true },
  ];

  function renderLinks() {
    return links.map((link) => (
      <Link
        className={link.tracking ? 'nav-tracking' : undefined}
        href={link.href}
        key={link.href}
        onClick={() => setMenuOpen(false)}
      >
        {link.label}
        {link.tracking && (
          <span aria-hidden="true" className="directional-icon">
            ↗
          </span>
        )}
      </Link>
    ));
  }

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
        <nav aria-label={copy.navigation} className="main-nav desktop-nav">
          {renderLinks()}
        </nav>
        <AnimatePresence initial={false}>
          {menuOpen && (
            <motion.nav
              animate={{ opacity: 1, x: 0, y: 0 }}
              aria-label={copy.navigation}
              className="main-nav mobile-drawer"
              exit={{
                opacity: reduceMotion ? 1 : 0,
                x: reduceMotion ? 0 : locale === 'ar' ? -18 : 18,
                y: 0,
              }}
              initial={{
                opacity: reduceMotion ? 1 : 0,
                x: reduceMotion ? 0 : locale === 'ar' ? -18 : 18,
                y: reduceMotion ? 0 : -4,
              }}
              key="mobile-navigation"
              transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
            >
              {renderLinks()}
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
