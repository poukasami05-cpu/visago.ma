'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { getPack, type ApplicationStatus } from '@visago/shared-types';
import { getAdminSession } from '@/lib/admin-auth';
import type { AdminApplicationDetail } from '@/lib/admin-types';
import { AdminApiError, adminApiClient } from '@/lib/api-client';
import { MOCK_ADVISORS } from '@/lib/mock/admin-data';
import { useMessages } from '@/lib/use-messages';
import { AiReportPanel } from './ai-report-panel';
import { AuditTimeline } from './audit-timeline';
import { DocumentViewer } from './document-viewer';
import { NotesPanel } from './notes-panel';
import { PaymentsPanel } from './payments-panel';
import { StatusActions } from './status-actions';

function statusPillClass(status: ApplicationStatus): string {
  if (status === 'COMPLETED') return 'status-pill status-done';
  if (status === 'ACTION_REQUIRED' || status === 'CLOSED') return 'status-pill status-action';
  return 'status-pill';
}

export function AdminDossierDetail({ id }: { readonly id: string }) {
  const { locale, messages } = useMessages();
  const copy = messages.admin.detail;
  const statusLabels = messages.admin.statuses;
  const session = useMemo(() => getAdminSession(), []);
  const [detail, setDetail] = useState<AdminApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [forbidden, setForbidden] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(null);
  const [advisorSelection, setAdvisorSelection] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [assignNotice, setAssignNotice] = useState('');
  const [assignError, setAssignError] = useState('');

  const load = useCallback(async () => {
    const actor = getAdminSession();
    if (!actor) return;
    setLoading(true);
    setError('');
    setForbidden(false);
    setNotFound(false);
    try {
      const result = await adminApiClient.getApplication(id, actor);
      setDetail(result);
      setAdvisorSelection(result.advisor?.id ?? '');
      setSelectedDocumentId((current) => current ?? result.documents[0]?.id ?? null);
    } catch (cause) {
      if (cause instanceof AdminApiError && cause.code === 'FORBIDDEN') {
        setForbidden(true);
      } else if (cause instanceof AdminApiError && cause.code === 'NOT_FOUND') {
        setNotFound(true);
      } else {
        setError(cause instanceof Error ? cause.message : messages.errors.generic);
      }
    } finally {
      setLoading(false);
    }
  }, [id, messages.errors.generic]);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedDocument = useMemo(() => {
    if (!detail) return null;
    return (
      detail.documents.find((document) => document.id === selectedDocumentId) ??
      detail.documents[0] ??
      null
    );
  }, [detail, selectedDocumentId]);

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale === 'ar' ? 'ar-MA' : locale === 'en' ? 'en-GB' : 'fr-MA', {
        dateStyle: 'medium',
      }),
    [locale],
  );

  if (!session) return null;

  if (loading) {
    return (
      <div className="admin-dossier">
        <Link className="admin-back" href={`/${locale}/admin/dashboard`}>
          ← {copy.back}
        </Link>
        <div className="admin-card admin-state" role="status">
          {copy.loading}
          <div className="admin-skeleton-list" aria-hidden="true">
            {[0, 1, 2, 3].map((row) => (
              <span className="admin-skeleton" key={row} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (forbidden) {
    return (
      <div className="admin-dossier">
        <Link className="admin-back" href={`/${locale}/admin/dashboard`}>
          ← {copy.back}
        </Link>
        <div className="admin-card admin-state" role="alert">
          <h2 className="admin-section-title">{copy.forbiddenTitle}</h2>
          <p>{copy.forbiddenCopy}</p>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="admin-dossier">
        <Link className="admin-back" href={`/${locale}/admin/dashboard`}>
          ← {copy.back}
        </Link>
        <div className="admin-card admin-state">
          <p>{copy.notFound}</p>
        </div>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="admin-dossier">
        <Link className="admin-back" href={`/${locale}/admin/dashboard`}>
          ← {copy.back}
        </Link>
        <div className="admin-card admin-state" role="alert">
          <p>{error || copy.error}</p>
          <button className="button button-primary" onClick={() => void load()} type="button">
            {copy.retry}
          </button>
        </div>
      </div>
    );
  }

  const pack = getPack(detail.packId);

  async function handleAssign() {
    const actor = getAdminSession();
    if (!actor || !detail) return;
    setAssigning(true);
    setAssignError('');
    setAssignNotice('');
    try {
      const updated = await adminApiClient.assignAdvisor(
        detail.id,
        advisorSelection || null,
        actor,
      );
      setDetail(updated);
      setAssignNotice(copy.assigned);
    } catch (cause) {
      setAssignError(cause instanceof Error ? cause.message : messages.errors.generic);
    } finally {
      setAssigning(false);
    }
  }

  return (
    <div className="admin-dossier">
      <Link className="admin-back" href={`/${locale}/admin/dashboard`}>
        ← {copy.back}
      </Link>

      <section className="admin-card admin-dossier-header">
        <div className="admin-dossier-header-top">
          <div>
            <p className="eyebrow">
              {copy.referenceLabel}{' '}
              <bdi className="ltr-isolate" data-testid="admin-dossier-reference" dir="ltr">
                {detail.reference}
              </bdi>
            </p>
            <h2 className="admin-dossier-title">{detail.applicantName}</h2>
          </div>
          <span className={statusPillClass(detail.status)} data-testid="admin-status-pill">
            {statusLabels[detail.status]}
          </span>
        </div>
        <dl className="admin-meta-grid">
          <div>
            <dt>{copy.packLabel}</dt>
            <dd>{messages.landing.packName[pack.id]}</dd>
          </div>
          <div>
            <dt>{copy.advisorLabel}</dt>
            <dd>{detail.advisor?.name ?? copy.unassigned}</dd>
          </div>
          <div>
            <dt>{copy.createdOn}</dt>
            <dd>
              <bdi className="ltr-isolate" dir="ltr">
                {dateFormatter.format(new Date(detail.createdAt))}
              </bdi>
            </dd>
          </div>
          <div>
            <dt>{copy.updatedOn}</dt>
            <dd>
              <bdi className="ltr-isolate" dir="ltr">
                {dateFormatter.format(new Date(detail.updatedAt))}
              </bdi>
            </dd>
          </div>
        </dl>

        {session.role === 'ADMIN' && (
          <div className="admin-assign">
            <div className="admin-field">
              <label htmlFor="admin-assign-advisor">{copy.assignLabel}</label>
              <select
                id="admin-assign-advisor"
                onChange={(event) => setAdvisorSelection(event.target.value)}
                value={advisorSelection}
              >
                <option value="">{copy.unassigned}</option>
                {MOCK_ADVISORS.map((advisor) => (
                  <option key={advisor.id} value={advisor.id}>
                    {advisor.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              className="button button-outline"
              disabled={assigning}
              onClick={() => void handleAssign()}
              type="button"
            >
              {assigning ? copy.working : copy.assign}
            </button>
            {assignNotice && (
              <p className="admin-success" role="status">
                {assignNotice}
              </p>
            )}
            {assignError && (
              <p className="admin-alert" role="alert">
                {assignError}
              </p>
            )}
          </div>
        )}

        <div className="admin-tracking-link">
          <Link href={`/${locale}/suivi/${detail.reference}`}>{copy.openTracking}</Link>
          <small>{copy.clientTrackingHint}</small>
        </div>
        <p className="admin-demo-note">{copy.demoDataNote}</p>
      </section>

      <div className="admin-dossier-grid">
        <div className="admin-dossier-main">
          <section aria-labelledby="admin-applicant-title" className="admin-card admin-applicant">
            <h3 className="admin-section-title" id="admin-applicant-title">
              {copy.applicantTitle}
            </h3>
            <dl className="admin-applicant-grid">
              <div>
                <dt>{messages.form.field.firstName.label}</dt>
                <dd>{detail.applicant.firstName}</dd>
              </div>
              <div>
                <dt>{messages.form.field.lastName.label}</dt>
                <dd>{detail.applicant.lastName}</dd>
              </div>
              <div>
                <dt>{copy.phone}</dt>
                <dd>
                  <bdi className="ltr-isolate" dir="ltr">
                    {detail.applicant.phone}
                  </bdi>
                </dd>
              </div>
              <div>
                <dt>{copy.email}</dt>
                <dd>
                  <bdi className="ltr-isolate" data-testid="admin-applicant-email" dir="ltr">
                    {detail.applicant.email}
                  </bdi>
                </dd>
              </div>
              <div>
                <dt>{copy.city}</dt>
                <dd>{detail.applicant.city ?? '—'}</dd>
              </div>
              <div>
                <dt>{copy.birthDate}</dt>
                <dd>
                  <bdi className="ltr-isolate" dir="ltr">
                    {detail.applicant.birthDate ?? '—'}
                  </bdi>
                </dd>
              </div>
              <div>
                <dt>{copy.nationality}</dt>
                <dd>
                  <bdi className="ltr-isolate" dir="ltr">
                    {detail.applicant.nationality ?? '—'}
                  </bdi>
                </dd>
              </div>
            </dl>
          </section>

          <div className="admin-document-grid">
            <DocumentViewer
              detail={detail}
              onSelect={setSelectedDocumentId}
              onUpdated={setDetail}
              selectedId={selectedDocument?.id ?? null}
              session={session}
            />
            <AiReportPanel document={selectedDocument} />
          </div>

          <NotesPanel detail={detail} onUpdated={setDetail} session={session} />
          <PaymentsPanel detail={detail} onUpdated={setDetail} session={session} />
        </div>

        <aside className="admin-dossier-side">
          <StatusActions detail={detail} onUpdated={setDetail} session={session} />
          <AuditTimeline detail={detail} />
        </aside>
      </div>
    </div>
  );
}
