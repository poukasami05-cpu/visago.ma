'use client';

import type { AdminApplicationDetail } from '@/lib/admin-types';
import { useMessages } from '@/lib/use-messages';

export function AuditTimeline({ detail }: { readonly detail: AdminApplicationDetail }) {
  const { locale, messages } = useMessages();
  const copy = messages.admin.detail;
  const shell = messages.admin.shell;
  const actionLabels: Readonly<Record<string, string>> = messages.admin.auditActions;
  const dateFormatter = new Intl.DateTimeFormat(
    locale === 'ar' ? 'ar-MA' : locale === 'en' ? 'en-GB' : 'fr-MA',
    { dateStyle: 'medium', timeStyle: 'short' },
  );
  const entries = [...detail.auditLog].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <section aria-labelledby="admin-audit-title" className="admin-card admin-audit">
      <h3 className="admin-section-title" id="admin-audit-title">
        {copy.auditTitle}
      </h3>
      {entries.length === 0 ? (
        <p className="admin-muted">{copy.auditEmpty}</p>
      ) : (
        <ol className="admin-timeline admin-audit-list">
          {entries.map((entry) => (
            <li key={entry.id}>
              <div className="admin-timeline-head">
                <strong>{actionLabels[entry.action] ?? entry.action}</strong>
                <bdi className="ltr-isolate admin-timeline-date" dir="ltr">
                  {dateFormatter.format(new Date(entry.createdAt))}
                </bdi>
              </div>
              <p>{entry.detail}</p>
              <small>
                {entry.actorName} ·{' '}
                {entry.actorRole === 'SYSTEM'
                  ? copy.automatic
                  : entry.actorRole === 'ADMIN'
                    ? shell.roleAdmin
                    : shell.roleAdvisor}
              </small>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
