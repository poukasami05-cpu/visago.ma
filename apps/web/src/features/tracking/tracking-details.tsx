'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { usePathname, useRouter } from 'next/navigation';
import { STATUS_LABELS_FR, getPack, type ApplicationStatus } from '@visago/shared-types';
import { apiClient } from '@/lib/api-client';
import type { TrackingRecord } from '@/lib/api-types';

const timeline: readonly { status: ApplicationStatus; label: string }[] = [
  { status: 'SUBMITTED', label: 'Dossier soumis' },
  { status: 'AI_REVIEWING', label: 'Pré-contrôle des documents' },
  { status: 'ADVISOR_REVIEW', label: 'Vérification par un conseiller' },
  { status: 'READY_FOR_DEPOSIT', label: 'Prêt pour le dépôt' },
  { status: 'COMPLETED', label: 'Dossier terminé' },
];

function getTimelineIndex(status: ApplicationStatus): number {
  const index = timeline.findIndex((step) => step.status === status);
  if (status === 'ACTION_REQUIRED') return 2;
  if (status === 'CLOSED') return timeline.length - 1;
  return Math.max(index, 0);
}

export function TrackingDetails({ reference }: { readonly reference: string }) {
  const reduceMotion = useReducedMotion();
  const router = useRouter();
  const locale = usePathname().split('/')[1] || 'fr';
  const [record, setRecord] = useState<TrackingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTracking = useCallback(async () => {
    const token = sessionStorage.getItem(`visago-tracking:${reference}`);
    if (!token) {
      router.replace(`/${locale}/suivi?reference=${encodeURIComponent(reference)}`);
      return;
    }
    setError('');
    try {
      setRecord(await apiClient.getTracking(reference, token));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Le suivi est indisponible.');
    } finally {
      setLoading(false);
    }
  }, [locale, reference, router]);

  useEffect(() => {
    void loadTracking();
    const timer = window.setInterval(() => void loadTracking(), 30_000);
    return () => window.clearInterval(timer);
  }, [loadTracking]);

  if (loading) {
    return (
      <div
        aria-label="Chargement du dossier"
        className="tracking-card tracking-loading"
        role="status"
      >
        Chargement du suivi sécurisé…
      </div>
    );
  }

  if (!record) {
    return (
      <div className="tracking-card">
        <p className="tracking-error" role="alert">
          {error || 'Aucun dossier à afficher.'}
        </p>
        <button className="button button-primary" onClick={() => void loadTracking()} type="button">
          Réessayer
        </button>
      </div>
    );
  }

  const currentIndex = getTimelineIndex(record.status);
  const pack = getPack(record.packId);
  const date = new Intl.DateTimeFormat('fr-MA', { dateStyle: 'long' }).format(
    new Date(record.createdAt),
  );

  return (
    <div className="tracking-shell">
      <section className="tracking-card">
        <div className="tracking-header">
          <div>
            <p className="eyebrow">Dossier créé le {date}</p>
            <h2>Votre demande</h2>
            <span className="tracking-reference">{record.reference}</span>
          </div>
          <span
            className={`status-pill${record.status === 'COMPLETED' ? ' status-done' : ''}${record.status === 'ACTION_REQUIRED' || record.status === 'CLOSED' ? ' status-action' : ''}`}
          >
            {STATUS_LABELS_FR[record.status]}
          </span>
        </div>
        <p className="field-hint">
          {pack.name} · {pack.priceMad.toLocaleString('fr-MA')} DH
        </p>
        <ol aria-label="Étapes du dossier" className="tracking-timeline">
          {timeline.map((step, index) => (
            <motion.li
              animate={{ opacity: index <= currentIndex ? 1 : 0.55 }}
              className={`timeline-step${index < currentIndex ? ' is-complete' : ''}${index === currentIndex ? ' is-current' : ''}`}
              key={step.status}
              transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
            >
              <span aria-hidden="true" className="timeline-marker">
                ✓
              </span>
              <span>
                <strong>{step.label}</strong>
                {index === currentIndex && <small>Étape actuelle</small>}
              </span>
            </motion.li>
          ))}
        </ol>
        {record.status === 'ACTION_REQUIRED' && (
          <p className="tracking-error" role="status">
            Une action est nécessaire. Contactez votre conseiller pour connaître les pièces à
            compléter.
          </p>
        )}
        {record.status === 'CLOSED' && (
          <p className="tracking-error" role="status">
            Ce dossier est clôturé. Contactez Visago.ma si vous avez une question.
          </p>
        )}
        <h3>Documents</h3>
        <div className="tracking-documents">
          {record.documents.map((document) => (
            <div className="tracking-document" key={document.slot}>
              <span>{document.label}</span>
              <small>
                {document.status === 'RECEIVED'
                  ? 'Reçu'
                  : document.status === 'ACTION_REQUIRED'
                    ? 'À compléter'
                    : 'En attente'}
              </small>
            </div>
          ))}
        </div>
        {record.aiSummary && <p className="tracking-summary">{record.aiSummary}</p>}
        {record.advisorMessages.length > 0 && (
          <section className="advisor-messages">
            <h3>Messages de votre conseiller</h3>
            {record.advisorMessages.map((message) => (
              <p key={`${message.sentAt}-${message.message}`}>{message.message}</p>
            ))}
          </section>
        )}
        <button
          className="text-link tracking-refresh"
          onClick={() => void loadTracking()}
          type="button"
        >
          Actualiser le suivi <span aria-hidden="true">↻</span>
        </button>
      </section>
    </div>
  );
}
