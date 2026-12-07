import type { Metadata } from 'next';
import { AdminDossierDetail } from '@/features/admin/dossier-detail';

export const metadata: Metadata = {
  title: 'Dossier client',
  description: 'Traitement d’un dossier de visa Visago.ma.',
  robots: { index: false, follow: false },
};

interface AdminDossierPageProps {
  readonly params: Promise<{ readonly id: string }>;
}

export default async function AdminDossierPage({ params }: AdminDossierPageProps) {
  const { id } = await params;
  return <AdminDossierDetail id={id} />;
}
