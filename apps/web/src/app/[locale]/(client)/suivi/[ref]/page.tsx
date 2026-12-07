import type { Metadata } from 'next';
import { TrackingDetails } from '@/features/tracking/tracking-details';

export const metadata: Metadata = {
  title: 'État de mon dossier',
  description: 'Consultez les étapes et documents de votre dossier de visa.',
};

interface TrackingDetailsPageProps {
  readonly params: Promise<{ readonly ref: string }>;
}

export default async function TrackingDetailsPage({ params }: TrackingDetailsPageProps) {
  const { ref } = await params;
  return (
    <section className="flow-page">
      <div className="page-wrap">
        <div className="flow-heading">
          <p className="eyebrow">Votre espace personnel</p>
          <h1>
            Votre dossier, <em>étape par étape.</em>
          </h1>
        </div>
        <TrackingDetails reference={ref.toUpperCase()} />
      </div>
    </section>
  );
}
