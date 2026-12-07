'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { getAdminSession, isHttpAuthMode, signOutAdmin } from '@/lib/admin-auth';
import type { AdminSession } from '@/lib/admin-types';
import { localeFromPathname, useMessages } from '@/lib/use-messages';

export default function ProtectedAdminLayout({ children }: { readonly children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const locale = localeFromPathname(pathname);
  const { messages } = useMessages();
  const copy = messages.admin.shell;
  const [session, setSession] = useState<AdminSession | null | undefined>(undefined);

  useEffect(() => {
    const current = getAdminSession();
    if (!current) {
      router.replace(`/${locale}/admin/login`);
      return;
    }
    setSession(current);
  }, [locale, router]);

  if (session === undefined) {
    return (
      <section className="flow-page admin-auth-page">
        <div className="page-wrap">
          <p className="admin-muted" role="status">
            {copy.loading}
          </p>
        </div>
      </section>
    );
  }

  if (!session) return null;

  async function handleSignOut() {
    await signOutAdmin();
    router.replace(`/${locale}/admin/login`);
  }

  return (
    <div className="admin-shell">
      <div className="page-wrap">
        <header className="admin-topbar">
          <div>
            <p className="eyebrow">{copy.subtitle}</p>
            <h1 className="admin-topbar-title">{copy.title}</h1>
          </div>
          <div className="admin-topbar-actions">
            <span className="admin-session">
              {copy.signedInAs} <strong>{session.name}</strong>
              <small>{session.role === 'ADMIN' ? copy.roleAdmin : copy.roleAdvisor}</small>
            </span>
            <button
              className="button button-outline"
              onClick={() => void handleSignOut()}
              type="button"
            >
              {copy.logout}
            </button>
          </div>
        </header>

        <nav aria-label={copy.navLabel} className="admin-nav">
          <Link
            aria-current={pathname.includes('/admin/dashboard') ? 'page' : undefined}
            href={`/${locale}/admin/dashboard`}
          >
            {copy.dashboard}
          </Link>
        </nav>

        {!isHttpAuthMode && (
          <p className="admin-demo-banner admin-demo-inline" role="note">
            {copy.demoBanner}
          </p>
        )}

        {children}
      </div>
    </div>
  );
}
