-- Secure bootstrap for a NEW or isolated staging catalog.
-- Do not run in an existing production project without separately reviewing
-- its policies, backup and admin metadata. No production execution is implied.
begin;
create table if not exists public.conditions (
  id text primary key,
  animal text not null,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.conditions enable row level security;
grant usage on schema public to anon, authenticated;
revoke all on public.conditions from public, anon, authenticated;
grant select on public.conditions to anon, authenticated;
grant insert, update on public.conditions to authenticated;

-- Replace the legacy permissive bootstrap policies with a deny-by-default model.
drop policy if exists "Public can read conditions" on public.conditions;
drop policy if exists "Public can insert conditions" on public.conditions;
drop policy if exists "Public can update conditions" on public.conditions;
drop policy if exists "Public can delete conditions" on public.conditions;
drop policy if exists vetatlas_catalog_public_read on public.conditions;
drop policy if exists vetatlas_catalog_admin_insert on public.conditions;
drop policy if exists vetatlas_catalog_admin_update on public.conditions;

create policy vetatlas_catalog_public_read on public.conditions
  for select to anon, authenticated using (true);
create policy vetatlas_catalog_admin_insert on public.conditions
  for insert to authenticated
  with check ((select auth.jwt()) -> 'app_metadata' -> 'vetatlas_admin' = 'true'::jsonb);
create policy vetatlas_catalog_admin_update on public.conditions
  for update to authenticated
  using ((select auth.jwt()) -> 'app_metadata' -> 'vetatlas_admin' = 'true'::jsonb)
  with check ((select auth.jwt()) -> 'app_metadata' -> 'vetatlas_admin' = 'true'::jsonb);
-- Physical deletes are not granted. The existing editor uses controlled deletion markers.

-- Optional realtime support, only where the existing publication is available.
do $publication$
begin
  if exists (select 1 from pg_publication where pubname='supabase_realtime' and not puballtables)
    and not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='conditions') then
    alter publication supabase_realtime add table public.conditions;
  end if;
end;
$publication$;
commit;
