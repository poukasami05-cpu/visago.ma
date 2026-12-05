// Supabase Edge Function (Deno) — purge des documents expirés (loi 09-08).
// À déployer via `supabase functions deploy purge-expired-docs`.
// Planification quotidienne via pg_cron / Supabase Scheduled Functions :
//   select cron.schedule('purge-expired-docs', '0 3 * * *', $$
//     select net.http_post(
//       url := '<PROJECT_URL>/functions/v1/purge-expired-docs',
//       headers := jsonb_build_object('Authorization', 'Bearer <SERVICE_ROLE_KEY>')
//     );
//   $$);
//
// Ce fichier n'est pas compilé par le tsconfig Node (Deno runtime).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const RETENTION_DAYS = Number(Deno.env.get('DOC_RETENTION_DAYS') ?? '90');
const BUCKET = Deno.env.get('SUPABASE_STORAGE_BUCKET') ?? 'visa-documents';
const APP_TABLE = 'applications';
const DOC_TABLE = 'documents';

interface ApplicationRow {
  id: string;
  reference: string;
  status: 'COMPLETED' | 'CLOSED';
  completed_at: string | null;
  closed_at: string | null;
}

interface DocumentRow {
  id: string;
  slot: string;
  storage_path: string;
  status: string;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function deadlineFor(application: ApplicationRow): number | null {
  const finalDate = application.completed_at ?? application.closed_at;
  if (!finalDate) return null;
  return new Date(finalDate).getTime() + RETENTION_DAYS * 24 * 60 * 60 * 1000;
}

Deno.serve(async (request: Request): Promise<Response> => {
  if (request.method !== 'POST' && request.method !== 'GET') {
    return jsonResponse({ error: 'method_not_allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'missing_supabase_env' }, 500);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: applications, error: appsError } = await supabase
    .from(APP_TABLE)
    .select('id, reference, status, completed_at, closed_at')
    .in('status', ['COMPLETED', 'CLOSED'])
    .limit(500);

  if (appsError) {
    return jsonResponse({ error: 'applications_query_failed', detail: appsError.message }, 500);
  }

  const now = Date.now();
  const expired = ((applications ?? []) as ApplicationRow[]).filter((application) => {
    const deadline = deadlineFor(application);
    return deadline !== null && deadline <= now;
  });

  let purgedApplications = 0;
  let purgedFiles = 0;
  const failures: { applicationId: string; reason: string }[] = [];

  for (const application of expired) {
    const { data: documents, error: docsError } = await supabase
      .from(DOC_TABLE)
      .select('id, slot, storage_path, status')
      .eq('application_id', application.id)
      .neq('status', 'PURGED');

    if (docsError) {
      failures.push({ applicationId: application.id, reason: docsError.message });
      continue;
    }

    const rows = (documents ?? []) as DocumentRow[];
    if (rows.length === 0) {
      continue;
    }

    const paths = rows.map((document) => document.storage_path);
    const { error: removeError } = await supabase.storage.from(BUCKET).remove(paths);

    if (removeError) {
      failures.push({ applicationId: application.id, reason: removeError.message });
      continue;
    }

    const { error: updateError } = await supabase
      .from(DOC_TABLE)
      .update({ status: 'PURGED', purged_at: new Date().toISOString(), storage_path: '' })
      .in(
        'id',
        rows.map((document) => document.id),
      );

    if (updateError) {
      failures.push({ applicationId: application.id, reason: updateError.message });
      continue;
    }

    const { error: auditError } = await supabase.from('retention_purge_audit').insert({
      application_id: application.id,
      reference: application.reference,
      purged_documents: rows.length,
      detail: { slots: rows.map((document) => document.slot), retentionDays: RETENTION_DAYS },
    });

    if (auditError) {
      failures.push({ applicationId: application.id, reason: auditError.message });
    }

    purgedApplications += 1;
    purgedFiles += rows.length;
  }

  return jsonResponse({
    ok: failures.length === 0,
    retentionDays: RETENTION_DAYS,
    scannedApplications: (applications ?? []).length,
    expiredApplications: expired.length,
    purgedApplications,
    purgedFiles,
    failures,
  });
});
