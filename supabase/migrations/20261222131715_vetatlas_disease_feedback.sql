create schema vetatlas_feedback_private;
revoke all on schema vetatlas_feedback_private from public, anon, authenticated, service_role;
create table vetatlas_feedback_private.reports (
  id uuid primary key default gen_random_uuid(),
  animal text not null check (animal in ('cattle','sheep','dog','cat')),
  disease_id text not null check (disease_id collate "C" ~ '^[a-z0-9][a-z0-9-]{0,149}$'),
  sender_name text not null check (char_length(sender_name) between 1 and 80 and sender_name !~ '[<>@[:cntrl:]]'),
  message text not null check (char_length(message) between 5 and 1600),
  created_at timestamptz not null default now(),
  seen_at timestamptz
);
alter table vetatlas_feedback_private.reports enable row level security;
revoke all on vetatlas_feedback_private.reports from public, anon, authenticated, service_role;
create index vetatlas_report_rate_idx on vetatlas_feedback_private.reports(created_at);
create index vetatlas_report_disease_rate_idx on vetatlas_feedback_private.reports(animal,disease_id,created_at);
create index vetatlas_report_seen_idx on vetatlas_feedback_private.reports(seen_at) where seen_at is not null;
create index vetatlas_report_unread_idx on vetatlas_feedback_private.reports(created_at) where seen_at is null;

create function public.vetatlas_feedback_operation(
  p_actor uuid, p_action text, p_id uuid default null, p_animal text default null,
  p_disease text default null, p_message text default null, p_static boolean default false, p_name text default null
)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  report vetatlas_feedback_private.reports%rowtype;
  revised text;
  label text;
  metadata jsonb;
begin
  if p_action is null or p_action not in ('submit','list','view','unread') then
    return pg_catalog.jsonb_build_object('error','bad_request');
  end if;

  if p_action = 'submit' then
    revised := pg_catalog.btrim(p_message);
    label := pg_catalog.btrim(p_name);
    if label is null or pg_catalog.char_length(label) not between 1 and 80 or label ~ '[<>@[:cntrl:]]' then
      return pg_catalog.jsonb_build_object('error','name_required');
    end if;
    if p_animal is null or p_animal not in ('cattle','sheep','dog','cat')
      or p_disease is null or p_disease collate "C" !~ '^[a-z0-9][a-z0-9-]{0,149}$'
      or revised is null or pg_catalog.char_length(revised) not between 5 and 1600 then
      return pg_catalog.jsonb_build_object('error','bad_request');
    end if;
    if not coalesce(p_static,false) and not exists (
      select from public.conditions where id=p_disease and animal=p_animal
    ) then return pg_catalog.jsonb_build_object('error','disease_missing'); end if;
    -- Serialize intake across instances; do not store IPs or trust request-supplied identities.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('vetatlas-guest-feedback-intake',0));
    if (select count(*) from vetatlas_feedback_private.reports) >= 1000
      or (select count(*) from vetatlas_feedback_private.reports where created_at > pg_catalog.now() - interval '24 hours') >= 80
      or (select count(*) from vetatlas_feedback_private.reports where animal=p_animal and disease_id=p_disease and created_at > pg_catalog.now() - interval '1 hour') >= 12
      or exists (select from vetatlas_feedback_private.reports where animal=p_animal and disease_id=p_disease and sender_name=label and message=revised and created_at > pg_catalog.now() - interval '10 minutes')
    then return pg_catalog.jsonb_build_object('error','limit'); end if;
    insert into vetatlas_feedback_private.reports(animal,disease_id,message,sender_name)
    values(p_animal,p_disease,revised,label);
    return pg_catalog.jsonb_build_object('ok',true);
  end if;

  if not exists (
    select from auth.users where id=p_actor
      and raw_app_meta_data->'vetatlas_admin' = 'true'::jsonb
  ) then return pg_catalog.jsonb_build_object('error','forbidden'); end if;

  if p_action = 'unread' then
    return pg_catalog.jsonb_build_object('count',(select count(*) from vetatlas_feedback_private.reports where seen_at is null));
  end if;
  if p_action = 'list' then
    select coalesce(pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object('id',id,'animal',animal,'diseaseId',disease_id,'createdAt',created_at,'seenAt',seen_at)
      order by (seen_at is not null), case when seen_at is null then created_at end asc, seen_at desc
      ),'[]'::jsonb) into metadata
    from (select id,animal,disease_id,created_at,seen_at from vetatlas_feedback_private.reports
      where seen_at is null or seen_at > pg_catalog.now() - interval '24 hours'
      order by (seen_at is not null), case when seen_at is null then created_at end asc, seen_at desc
      limit 100) limited;
    return pg_catalog.jsonb_build_object('reports',metadata);
  end if;

  -- Only this explicit view operation starts the timer. Reopening a report
  -- never restarts it. Locking in UPDATE handles two simultaneous first views.
  update vetatlas_feedback_private.reports
  set seen_at=coalesce(seen_at,pg_catalog.now())
  where id=p_id and (seen_at is null or seen_at > pg_catalog.now() - interval '24 hours')
  returning * into report;
  if not found then return pg_catalog.jsonb_build_object('error','not_found'); end if;
  return pg_catalog.jsonb_build_object('report',pg_catalog.jsonb_build_object(
    'id',report.id,'animal',report.animal,'diseaseId',report.disease_id,
    'message',report.message,'senderName',report.sender_name,'createdAt',report.created_at,'seenAt',report.seen_at));
end $$;
revoke all on function public.vetatlas_feedback_operation(uuid,text,uuid,text,text,text,boolean,text) from public, anon, authenticated, service_role;
grant execute on function public.vetatlas_feedback_operation(uuid,text,uuid,text,text,text,boolean,text) to service_role;

-- Payloads are hidden exactly 24 hours after first view. The job deletes only
-- expired feedback, not unread reports, accounts, or disease records.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('vetatlas-feedback-expiry','*/5 * * * *',
  $$delete from vetatlas_feedback_private.reports
    where seen_at <= now() - interval '24 hours'$$);
