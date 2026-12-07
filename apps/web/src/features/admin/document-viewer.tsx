'use client';

import { useEffect, useState } from 'react';
import { DOCUMENT_SLOTS } from '@visago/shared-types';
import type { AdminApplicationDetail, AdminDocument, AdminSession } from '@/lib/admin-types';
import { adminApiClient } from '@/lib/api-client';
import { useMessages } from '@/lib/use-messages';

interface DocumentViewerProps {
  readonly detail: AdminApplicationDetail;
  readonly selectedId: string | null;
  readonly onSelect: (documentId: string) => void;
  readonly session: AdminSession;
  readonly onUpdated: (detail: AdminApplicationDetail) => void;
}

const SLOT_ORDER = new Map(DOCUMENT_SLOTS.map((slot, index) => [slot, index]));

function sortedDocuments(documents: readonly AdminDocument[]): AdminDocument[] {
  return [...documents].sort(
    (a, b) => (SLOT_ORDER.get(a.slot) ?? 0) - (SLOT_ORDER.get(b.slot) ?? 0),
  );
}

export function DocumentViewer({
  detail,
  selectedId,
  onSelect,
  session,
  onUpdated,
}: DocumentViewerProps) {
  const { messages } = useMessages();
  const copy = messages.admin.detail;
  const documents = sortedDocuments(detail.documents);
  const selected = documents.find((document) => document.id === selectedId) ?? documents[0] ?? null;
  const [zoom, setZoom] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');

  useEffect(() => {
    setZoom(1);
    setRejecting(false);
    setReason('');
    setError('');
    setSuccess('');
  }, [selected?.id]);

  async function handleStatus(status: 'ACCEPTED' | 'REJECTED') {
    if (!selected) return;
    setError('');
    setSuccess('');
    if (status === 'REJECTED' && !reason.trim()) {
      setError(copy.rejectionRequired);
      return;
    }
    setBusy(true);
    try {
      const updated = await adminApiClient.setDocumentStatus(
        selected.id,
        { status, reason: status === 'REJECTED' ? reason.trim() : undefined },
        session,
      );
      onUpdated(updated);
      setSuccess(status === 'ACCEPTED' ? copy.documentAccepted : copy.documentRejected);
      setRejecting(false);
      setReason('');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : messages.errors.generic);
    } finally {
      setBusy(false);
    }
  }

  async function handleOpen() {
    if (!selected) return;
    try {
      const result = await adminApiClient.getDocumentViewUrl(selected.id, session);
      window.open(result.url, '_blank', 'noopener,noreferrer');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : messages.errors.generic);
    }
  }

  return (
    <section aria-labelledby="admin-documents-title" className="admin-card admin-documents">
      <h3 className="admin-section-title" id="admin-documents-title">
        {copy.documentsTitle}
      </h3>
      {documents.length === 0 ? (
        <p className="admin-muted">{copy.noDocuments}</p>
      ) : (
        <div className="admin-documents-layout">
          <ul className="admin-doc-list">
            {documents.map((document) => (
              <li key={document.id}>
                <button
                  aria-pressed={selected?.id === document.id}
                  className={`admin-doc-list-item${selected?.id === document.id ? ' is-active' : ''}`}
                  onClick={() => onSelect(document.id)}
                  type="button"
                >
                  <span>{document.label}</span>
                  <small>
                    {copy.documentStatuses[document.status]} ·{' '}
                    <bdi className="ltr-isolate" dir="ltr">
                      {document.fileName}
                    </bdi>
                  </small>
                </button>
              </li>
            ))}
          </ul>

          {selected && (
            <div className="admin-doc-preview">
              <div className="admin-doc-preview-head">
                <strong>{selected.label}</strong>
                <span className="admin-doc-status">{copy.documentStatuses[selected.status]}</span>
              </div>

              <div className="admin-doc-stage">
                {selected.previewUrl ? (
                  <img
                    alt={copy.previewAlt.replace('{slot}', selected.label)}
                    src={selected.previewUrl}
                    style={{ transform: `scale(${zoom})` }}
                  />
                ) : (
                  <p className="admin-pdf-fallback">{copy.pdfFallback}</p>
                )}
              </div>

              <div className="admin-zoom" aria-label={copy.zoomReset}>
                <button
                  aria-label={copy.zoomOut}
                  disabled={!selected.previewUrl || zoom <= 1}
                  onClick={() => setZoom((value) => Math.max(1, value - 0.25))}
                  type="button"
                >
                  −
                </button>
                <button
                  aria-label={copy.zoomReset}
                  disabled={!selected.previewUrl}
                  onClick={() => setZoom(1)}
                  type="button"
                >
                  <bdi className="ltr-isolate" dir="ltr">
                    {Math.round(zoom * 100)}%
                  </bdi>
                </button>
                <button
                  aria-label={copy.zoomIn}
                  disabled={!selected.previewUrl || zoom >= 3}
                  onClick={() => setZoom((value) => Math.min(3, value + 0.25))}
                  type="button"
                >
                  +
                </button>
              </div>

              <div className="admin-doc-actions">
                <button
                  className="button button-primary"
                  disabled={busy}
                  onClick={() => void handleStatus('ACCEPTED')}
                  type="button"
                >
                  {copy.accept}
                </button>
                <button
                  className="button button-outline"
                  disabled={busy}
                  onClick={() => {
                    setRejecting(true);
                    setError('');
                    setSuccess('');
                  }}
                  type="button"
                >
                  {copy.reject}
                </button>
                <button className="text-link" onClick={() => void handleOpen()} type="button">
                  {copy.openDocument}
                </button>
              </div>

              {rejecting && (
                <div className="admin-reject-form">
                  <label htmlFor="admin-rejection-reason">{copy.rejectionReason}</label>
                  <textarea
                    id="admin-rejection-reason"
                    onChange={(event) => setReason(event.target.value)}
                    placeholder={copy.rejectionPlaceholder}
                    value={reason}
                  />
                  <div className="admin-doc-actions">
                    <button
                      className="button button-primary"
                      disabled={busy}
                      onClick={() => void handleStatus('REJECTED')}
                      type="button"
                    >
                      {copy.confirm}
                    </button>
                    <button
                      className="button button-outline"
                      onClick={() => {
                        setRejecting(false);
                        setReason('');
                        setError('');
                      }}
                      type="button"
                    >
                      {copy.cancel}
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <p className="admin-alert" role="alert">
                  {error}
                </p>
              )}
              {success && (
                <p className="admin-success" role="status">
                  {success}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
