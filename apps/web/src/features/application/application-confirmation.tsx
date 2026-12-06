'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { CreatedApplication } from '@/lib/api-types';

export function ApplicationConfirmation({ application }: { application: CreatedApplication }) {
  const locale = usePathname().split('/')[1] || 'fr';
  return (
    <section className="flow-page">
      <div className="page-wrap confirmation-card">
        <span aria-hidden="true" className="confirmation-mark">
          ✓
        </span>
        <p className="eyebrow">Demande créée</p>
        <h2>Votre dossier est prêt à être suivi.</h2>
        <p>Conservez cette référence pour consulter les prochaines étapes de votre dossier.</p>
        <div aria-label={`Référence ${application.reference}`} className="reference-box">
          {application.reference}
        </div>
        <p>Vos documents restent privés. Un conseiller vérifiera votre dossier.</p>
        <Link
          className="button button-primary"
          href={`/${locale}/suivi?reference=${encodeURIComponent(application.reference)}`}
        >
          Suivre mon dossier <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </section>
  );
}
