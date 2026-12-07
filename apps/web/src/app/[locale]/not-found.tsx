'use client';

import Link from 'next/link';
import { useMessages } from '@/lib/use-messages';

export default function LocaleNotFound() {
  const { locale, messages } = useMessages();
  return (
    <section className="flow-page">
      <div className="page-wrap tracking-card">
        <p className="eyebrow">404</p>
        <h1>{messages.errors.notFoundTitle}</h1>
        <p>{messages.errors.notFoundCopy}</p>
        <Link className="button button-primary" href={`/${locale}`}>
          {messages.errors.home}
        </Link>
      </div>
    </section>
  );
}
