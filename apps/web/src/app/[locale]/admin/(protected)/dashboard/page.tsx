import type { Metadata } from 'next';
import { AdminDashboard } from '@/features/admin/dashboard';

export const metadata: Metadata = {
  title: 'Tableau de bord conseiller',
  description: 'Pilotage des dossiers de visa Visago.ma.',
  robots: { index: false, follow: false },
};

export default function AdminDashboardPage() {
  return <AdminDashboard />;
}
