import type { Metadata } from 'next';
import '@/styles/tokens.css';
import '@/styles/landing.module.css';
import '@/styles/landing-sections.css';
import '@/styles/landing-documents.css';
import '@/styles/landing-cards.css';
import '@/styles/flows.css';
import '@/styles/uploads.css';
import '@/styles/pack-summary.css';
import '@/styles/submission.css';
import '@/styles/landing-faq.css';
import '@/styles/tracking.module.css';
import '@/styles/legal.css';

export const metadata: Metadata = {
  title: {
    default: 'Visago.ma — Préparez votre dossier de visa',
    template: '%s | Visago.ma',
  },
  description:
    'Un accompagnement clair pour préparer votre dossier de visa. La décision appartient aux autorités consulaires.',
  metadataBase: new URL('http://localhost:3000'),
  openGraph: {
    title: 'Visago.ma — Votre dossier, bien préparé',
    description: 'Un conseiller à vos côtés, de la préparation au suivi.',
    locale: 'fr_MA',
    type: 'website',
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
