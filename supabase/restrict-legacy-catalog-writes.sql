-- Optional security migration for projects with the legacy permissive policies.
-- Verify backup and authorized admin app_metadata in staging. Apply in production only after approval.
-- Existing policies, tables, rows, accounts and storage are preserved.
begin;
set local lock_timeout = '5s';

do $policies$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'conditions' and policyname = 'Companion release restricts inserts') then
    create policy "Companion release restricts inserts" on public.conditions as restrictive for insert to anon, authenticated
      with check ((select auth.jwt()) ->> 'role' = 'authenticated' and (select auth.jwt()) -> 'app_metadata' -> 'vetatlas_admin' = 'true'::jsonb);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'conditions' and policyname = 'Companion release restricts updates') then
    create policy "Companion release restricts updates" on public.conditions as restrictive for update to anon, authenticated
      using ((select auth.jwt()) ->> 'role' = 'authenticated' and (select auth.jwt()) -> 'app_metadata' -> 'vetatlas_admin' = 'true'::jsonb)
      with check ((select auth.jwt()) ->> 'role' = 'authenticated' and (select auth.jwt()) -> 'app_metadata' -> 'vetatlas_admin' = 'true'::jsonb);
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'conditions' and policyname = 'Companion release protects physical deletes') then
    create policy "Companion release protects physical deletes" on public.conditions as restrictive for delete to anon, authenticated using (false);
  end if;
end;
$policies$;

commit;
