'use client';

import Link from 'next/link';
import type { CreatedApplication } from '@/lib/api-types';
import { useMessages } from '@/lib/use-messages';

export function ApplicationConfirmation({ application }: { application: CreatedApplication }) {
  const { locale, messages } = useMessages();
  const copy = messages.confirmation;
  return (
    <section className="flow-page">
      <div className="page-wrap confirmation-card">
        <span aria-hidden="true" className="confirmation-mark">
          ✓
        </span>
        <p className="eyebrow">{copy.eyebrow}</p>
        <h2>{copy.title}</h2>
        <p>{copy.intro}</p>
        <div
          aria-label={copy.reference.replace('{reference}', application.reference)}
          className="reference-box ltr-isolate"
          dir="ltr"
        >
          {application.reference}
        </div>
        <p>{copy.private}</p>
        <Link
          className="button button-primary"
          href={`/${locale}/suivi?reference=${encodeURIComponent(application.reference)}`}
        >
          {copy.action}{' '}
          <span aria-hidden="true" className="directional-icon">
            ↗
          </span>
        </Link>
      </div>
    </section>
  );
}
