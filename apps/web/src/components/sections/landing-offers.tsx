'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { DOCUMENT_SLOT_LIST, PACKS, getPack } from '@visago/shared-types';
import { ReviewsSection } from '@/components/sections/reviews-section';
import { useMessages } from '@/lib/use-messages';

function Arrow() {
  return (
    <span aria-hidden="true" className="directional-icon">
      ↗
    </span>
  );
}

export function LandingOffers() {
  const locale = usePathname().split('/')[1] || 'fr';
  const { messages } = useMessages();
  const copy = messages.landing;
  const goldPrice = getPack('gold').priceMad;
  const reduceMotion = useReducedMotion();
  return (
    <>
      <section className="section documents-section">
        <div className="page-wrap">
          <div className="section-heading section-heading-center">
            <p className="eyebrow">{copy.documentsEyebrow}</p>
            <h2>
              {copy.documentsTitleA}
              <br />
              <em>{copy.documentsTitleB}</em>
            </h2>
            <p>{copy.documentsIntro}</p>
          </div>
          <div className="documents-grid">
            {DOCUMENT_SLOT_LIST.map((document, index) => (
              <article className="document-card" key={document.slot}>
                <span className="document-index">0{index + 1}</span>
                <span aria-hidden="true" className="document-symbol">
                  {['◉', '▣', '▤', '▤', '＋'][index]}
                </span>
                <div>
                  <h3>{copy.slots[document.slot].label}</h3>
                  <p>{copy.slots[document.slot].description}</p>
                </div>
                <span className={document.required ? 'required-tag' : 'optional-tag'}>
                  {document.required ? copy.required : copy.optional}
                </span>
              </article>
            ))}
          </div>
          <p className="document-footnote">{copy.documentFootnote}</p>
        </div>
      </section>

      <section className="section packs-section" id="packs">
        <div className="page-wrap">
          <div className="section-heading section-heading-center">
            <p className="eyebrow">{copy.packsEyebrow}</p>
            <h2>
              {copy.packsTitleA}
              <br />
              <em>{copy.packsTitleB}</em>
            </h2>
            <p>{copy.packsIntro}</p>
          </div>
          <div className="packs-grid">
            {PACKS.filter((pack) => !pack.vip).map((pack) => (
              <motion.article
                className={pack.recommended ? 'pack-card pack-recommended' : 'pack-card'}
                key={pack.id}
                whileHover={reduceMotion ? undefined : { y: -4, scale: 1.015 }}
                transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
              >
                {pack.recommended && <span className="pack-ribbon">{copy.recommended}</span>}
                <p className="pack-name">{copy.packName[pack.id]}</p>
                <p className="pack-tagline">{copy.packTagline[pack.id]}</p>
                <p className="pack-price">
                  <b className="ltr-isolate" dir="ltr" style={{ fontWeight: 500 }}>
                    {pack.priceMad.toLocaleString('en-MA')} <span>{copy.currencyLabel}</span>
                  </b>
                </p>
                <span className="pack-price-note">{copy.packPriceNote}</span>
                <ul>
                  {copy.packIncludes[pack.id].map((item) => (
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
                  {copy.choosePack} <Arrow />
                </Link>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section className="gold-section">
        <div className="page-wrap gold-card">
          <div className="gold-copy">
            <span className="gold-label">{copy.goldLabel}</span>
            <h2>
              {copy.goldTitleA}
              <br />
              <em>{copy.goldTitleB}</em>
              <br />
              {copy.goldTitleC}
            </h2>
            <p>{copy.goldCopy}</p>
            <Link className="button button-gold" href={`/${locale}/demande?pack=gold`}>
              {copy.goldAction} <Arrow />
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
            <b className="ltr-isolate" dir="ltr" style={{ fontWeight: 500 }}>
              {goldPrice.toLocaleString('en-MA')} <span>{copy.currencyLabel}</span>
            </b>
            <small>{copy.goldPack}</small>
          </p>
        </div>
      </section>

      <section className="section promise-section">
        <div className="page-wrap promise-grid">
          <div>
            <p className="eyebrow">{copy.promiseEyebrow}</p>
            <h2>
              {copy.promiseTitleA}
              <br />
              <em>{copy.promiseTitleB}</em>
            </h2>
          </div>
          <p>{copy.promiseCopy}</p>
        </div>
      </section>

      <ReviewsSection />

      <section className="section faq-section">
        <div className="page-wrap faq-grid">
          <div>
            <p className="eyebrow">{copy.faqEyebrow}</p>
            <h2>
              {copy.faqTitleA}
              <br />
              <em>{copy.faqTitleB}</em>
            </h2>
            <p>{copy.faqIntro}</p>
            <Link className="text-link" href={`/${locale}/demande`}>
              {copy.faqAction} <Arrow />
            </Link>
          </div>
          <div className="faq-list">
            {copy.faq.map(({ question, answer }) => (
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
            <p className="eyebrow">{copy.ctaEyebrow}</p>
            <h2>
              {copy.ctaTitleA}
              <br />
              <em>{copy.ctaTitleB}</em>
            </h2>
          </div>
          <Link className="button button-primary" href={`/${locale}/demande?pack=premium`}>
            {copy.ctaAction} <Arrow />
          </Link>
        </div>
      </section>
    </>
  );
}
