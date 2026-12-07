'use client';

import { getPack, type PackId } from '@visago/shared-types';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useMessages } from '@/lib/use-messages';

function SummaryContent({ packId }: { packId: PackId }) {
  const { messages } = useMessages();
  const reduceMotion = useReducedMotion();
  const copy = messages.landing;
  const pack = getPack(packId);
  return (
    <AnimatePresence initial={false} mode="wait">
      <motion.article
        animate={{ borderColor: '#A8792F', boxShadow: '0 10px 35px rgb(168 121 47 / 12%)' }}
        className="pack-summary"
        exit={{ opacity: reduceMotion ? 1 : 0, y: reduceMotion ? 0 : -5 }}
        initial={{ opacity: reduceMotion ? 1 : 0, y: reduceMotion ? 0 : 5 }}
        key={packId}
        transition={{ duration: reduceMotion ? 0 : 0.22, ease: 'easeOut' }}
      >
        <motion.span
          animate={{ opacity: 1, scale: 1 }}
          className="pack-selected-badge"
          initial={{ opacity: reduceMotion ? 1 : 0, scale: reduceMotion ? 1 : 0.9 }}
          key={`${packId}-selected`}
          transition={{ duration: reduceMotion ? 0 : 0.18, ease: 'easeOut' }}
        >
          {messages.form.selected}
        </motion.span>
        <p className="eyebrow">{messages.form.pack}</p>
        <h2>{copy.packName[packId]}</h2>
        <p>{copy.packTagline[packId]}</p>
        <div className="pack-summary-price">
          <bdi className="ltr-isolate" dir="ltr">
            {pack.priceMad.toLocaleString('en-MA')} {copy.currencyLabel}
          </bdi>{' '}
          <small>{copy.packPriceNote}</small>
        </div>
        <ul>
          {copy.packIncludes[packId].map((item) => (
            <li key={item}>
              <span aria-hidden="true">✓</span> {item}
            </li>
          ))}
        </ul>
      </motion.article>
    </AnimatePresence>
  );
}

export function PackSummary({ packId }: { packId: PackId }) {
  const { messages } = useMessages();
  return (
    <aside aria-label={messages.form.summary}>
      <div className="pack-summary-desktop">
        <SummaryContent packId={packId} />
      </div>
      <details className="pack-summary-mobile">
        <summary>
          {messages.form.summaryMobile.replace('{pack}', messages.landing.packShortName[packId])}
        </summary>
        <SummaryContent packId={packId} />
      </details>
    </aside>
  );
}
