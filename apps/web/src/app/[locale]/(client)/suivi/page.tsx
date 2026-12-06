import type { Metadata } from 'next';
import { TrackingLookup } from '@/features/tracking/tracking-lookup';

export const metadata: Metadata = {
  title: 'Suivre mon dossier',
  description: 'Accédez au suivi sécurisé de votre dossier avec votre référence et un code.',
};

interface TrackingPageProps {
  readonly searchParams: Promise<{ readonly reference?: string }>;
}

export default async function TrackingPage({ searchParams }: TrackingPageProps) {
  const { reference } = await searchParams;
  return (
    <section className="flow-page">
      <div className="page-wrap">
        <div className="flow-heading">
          <p className="eyebrow">Votre espace personnel</p>
          <h1>
            Le suivi, <em>en confiance.</em>
          </h1>
          <p>Une vérification par code protège l’accès à vos informations.</p>
        </div>
        <TrackingLookup initialReference={reference ?? ''} />
      </div>
    </section>
  );
}
