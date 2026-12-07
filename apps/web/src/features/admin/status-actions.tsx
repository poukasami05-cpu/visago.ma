'use client';

import { useEffect, useState } from 'react';
import type { ApplicationStatus } from '@visago/shared-types';
import {
  getRoleAllowedTransitions,
  type AdminApplicationDetail,
  type AdminSession,
} from '@/lib/admin-types';
import { adminApiClient } from '@/lib/api-client';
import { useMessages } from '@/lib/use-messages';

interface StatusActionsProps {
  readonly detail: AdminApplicationDetail;
  readonly session: AdminSession;
  readonly onUpdated: (detail: AdminApplicationDetail) => void;
}

export function StatusActions({ detail, session, onUpdated }: StatusActionsProps) {
  const { messages } = useMessages();
  const copy = messages.admin.detail;
  const statusLabels = messages.admin.statuses;
  const allowed = getRoleAllowedTransitions(detail.status, session.role);
  const [target, setTarget] = useState<ApplicationStatus | null>(null);
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!target) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && !busy) setTarget(null);
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [target, busy]);

  function open(targetStatus: ApplicationStatus) {
    setTarget(targetStatus);
    setReason('');
    setMessage('');
    setError('');
    setSuccess('');
  }

  async function confirm() {
    if (!target) return;
    if (target === 'CLOSED' && !reason.trim()) {
      setError(copy.reasonRequired);
      return;
    }
    if (target === 'ACTION_REQUIRED' && !message.trim()) {
      setError(copy.messageRequired);
      return;
    }
    setError('');
    setBusy(true);
    try {
      const updated = await adminApiClient.updateStatus(
        detail.id,
        {
          to: target,
          reason: reason.trim() || undefined,
          messageToClient: message.trim() || undefined,
        },
        session,
      );
      onUpdated(updated);
      setSuccess(copy.statusUpdated);
      setTarget(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : messages.errors.generic);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="admin-status-title" className="admin-card admin-status-actions">
      <h3 className="admin-section-title" id="admin-status-title">
        {copy.statusTitle}
      </h3>
      {allowed.length === 0 ? (
        <p className="admin-muted">{copy.noTransitions}</p>
      ) : (
        <div className="admin-status-buttons">
          {allowed.map((status) => (
            <button
              className="button button-outline"
              key={status}
              onClick={() => open(status)}
              type="button"
            >
              {copy.transitionTo.replace('{status}', statusLabels[status])}
            </button>
          ))}
        </div>
      )}
      {success && (
        <p className="admin-success" role="status">
          {success}
        </p>
      )}

      {target && (
        <div className="admin-modal-backdrop">
          <div
            aria-labelledby="admin-status-modal-title"
            aria-modal="true"
            className="admin-modal"
            role="dialog"
          >
            <h3 id="admin-status-modal-title">{copy.confirmTitle}</h3>
            <p className="admin-muted">
              {copy.confirmBody
                .replace('{from}', statusLabels[detail.status])
                .replace('{to}', statusLabels[target])}
            </p>
            <div className="admin-field">
              <label htmlFor="admin-status-reason">{copy.reasonLabel}</label>
              <textarea
                id="admin-status-reason"
                onChange={(event) => setReason(event.target.value)}
                value={reason}
              />
            </div>
            <div className="admin-field">
              <label htmlFor="admin-status-message">{copy.messageToClient}</label>
              <textarea
                autoFocus
                id="admin-status-message"
                onChange={(event) => setMessage(event.target.value)}
                placeholder={copy.messagePlaceholder}
                value={message}
              />
            </div>
            {error && (
              <p className="admin-alert" role="alert">
                {error}
              </p>
            )}
            <div className="admin-modal-actions">
              <button
                className="button button-primary"
                disabled={busy}
                onClick={() => void confirm()}
                type="button"
              >
                {busy ? copy.working : copy.confirm}
              </button>
              <button
                className="button button-outline"
                disabled={busy}
                onClick={() => setTarget(null)}
                type="button"
              >
                {copy.cancel}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
