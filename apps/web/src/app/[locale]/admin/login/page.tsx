import type { Metadata } from 'next';
import { AdminLoginForm } from '@/features/admin/login-form';

export const metadata: Metadata = {
  title: 'Connexion conseiller',
  description: 'Accès réservé aux conseillers Visago.ma.',
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <section className="flow-page admin-auth-page">
      <div className="page-wrap">
        <AdminLoginForm />
      </div>
    </section>
  );
}
