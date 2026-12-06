import type { Metadata } from 'next';
import { LegalLanguageNotice } from '@/components/ui/legal-language-notice';

export const metadata: Metadata = {
  title: 'Mentions légales',
  description: 'Informations légales de Visago.ma.',
};

const details = [
  ['Éditeur du site', '[À COMPLÉTER : nom de la société]'],
  ['Registre de commerce (RC)', '[À COMPLÉTER]'],
  ['Identifiant commun de l’entreprise (ICE)', '[À COMPLÉTER]'],
  ['Adresse', '[À COMPLÉTER : adresse complète]'],
  ['E-mail de contact', '[À COMPLÉTER : adresse e-mail]'],
  ['Hébergeur', '[À COMPLÉTER : nom de l’hébergeur]'],
  ['Adresse de l’hébergeur', '[À COMPLÉTER : adresse complète]'],
  ['Déclaration CNDP', '[À COMPLÉTER : numéro de déclaration]'],
];

export default function LegalNoticePage() {
  return (
    <section className="flow-page">
      <article className="page-wrap legal-shell legal-card">
        <LegalLanguageNotice />
        <p className="eyebrow">Informations de l’éditeur</p>
        <h1>Mentions légales</h1>
        <p>
          Les informations entre crochets doivent être renseignées par l’éditeur avant publication.
        </p>
        <dl className="legal-details">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd className="legal-placeholder">{value}</dd>
            </div>
          ))}
        </dl>
        <h2>Activité</h2>
        <p>
          Visago.ma accompagne les demandeurs dans la préparation de leur dossier. Le site ne
          délivre pas de visa et n’est affilié à aucun consulat ni centre de visas. La décision
          appartient exclusivement aux autorités consulaires.
        </p>
      </article>
    </section>
  );
}
