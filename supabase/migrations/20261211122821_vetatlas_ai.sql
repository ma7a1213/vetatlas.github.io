
begin;

create schema vetatlas_ai_private;
revoke all on schema vetatlas_ai_private from public, anon, authenticated;
grant usage on schema vetatlas_ai_private to service_role;

create table vetatlas_ai_private.settings (
  singleton boolean primary key default true check (singleton),
  config jsonb not null default '{}'::jsonb check (jsonb_typeof(config) = 'object'),
  cipher text check (char_length(cipher) <= 5600),
  revision integer not null default 1 check (revision > 0),
  test_code text,
  test_at timestamptz
);

create table vetatlas_ai_private.daily_usage (
  day date primary key,
  minute_at timestamptz,
  minute_count integer not null default 0,
  requests integer not null default 0,
  units bigint not null default 0,
  estimated_micros bigint not null default 0,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  failures integer not null default 0,
  last_error text,
  last_error_at timestamptz
);

create table vetatlas_ai_private.challenge_claims (
  digest text primary key check (digest ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz not null
);
create index vetatlas_ai_challenge_expiry on vetatlas_ai_private.challenge_claims (expires_at);

alter table vetatlas_ai_private.settings enable row level security;
alter table vetatlas_ai_private.daily_usage enable row level security;
alter table vetatlas_ai_private.challenge_claims enable row level security;
revoke all on all tables in schema vetatlas_ai_private from public, anon, authenticated;
grant select, update on vetatlas_ai_private.settings to service_role;
grant select, insert, update on vetatlas_ai_private.daily_usage to service_role;
grant select, insert, delete on vetatlas_ai_private.challenge_claims to service_role;

insert into vetatlas_ai_private.settings default values;

create function public.vetatlas_ai_snapshot() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'config', s.config, 'cipher', s.cipher, 'revision', s.revision,
    'testCode', s.test_code, 'testAt', s.test_at,
    'usage', jsonb_build_object(
      'requests', coalesce(u.requests, 0), 'units', coalesce(u.units, 0),
      'estimatedMicros', coalesce(u.estimated_micros, 0),
      'inputTokens', coalesce(u.input_tokens, 0), 'outputTokens', coalesce(u.output_tokens, 0),
      'failures', coalesce(u.failures, 0), 'lastError', u.last_error, 'lastErrorAt', u.last_error_at
    )
  )
  from vetatlas_ai_private.settings s
  left join vetatlas_ai_private.daily_usage u on u.day = (now() at time zone 'UTC')::date
  where s.singleton;
$$;

create function public.vetatlas_ai_save(p_revision integer, p_config jsonb, p_cipher text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
begin
  update vetatlas_ai_private.settings
  set config = p_config, cipher = p_cipher, revision = revision + 1, test_code = null, test_at = null
  where singleton and revision = p_revision;
  if not found then return null; end if;
  return public.vetatlas_ai_snapshot();
end;
$$;

create function public.vetatlas_ai_reserve(p_revision integer, p_units integer, p_claim text)
returns text language plpgsql security invoker set search_path = '' as $$
declare
  current_time_utc timestamptz := statement_timestamp();
  current_day date := (current_time_utc at time zone 'UTC')::date;
  minute_at_utc timestamptz := date_trunc('minute', current_time_utc, 'UTC');
  current_settings vetatlas_ai_private.settings%rowtype;
  daily vetatlas_ai_private.daily_usage%rowtype;
  minute_requests integer;
  reserved_micros bigint;
begin
  select * into strict current_settings from vetatlas_ai_private.settings where singleton for share;
  if current_settings.revision <> p_revision then return 'conflict'; end if;
  if current_settings.cipher is null or p_units is null or p_units not between 1 and 65000
    or (p_claim is not null and not coalesce((current_settings.config->>'enabled')::boolean, false))
  then return 'conflict'; end if;

  insert into vetatlas_ai_private.daily_usage (day) values (current_day) on conflict do nothing;
  select * into strict daily from vetatlas_ai_private.daily_usage where day = current_day for update;
  minute_requests := case when daily.minute_at = minute_at_utc then daily.minute_count else 0 end;
  reserved_micros := (p_units::bigint * (current_settings.config->>'rateMicros')::bigint + 999) / 1000;

  if reserved_micros is null
     or daily.requests >= least((current_settings.config->>'dailyRequests')::integer, 1000)
     or daily.units + p_units > least((current_settings.config->>'dailyUnits')::bigint, 10000000)
     or minute_requests >= least((current_settings.config->>'perMinute')::integer, 20)
     or daily.estimated_micros + reserved_micros > least((current_settings.config->>'dailyMicros')::bigint, 50000000)
  then return 'limit'; end if;

  if p_claim is not null then
    delete from vetatlas_ai_private.challenge_claims where expires_at <= current_time_utc;
    insert into vetatlas_ai_private.challenge_claims (digest, expires_at)
    values (p_claim, current_time_utc + interval '10 minutes') on conflict do nothing;
    if not found then return 'verification'; end if;
  end if;

  update vetatlas_ai_private.daily_usage
  set requests = requests + 1, units = units + p_units, estimated_micros = estimated_micros + reserved_micros,
      minute_at = minute_at_utc, minute_count = minute_requests + 1
  where day = current_day;
  return to_char(current_day, 'YYYY-MM-DD');
end;
$$;

create function public.vetatlas_ai_finish(p_day date, p_revision integer, p_in integer, p_out integer, p_code text, p_test boolean)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  if p_test then
    update vetatlas_ai_private.settings set test_code = p_code, test_at = statement_timestamp()
    where singleton and revision = p_revision;
  end if;
  update vetatlas_ai_private.daily_usage
  set input_tokens = input_tokens + greatest(0, least(p_in, 1000000)),
      output_tokens = output_tokens + greatest(0, least(p_out, 2000000)),
      failures = failures + case when p_code not in ('ok', 'cancelled') then 1 else 0 end,
      last_error = case when p_code not in ('ok', 'cancelled') then p_code else last_error end,
      last_error_at = case when p_code not in ('ok', 'cancelled') then statement_timestamp() else last_error_at end
  where day = p_day;
  return found;
end;
$$;

revoke all on function public.vetatlas_ai_snapshot() from public, anon, authenticated;
revoke all on function public.vetatlas_ai_save(integer, jsonb, text) from public, anon, authenticated;
revoke all on function public.vetatlas_ai_reserve(integer, integer, text) from public, anon, authenticated;
revoke all on function public.vetatlas_ai_finish(date, integer, integer, integer, text, boolean) from public, anon, authenticated;

grant execute on function public.vetatlas_ai_snapshot() to service_role;
grant execute on function public.vetatlas_ai_save(integer, jsonb, text) to service_role;
grant execute on function public.vetatlas_ai_reserve(integer, integer, text) to service_role;
grant execute on function public.vetatlas_ai_finish(date, integer, integer, integer, text, boolean) to service_role;

commit;
