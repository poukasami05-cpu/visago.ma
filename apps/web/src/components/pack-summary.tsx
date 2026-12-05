import { getPack, type PackId } from '@visago/shared-types';

function SummaryContent({ packId }: { packId: PackId }) {
  const pack = getPack(packId);
  return (
    <article className="pack-summary">
      <p className="eyebrow">Votre formule</p>
      <h2>{pack.name}</h2>
      <p>{pack.tagline}</p>
      <div className="pack-summary-price">
        {pack.priceMad.toLocaleString('fr-MA')} <small>DH / dossier</small>
      </div>
      <ul>
        {pack.includes.map((item) => (
          <li key={item}>
            <span aria-hidden="true">✓</span> {item}
          </li>
        ))}
      </ul>
    </article>
  );
}

export function PackSummary({ packId }: { packId: PackId }) {
  return (
    <aside aria-label="Résumé du pack sélectionné">
      <div className="pack-summary-desktop">
        <SummaryContent packId={packId} />
      </div>
      <details className="pack-summary-mobile">
        <summary>Votre pack : {getPack(packId).shortName}</summary>
        <SummaryContent packId={packId} />
      </details>
    </aside>
  );
}
