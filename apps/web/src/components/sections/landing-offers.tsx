"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { DOCUMENT_SLOT_LIST, PACKS } from '@visago/shared-types';

const questions = [
  [
    'Visago.ma délivre-t-il des visas ?',
    'Non. Visago.ma prépare les dossiers et accompagne les demandeurs. La décision appartient uniquement aux autorités consulaires.',
  ],
  [
    'Mes documents sont-ils protégés ?',
    'Vos documents sont transmis dans un espace privé. Seules les personnes autorisées à préparer votre dossier y accèdent.',
  ],
  [
    'Puis-je suivre mon dossier ?',
    'Utilisez votre référence et un code à usage unique pour accéder aux étapes de votre dossier.',
  ],
];

function Arrow() {
  return <span aria-hidden="true">↗</span>;
}

export function LandingOffers() {
  const locale = usePathname().split('/')[1] || 'fr';
  const reduceMotion = useReducedMotion();
  return (
    <>
      <section className="section documents-section">
        <div className="page-wrap">
          <div className="section-heading section-heading-center">
            <p className="eyebrow">Les pièces à préparer</p>
            <h2>
              Tout ce qu’il faut,
              <br />
              <em>au même endroit.</em>
            </h2>
            <p>Vous pourrez ajouter vos documents depuis votre espace de demande.</p>
          </div>
          <div className="documents-grid">
            {DOCUMENT_SLOT_LIST.map((document, index) => (
              <article className="document-card" key={document.slot}>
                <span className="document-index">0{index + 1}</span>
                <span aria-hidden="true" className="document-symbol">
                  {['◉', '▣', '▤', '▤', '＋'][index]}
                </span>
                <div>
                  <h3>{document.label}</h3>
                  <p>{document.description}</p>
                </div>
                <span className={document.required ? 'required-tag' : 'optional-tag'}>
                  {document.required ? 'Requis' : 'Optionnel'}
                </span>
              </article>
            ))}
          </div>
          <p className="document-footnote">PDF, JPG ou PNG · 5 Mo maximum par fichier</p>
        </div>
      </section>

      <section className="section packs-section" id="packs">
        <div className="page-wrap">
          <div className="section-heading section-heading-center">
            <p className="eyebrow">Nos formules</p>
            <h2>
              Le bon accompagnement
              <br />
              <em>pour votre projet.</em>
            </h2>
            <p>Choisissez le niveau d’accompagnement qui vous correspond.</p>
          </div>
          <div className="packs-grid">
            {PACKS.filter((pack) => !pack.vip).map((pack) => (
              <motion.article
                className={pack.recommended ? 'pack-card pack-recommended' : 'pack-card'}
                key={pack.id}
                whileHover={reduceMotion ? undefined : { y: -4, scale: 1.015 }}
                transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
              >
                {pack.recommended && <span className="pack-ribbon">LE PLUS CHOISI</span>}
                <p className="pack-name">{pack.name}</p>
                <p className="pack-tagline">{pack.tagline}</p>
                <p className="pack-price">
                  {pack.priceMad.toLocaleString('fr-MA')} <span>DH</span>
                </p>
                <span className="pack-price-note">tarif par dossier</span>
                <ul>
                  {pack.includes.map((item) => (
                    <li key={item}>
                      <span>✓</span>
                      {item}
                    </li>
                  ))}
                </ul>
                <Link
                  className={
                    pack.recommended
                      ? 'button button-primary button-full'
                      : 'button button-outline button-full'
                  }
                  href={`/${locale}/demande?pack=${pack.id}`}
                >
                  Choisir ce pack <Arrow />
                </Link>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section className="gold-section">
        <div className="page-wrap gold-card">
          <div className="gold-copy">
            <span className="gold-label">VISAGO · SERVICE VIP</span>
            <h2>
              Le service VIP :
              <br />
              <em>Déléguez-nous 100 %</em>
              <br />
              de votre demande.
            </h2>
            <p>
              Un accompagnement prioritaire, du premier échange jusqu’à la préparation du dépôt.
            </p>
            <Link className="button button-gold" href={`/${locale}/demande?pack=gold`}>
              Découvrir le Pack Gold <Arrow />
            </Link>
          </div>
          <div aria-hidden="true" className="gold-seal">
            <span>V</span>
            <i>
              GOLD
              <br />
              SERVICE
            </i>
          </div>
          <p className="gold-price">
            3 000 <span>DH</span>
            <small>Pack Gold</small>
          </p>
        </div>
      </section>

      <section className="section promise-section">
        <div className="page-wrap promise-grid">
          <div>
            <p className="eyebrow">Notre engagement</p>
            <h2>
              Du sérieux,
              <br />
              <em>sans promesse impossible.</em>
            </h2>
          </div>
          <p>
            Nous préparons votre dossier et vous accompagnons. Nous ne délivrons pas de visa et ne
            pouvons garantir une décision favorable : seule l’autorité consulaire décide.
          </p>
        </div>
      </section>

      <section className="section faq-section">
        <div className="page-wrap faq-grid">
          <div>
            <p className="eyebrow">Besoin de savoir</p>
            <h2>
              Vos questions,
              <br />
              <em>nos réponses.</em>
            </h2>
            <p>Vous avez une question particulière ? Notre équipe est là pour vous orienter.</p>
            <Link className="text-link" href={`/${locale}/demande`}>
              Parler à un conseiller <Arrow />
            </Link>
          </div>
          <div className="faq-list">
            {questions.map(([question, answer]) => (
              <details key={question}>
                <summary>
                  {question}
                  <span aria-hidden="true">＋</span>
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="page-wrap cta-inner">
          <div>
            <p className="eyebrow">Votre prochain voyage commence ici</p>
            <h2>
              Prêt à préparer
              <br />
              <em>votre dossier ?</em>
            </h2>
          </div>
          <Link className="button button-primary" href={`/${locale}/demande?pack=premium`}>
            Créer mon dossier <Arrow />
          </Link>
        </div>
      </section>
    </>
  );
}
