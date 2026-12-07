'use client';

import type { AiVerdict } from '@visago/shared-types';
import type { AdminDocument } from '@/lib/admin-types';
import { useMessages } from '@/lib/use-messages';

function verdictClass(verdict: AiVerdict): string {
  if (verdict === 'PROBLEM') return 'admin-verdict admin-verdict-problem';
  if (verdict === 'WARNING') return 'admin-verdict admin-verdict-warning';
  return 'admin-verdict admin-verdict-ok';
}

export function AiReportPanel({ document }: { readonly document: AdminDocument | null }) {
  const { messages } = useMessages();
  const copy = messages.admin.detail;
  const verdicts = messages.admin.verdicts;

  return (
    <section aria-labelledby="admin-ai-title" className="admin-ai-panel">
      <div className="admin-ai-heading">
        <h3 className="admin-section-title" id="admin-ai-title">
          {copy.aiTitle}
        </h3>
        <p className="admin-ai-disclaimer">{copy.aiDisclaimer}</p>
      </div>
      {!document ? (
        <p className="admin-muted">{copy.aiNone}</p>
      ) : (
        <div className="admin-ai-body">
          <div className="admin-ai-verdict">
            <span>{copy.aiVerdict}</span>
            <span className={verdictClass(document.aiReport.verdict)}>
              {verdicts[document.aiReport.verdict]}
            </span>
          </div>
          <div className="admin-ai-confidence">
            <span>{copy.aiConfidence}</span>
            <strong>
              <bdi className="ltr-isolate" dir="ltr">
                {Math.round(document.aiReport.confidence * 100)}%
              </bdi>
            </strong>
          </div>
          <div>
            <span className="admin-ai-label">{copy.aiReasons}</span>
            <ul className="admin-ai-reasons">
              {document.aiReport.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>
          <div>
            <span className="admin-ai-label">{copy.aiExtracted}</span>
            <ul className="admin-extracted">
              {document.aiReport.extractedFields.map((field) => (
                <li key={field.label}>
                  <span>{field.label}</span>
                  <bdi className="ltr-isolate" dir="ltr">
                    {field.value}
                  </bdi>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
