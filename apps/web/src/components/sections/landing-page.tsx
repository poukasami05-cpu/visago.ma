'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { LandingOffers } from '@/components/sections/landing-offers';
import { useMessages } from '@/lib/use-messages';

function Arrow() {
  return (
    <span aria-hidden="true" className="directional-icon">
      ↗
    </span>
  );
}

export function LandingPage() {
  const { locale, messages } = useMessages();
  const copy = messages.landing;
  const reduceMotion = useReducedMotion();
  const revealDuration = reduceMotion ? 0 : 0.24;

  return (
    <>
      <section className="hero">
        <div className="page-wrap hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-dot" /> {copy.heroEyebrow}
            </p>
            <h1>
              {copy.heroTitleA}
              <br />
              <em>{copy.heroTitleB}</em>
            </h1>
            <p className="hero-intro">{copy.heroIntro}</p>
            <div className="hero-actions">
              <Link className="button button-primary" href={`/${locale}/demande?pack=premium`}>
                {copy.heroPrimary} <Arrow />
              </Link>
              <Link className="button button-quiet" href={`/${locale}#accompagnement`}>
                {copy.heroSecondary}
              </Link>
            </div>
            <div className="hero-note">
              <span aria-hidden="true" className="avatar-stack">
                <i>V</i>
                <i>+</i>
              </span>
              <span>
                <strong>{copy.humanTitle}</strong>
                <small>{copy.humanCopy}</small>
              </span>
            </div>
          </div>
          <div aria-label={copy.heroAlt} className="hero-art" role="img">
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
              <span className="passport-kicker">{copy.heroPassportKicker}</span>
              <strong>{copy.heroPassportTitle}</strong>
              <div className="passport-lines">
                <i />
                <i />
                <i />
              </div>
              <small>{copy.heroPassportMeta}</small>
            </div>
            <div className="art-stamp">
              {copy.heroStamp}
              <br />
              <b>{copy.heroStampStatus}</b>
              <span>✳</span>
            </div>
            <div className="art-caption">
              <span className="caption-dot" /> {copy.heroCaption}
            </div>
          </div>
        </div>
        <div className="hero-bottom page-wrap">
          <span>{copy.heroBottomA}</span>
          <span className="hero-bottom-line" />
          <span>Visago.ma · {copy.heroBottomB}</span>
        </div>
      </section>

      <section aria-label={copy.trustLabel} className="trust-strip">
        <div className="page-wrap trust-grid">
          {copy.trust.map((item, index) => (
            <div key={item.title}>
              <span aria-hidden="true" className="trust-icon">
                {['✳', '⌑', '↗'][index]}
              </span>
              <span>
                <strong>{item.title}</strong>
                <small>{item.copy}</small>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="section section-process" id="accompagnement">
        <div className="page-wrap">
          <div className="section-heading">
            <p className="eyebrow">{copy.stepsEyebrow}</p>
            <h2>
              {copy.stepsTitleA}
              <br />
              <em>{copy.stepsTitleB}</em>
            </h2>
            <p>{copy.stepsIntro}</p>
          </div>
          <motion.div
            className="steps-grid"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={{ visible: { transition: { staggerChildren: reduceMotion ? 0 : 0.07 } } }}
          >
            {copy.steps.map((step, index) => (
              <motion.article
                className="step-card"
                key={step.title}
                variants={{
                  hidden: { opacity: reduceMotion ? 1 : 0, y: reduceMotion ? 0 : 12 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: revealDuration, ease: 'easeOut' },
                  },
                }}
              >
                <span className="step-number">0{index + 1}</span>
                <div aria-hidden="true" className="step-icon">
                  {index === 0 ? '◇' : index === 1 ? '▤' : '↗'}
                </div>
                <h3>{step.title}</h3>
                <p>{step.copy}</p>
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
              <small>{copy.whyCardTitle}</small>
              <strong>{copy.whyCardCopy}</strong>
              <span className="why-card-line" />
              <span className="why-card-meta">{copy.whyCardMeta}</span>
            </div>
            <span className="why-orbit orbit-one" />
            <span className="why-orbit orbit-two" />
          </div>
          <div className="why-copy">
            <p className="eyebrow">{copy.whyEyebrow}</p>
            <h2>
              {copy.whyTitleA}
              <br />
              <em>{copy.whyTitleB}</em>
            </h2>
            <p>{copy.whyCopy}</p>
            <ul className="check-list">
              {copy.whyChecks.map((check) => (
                <li key={check}>
                  <span>✓</span> {check}
                </li>
              ))}
            </ul>
            <Link className="text-link" href={`/${locale}/demande`}>
              {copy.whyAction} <Arrow />
            </Link>
          </div>
        </div>
      </section>
      <LandingOffers />
    </>
  );
}
