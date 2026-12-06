import type { Metadata } from 'next';
import { LandingPage } from '@/components/sections/landing-page';

export const metadata: Metadata = {
  title: 'Préparez votre dossier de visa',
  description:
    'Choisissez votre accompagnement, préparez vos documents et suivez votre dossier avec Visago.ma.',
};

export default function HomePage() {
  return <LandingPage />;
}
