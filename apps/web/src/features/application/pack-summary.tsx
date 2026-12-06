'use client';

import { getPack, type PackId } from '@visago/shared-types';
import { useMessages } from '@/lib/use-messages';

function SummaryContent({ packId }: { packId: PackId }) {
  const { messages } = useMessages();
  const copy = messages.landing;
  const pack = getPack(packId);
  return (
    <article className="pack-summary">
      <p className="eyebrow">{messages.form.pack}</p>
      <h2>{copy.packName[packId]}</h2>
      <p>{copy.packTagline[packId]}</p>
      <div className="pack-summary-price">
        <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>{pack.priceMad.toLocaleString('en-MA')} {copy.currencyLabel}</span> <small>{copy.packPriceNote}</small>
      </div>
      <ul>
        {copy.packIncludes[packId].map((item) => (
          <li key={item}>
            <span aria-hidden="true">✓</span> {item}
          </li>
        ))}
      </ul>
    </article>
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
        <summary>{messages.form.summaryMobile.replace('{pack}', messages.landing.packShortName[packId])}</summary>
        <SummaryContent packId={packId} />
      </details>
    </aside>
  );
}
