"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { LandingOffers } from '@/components/sections/landing-offers';

const steps = [
  ['01', 'Choisissez votre pack', 'Un accompagnement adapté à votre projet et à vos besoins.'],
  ['02', 'Transmettez vos documents', 'Déposez vos pièces dans un espace privé et sécurisé.'],
  [
    '03',
    'Préparez votre dépôt',
    'Un conseiller vérifie votre dossier et vous guide pour la suite.',
  ],
];

function Arrow() {
  return <span aria-hidden="true">↗</span>;
}

export function LandingPage() {
  const locale = usePathname().split('/')[1] || 'fr';
  const reduceMotion = useReducedMotion();
  const revealDuration = reduceMotion ? 0 : 0.24;

  return (
    <>
      <section className="hero">
        <div className="page-wrap hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-dot" /> Votre projet mérite un dossier bien préparé
            </p>
            <h1>
              Le bon départ
              <br />
              pour <em>votre visa.</em>
            </h1>
            <p className="hero-intro">
              Des démarches plus claires, des documents bien préparés et un conseiller à vos côtés à
              chaque étape.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary" href={`/${locale}/demande?pack=premium`}>
                Préparer mon dossier <Arrow />
              </Link>
              <Link className="button button-quiet" href={`/${locale}#accompagnement`}>
                Découvrir comment ça marche
              </Link>
            </div>
            <div className="hero-note">
              <span aria-hidden="true" className="avatar-stack">
                <i>V</i>
                <i>+</i>
              </span>
              <span>
                <strong>Un accompagnement humain</strong>
                <small>Clair, attentif et adapté à votre projet.</small>
              </span>
            </div>
          </div>
          <div
            aria-label="Illustration d’un dossier de voyage en préparation"
            className="hero-art"
            role="img"
          >
            <div className="art-sun" />
            <div className="art-window">
              <div className="art-arch">
                <span />
              </div>
            </div>
            <div className="art-flight">
              <span>✦</span>
              <i />
            </div>
            <div className="passport-card">
              <div className="passport-emblem">✦</div>
              <span className="passport-kicker">DOCUMENT DE VOYAGE</span>
              <strong>
                Votre prochain
                <br />
                chapitre commence ici.
              </strong>
              <div className="passport-lines">
                <i />
                <i />
                <i />
              </div>
              <small>MAROC · VISAGO.MA</small>
            </div>
            <div className="art-stamp">
              DOSSIER
              <br />
              <b>EN PRÉPARATION</b>
              <span>✳</span>
            </div>
            <div className="art-caption">
              <span className="caption-dot" /> Chaque étape, en toute clarté
            </div>
          </div>
        </div>
        <div className="hero-bottom page-wrap">
          <span>Votre projet de voyage, notre savoir-faire</span>
          <span className="hero-bottom-line" />
          <span>Visago.ma · Maroc</span>
        </div>
      </section>

      <section aria-label="Nos engagements" className="trust-strip">
        <div className="page-wrap trust-grid">
          <div>
            <span className="trust-icon">✳</span>
            <span>
              <strong>Un regard humain</strong>
              <small>Un conseiller suit votre dossier.</small>
            </span>
          </div>
          <div>
            <span className="trust-icon">⌑</span>
            <span>
              <strong>Documents protégés</strong>
              <small>Un espace privé pour vos pièces.</small>
            </span>
          </div>
          <div>
            <span className="trust-icon">↗</span>
            <span>
              <strong>Suivi transparent</strong>
              <small>Consultez les étapes à tout moment.</small>
            </span>
          </div>
        </div>
      </section>

      <section className="section section-process" id="accompagnement">
        <div className="page-wrap">
          <div className="section-heading">
            <p className="eyebrow">Simplement, étape par étape</p>
            <h2>
              Vous avancez.
              <br />
              <em>On vous accompagne.</em>
            </h2>
            <p>Un parcours pensé pour vous aider à préparer un dossier complet et cohérent.</p>
          </div>
          <motion.div className="steps-grid" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={{ visible: { transition: { staggerChildren: reduceMotion ? 0 : 0.07 } } }}>
            {steps.map(([number, title, copy]) => (
              <motion.article className="step-card" key={number} variants={{ hidden: { opacity: reduceMotion ? 1 : 0, y: reduceMotion ? 0 : 12 }, visible: { opacity: 1, y: 0, transition: { duration: revealDuration, ease: 'easeOut' } } }}>
                <span className="step-number">{number}</span>
                <div aria-hidden="true" className="step-icon">
                  {number === '01' ? '◇' : number === '02' ? '▤' : '↗'}
                </div>
                <h3>{title}</h3>
                <p>{copy}</p>
              </motion.article>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="section why-section">
        <div className="page-wrap why-grid">
          <div className="why-visual">
            <div className="why-card">
              <span className="why-card-mark">v.</span>
              <small>VOTRE DOSSIER</small>
              <strong>
                Préparé avec
                <br />
                attention.
              </strong>
              <span className="why-card-line" />
              <span className="why-card-meta">MAROC · DEPUIS CHEZ VOUS</span>
            </div>
            <span className="why-orbit orbit-one" />
            <span className="why-orbit orbit-two" />
          </div>
          <div className="why-copy">
            <p className="eyebrow">Pourquoi Visago.ma</p>
            <h2>
              Un dossier solide,
              <br />
              <em>l’esprit plus léger.</em>
            </h2>
            <p>
              Chaque situation est différente. Nous vous aidons à rassembler et vérifier les pièces,
              avec un suivi lisible et des explications simples.
            </p>
            <ul className="check-list">
              <li>
                <span>✓</span> Des étapes expliquées clairement
              </li>
              <li>
                <span>✓</span> Un conseiller, pas une réponse automatique
              </li>
              <li>
                <span>✓</span> Vos documents accessibles aux seules personnes habilitées
              </li>
            </ul>
            <Link className="text-link" href={`/${locale}/demande`}>
              Commencer ma demande <Arrow />
            </Link>
          </div>
        </div>
      </section>
      <LandingOffers />
    </>
  );
}
