'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { getAdminSession, isHttpAuthMode, signInAdmin } from '@/lib/admin-auth';
import { MOCK_ADMIN_ACCOUNTS, MOCK_ADMIN_PASSWORD } from '@/lib/mock/admin-data';
import { useMessages } from '@/lib/use-messages';

export function AdminLoginForm() {
  const router = useRouter();
  const { locale, messages } = useMessages();
  const copy = messages.admin.login;
  const showDemoAccounts = !isHttpAuthMode && process.env.NODE_ENV !== 'production';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (getAdminSession()) router.replace(`/${locale}/admin/dashboard`);
  }, [locale, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError(copy.missingFields);
      return;
    }
    setBusy(true);
    try {
      await signInAdmin(email, password);
      router.replace(`/${locale}/admin/dashboard`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : copy.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-login-card">
      <p className="eyebrow">{copy.eyebrow}</p>
      <h1 className="admin-login-title">{copy.title}</h1>
      <p className="admin-muted">{copy.intro}</p>

      <form className="admin-form" onSubmit={handleSubmit} noValidate>
        <div className="admin-field">
          <label htmlFor="admin-email">{copy.email}</label>
          <input
            autoComplete="username"
            id="admin-email"
            onChange={(event) => setEmail(event.target.value)}
            placeholder="admin@visago.demo"
            type="email"
            value={email}
          />
        </div>
        <div className="admin-field">
          <label htmlFor="admin-password">{copy.password}</label>
          <input
            autoComplete="current-password"
            id="admin-password"
            onChange={(event) => setPassword(event.target.value)}
            type="password"
            value={password}
          />
        </div>
        {error && (
          <p className="admin-alert" role="alert">
            {error}
          </p>
        )}
        <button className="button button-primary button-full" disabled={busy} type="submit">
          {busy ? copy.submitting : copy.submit}
        </button>
        <p className="admin-muted admin-small">{copy.protected}</p>
      </form>

      {showDemoAccounts && (
        <aside className="admin-demo-banner" data-testid="admin-demo-accounts">
          <strong>{copy.demoTitle}</strong>
          <ul>
            {MOCK_ADMIN_ACCOUNTS.map((account) => (
              <li key={account.email}>
                <span>{account.role === 'ADMIN' ? copy.adminAccount : copy.advisorAccount}</span>{' '}
                <bdi className="ltr-isolate" dir="ltr">
                  {account.email}
                </bdi>
              </li>
            ))}
          </ul>
          <p>{copy.demoHint.replace('{password}', MOCK_ADMIN_PASSWORD)}</p>
        </aside>
      )}
    </div>
  );
}
