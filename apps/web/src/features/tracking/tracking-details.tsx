'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { getPack, type ApplicationStatus } from '@visago/shared-types';
import { apiClient } from '@/lib/api-client';
import type { TrackingRecord } from '@/lib/api-types';
import { useMessages } from '@/lib/use-messages';
import { translateValidationMessage } from '@/lib/i18n';

const timeline: readonly ApplicationStatus[] = [
  'SUBMITTED',
  'AI_REVIEWING',
  'ADVISOR_REVIEW',
  'READY_FOR_DEPOSIT',
  'COMPLETED',
];

function getTimelineIndex(status: ApplicationStatus): number {
  const index = timeline.findIndex((step) => step === status);
  if (status === 'ACTION_REQUIRED') return 2;
  if (status === 'CLOSED') return timeline.length - 1;
  return Math.max(index, 0);
}

export function TrackingDetails({ reference }: { readonly reference: string }) {
  const reduceMotion = useReducedMotion();
  const router = useRouter();
  const { locale, messages } = useMessages();
  const copy = messages.tracking;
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
      setError(
        cause instanceof Error
          ? translateValidationMessage(cause.message, locale)
          : messages.errors.generic,
      );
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
      <div aria-label={copy.loadingLabel} className="tracking-card tracking-loading" role="status">
        {copy.loading}
      </div>
    );
  }

  if (!record) {
    return (
      <div className="tracking-card">
        <p className="tracking-error" role="alert">
          {error || copy.none}
        </p>
        <button className="button button-primary" onClick={() => void loadTracking()} type="button">
          {copy.retry}
        </button>
      </div>
    );
  }

  const currentIndex = getTimelineIndex(record.status);
  const pack = getPack(record.packId);
  const dateLocale = locale === 'en' ? 'en-GB' : 'fr-MA';
  const date = new Intl.DateTimeFormat(dateLocale, { dateStyle: 'long' }).format(
    new Date(record.createdAt),
  );

  return (
    <div className="tracking-shell">
      <section className="tracking-card">
        <div className="tracking-header">
          <div>
            <p className="eyebrow">
              {copy.createdLabel}{' '}
              <bdi className="ltr-isolate" dir="ltr">
                {date}
              </bdi>
            </p>
            <h2>{copy.application}</h2>
            <span className="tracking-reference ltr-isolate" dir="ltr">
              {record.reference}
            </span>
          </div>
          <span
            className={`status-pill${record.status === 'COMPLETED' ? ' status-done' : ''}${record.status === 'ACTION_REQUIRED' || record.status === 'CLOSED' ? ' status-action' : ''}`}
          >
            {copy.statusLabels[record.status]}
          </span>
        </div>
        <p className="field-hint">
          {messages.landing.packName[pack.id]} ·{' '}
          <bdi className="ltr-isolate" dir="ltr">
            {pack.priceMad.toLocaleString('en-MA')} {messages.landing.currencyLabel}
          </bdi>
        </p>
        <ol aria-label={copy.timeline} className="tracking-timeline">
          {timeline.map((status, index) => (
            <motion.li
              animate={{ opacity: index <= currentIndex ? 1 : 0.55 }}
              className={`timeline-step${index < currentIndex ? ' is-complete' : ''}${index === currentIndex ? ' is-current' : ''}`}
              key={status}
              transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
            >
              {index === 0 && (
                <motion.span
                  animate={{ scaleY: currentIndex / (timeline.length - 1) }}
                  aria-hidden="true"
                  className="timeline-progress-fill"
                  initial={{ scaleY: reduceMotion ? currentIndex / (timeline.length - 1) : 0 }}
                  style={{ height: `${(timeline.length - 1) * 66}px`, transformOrigin: 'top' }}
                  transition={{ duration: reduceMotion ? 0 : 0.24, ease: 'easeOut' }}
                />
              )}
              <span aria-hidden="true" className="timeline-marker">
                ✓
              </span>
              <span>
                <strong>{copy.statuses[index]}</strong>
                {index === currentIndex && <small>{copy.current}</small>}
              </span>
            </motion.li>
          ))}
        </ol>
        {record.status === 'ACTION_REQUIRED' && (
          <p className="tracking-error" role="status">
            {copy.actionRequired}
          </p>
        )}
        {record.status === 'CLOSED' && (
          <p className="tracking-error" role="status">
            {copy.closed}
          </p>
        )}
        <h3>{copy.documents}</h3>
        <div className="tracking-documents">
          {record.documents.map((document) => (
            <div className="tracking-document" key={document.slot}>
              <span>{messages.landing.slots[document.slot].label}</span>
              <small>
                {document.status === 'RECEIVED'
                  ? copy.received
                  : document.status === 'ACTION_REQUIRED'
                    ? copy.toComplete
                    : copy.waiting}
              </small>
            </div>
          ))}
        </div>
        {record.aiSummary && <p className="tracking-summary">{record.aiSummary}</p>}
        {record.advisorMessages.length > 0 && (
          <section className="advisor-messages">
            <h3>{copy.advisorMessages}</h3>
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
          {copy.refresh} <span aria-hidden="true">↻</span>
        </button>
      </section>
    </div>
  );
}
