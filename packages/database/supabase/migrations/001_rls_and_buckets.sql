-- =============================================================================
-- VISAGO — Bucket privé + Row Level Security (deny-by-default)
-- À exécuter dans Supabase APRÈS les migrations Prisma (les tables doivent exister).
-- Le service_role contourne la RLS ; anon/authenticated n'ont AUCUN accès direct.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Bucket privé pour les pièces d'identité
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'visa-documents',
  'visa-documents',
  false,
  5242880,
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- Seul le service_role peut lire/écrire les objets du bucket.
drop policy if exists "visa_documents_service_role_all" on storage.objects;
create policy "visa_documents_service_role_all"
  on storage.objects
  for all
  to service_role
  using (bucket_id = 'visa-documents')
  with check (bucket_id = 'visa-documents');

-- Aucun accès anonyme ou authentifié direct aux objets.
drop policy if exists "visa_documents_no_anon" on storage.objects;
create policy "visa_documents_no_anon"
  on storage.objects
  for select
  to anon, authenticated
  using (false);

-- -----------------------------------------------------------------------------
-- Table d'audit de la purge de rétention (écrite par l'Edge Function)
-- -----------------------------------------------------------------------------
create table if not exists public.retention_purge_audit (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null,
  reference text,
  purged_documents integer not null default 0,
  purged_at timestamptz not null default now(),
  detail jsonb
);

create index if not exists retention_purge_audit_purged_at_idx
  on public.retention_purge_audit (purged_at);

-- -----------------------------------------------------------------------------
-- RLS deny-by-default sur toutes les tables applicatives
-- (le bloc est tolérant si une table n'existe pas encore)
-- -----------------------------------------------------------------------------
do $$
declare
  table_name text;
  app_tables text[] := array[
    'users',
    'applications',
    'documents',
    'consent_logs',
    'payments',
    'status_events',
    'advisor_notes',
    'deletion_requests',
    'otp_challenges',
    'retention_purge_audit'
  ];
begin
  foreach table_name in array app_tables loop
    if to_regclass(format('public.%I', table_name)) is not null then
      execute format('alter table public.%I enable row level security', table_name);
      execute format('drop policy if exists service_role_all on public.%I', table_name);
      execute format(
        'create policy service_role_all on public.%I for all to service_role using (true) with check (true)',
        table_name
      );
    end if;
  end loop;
end $$;

-- Retire les droits directs des rôles publics Supabase sur le schéma applicatif.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- -----------------------------------------------------------------------------
-- Commentaires de documentation
-- -----------------------------------------------------------------------------
comment on table public.retention_purge_audit is
  'Trace des purges automatiques effectuées 90 jours après COMPLETED/CLOSED (loi 09-08).';
comment on column public.documents.storage_path is
  'Chemin interne du bucket privé visa-documents. Ne jamais exposer d''URL publique.';
