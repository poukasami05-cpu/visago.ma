import type { Metadata } from 'next';
import { ApplicationForm } from '@/components/forms/application-form';

export const metadata: Metadata = {
  title: 'Créer votre dossier',
  description: 'Préparez votre dossier de visa avec un accompagnement adapté.',
};

interface ApplicationPageProps {
  readonly searchParams: Promise<{ readonly pack?: string }>;
}

export default async function ApplicationPage({ searchParams }: ApplicationPageProps) {
  const { pack } = await searchParams;
  return <ApplicationForm initialPackId={pack ?? 'premium'} />;
}
