import type { Metadata } from 'next';
import { LegalLanguageNotice } from '@/components/ui/legal-language-notice';

export const metadata: Metadata = {
  title: 'Politique de confidentialité',
  description:
    'Comment Visago.ma traite et protège les données nécessaires à la préparation du dossier.',
};

export default function PrivacyPage() {
  return (
    <section className="flow-page">
      <article className="page-wrap legal-shell legal-card">
        <LegalLanguageNotice />
        <p className="eyebrow">Vos données, vos droits</p>
        <h1>Politique de confidentialité</h1>
        <p>Dernière mise à jour : [À COMPLÉTER]</p>

        <h2>Responsable du traitement</h2>
        <p className="legal-placeholder">
          [À COMPLÉTER : nom de la société, adresse et coordonnées de contact.]
        </p>

        <h2>Pourquoi vos données sont utilisées</h2>
        <p>
          Vos informations sont utilisées uniquement pour préparer, vérifier et suivre votre dossier
          de demande de visa, communiquer avec vous à ce sujet et répondre à vos demandes relatives
          à vos données.
        </p>

        <h2>Catégories de données</h2>
        <ul>
          <li>
            Identité et coordonnées : nom, prénom, e-mail, téléphone et informations de contact.
          </li>
          <li>Projet de voyage : dates et renseignements utiles à la préparation du dossier.</li>
          <li>Documents : passeport, CIN, photo et justificatifs complémentaires.</li>
          <li>Consentement, étapes du dossier et échanges liés à son accompagnement.</li>
        </ul>

        <h2>Pré-contrôle automatisé</h2>
        <p>
          Les documents peuvent être analysés par un service de pré-contrôle automatisé fourni par
          un prestataire d’intelligence artificielle soumis à des obligations de confidentialité.
          Cette analyse est indicative. Elle n’accepte ni ne refuse une demande : un conseiller
          examine le dossier et les autorités consulaires prennent seules la décision de visa.
        </p>

        <h2>Accès et prestataires</h2>
        <p>
          Les personnes habilitées à préparer votre dossier y accèdent selon leurs fonctions. Des
          prestataires d’hébergement, de stockage sécurisé et de pré-contrôle peuvent traiter les
          données nécessaires à leurs services, avec des obligations de confidentialité et de
          sécurité.
        </p>

        <h2>Durée de conservation</h2>
        <p>
          Les documents sont supprimés 90 jours après la décision finale relative au dossier. Les
          informations restantes sont conservées uniquement pendant la durée nécessaire aux
          obligations applicables et au traitement des demandes liées à vos droits.
        </p>

        <h2>Vos droits</h2>
        <p>
          Vous pouvez demander l’accès, la rectification, l’opposition ou l’effacement de vos
          données. Pour exercer ces droits, contactez-nous à l’adresse indiquée dans les mentions
          légales : <span className="legal-placeholder">[À COMPLÉTER : e-mail de contact]</span>.
          Une demande de suppression est prise en charge dans un délai maximal de 30 jours.
        </p>

        <h2>Suivi du dossier</h2>
        <p>
          La référence seule ne donne pas accès à votre dossier. Le suivi demande aussi un code à
          usage unique transmis à l’adresse e-mail ou au numéro associé au dossier.
        </p>
      </article>
    </section>
  );
}
