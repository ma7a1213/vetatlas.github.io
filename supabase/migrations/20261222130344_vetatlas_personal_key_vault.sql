-- Dedicated account-owned BYOK records. This does not change Auth or the disease catalog.
create schema vetatlas_personal_keys;
revoke all on schema vetatlas_personal_keys from public, anon, authenticated, service_role;

create table vetatlas_personal_keys.account_keys (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  secret_id uuid not null unique references vault.secrets(id),
  model text not null check (model collate "C" ~ '^gemini-[a-z0-9][a-z0-9.-]{0,78}$'),
  updated_at timestamptz not null default now()
);
alter table vetatlas_personal_keys.account_keys enable row level security;
revoke all on table vetatlas_personal_keys.account_keys from public, anon, authenticated, service_role;

create function vetatlas_personal_keys.erase_vault_secret()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  delete from vault.secrets where id = old.secret_id;
  return old;
end
$$;
revoke all on function vetatlas_personal_keys.erase_vault_secret() from public, anon, authenticated, service_role;
create trigger erase_vetatlas_vault_secret
after delete on vetatlas_personal_keys.account_keys
for each row execute function vetatlas_personal_keys.erase_vault_secret();

-- A service-role-only bridge for the Edge Function, which verifies the user's
-- JWT with Supabase Auth on every request. No arbitrary user IDs are accepted by
-- the Edge Function. Browser roles are explicitly denied both this bridge and the table.
create function public.vetatlas_personal_key_operation(
  p_owner uuid, p_action text, p_model text default null, p_key text default null
)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  secret_ref uuid;
  model_name text;
  plaintext text;
begin
  if p_owner is null or p_action is null or p_action not in ('status', 'save', 'forget', 'use') then
    raise exception 'Invalid operation' using errcode = '22023';
  end if;

  if p_action in ('save', 'forget') then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('vetatlas-personal-key:' || p_owner::text, 0));
  end if;

  if p_action = 'forget' then
    delete from vetatlas_personal_keys.account_keys where owner_id = p_owner;
    return pg_catalog.jsonb_build_object('saved', false, 'model', null);
  end if;

  if p_action = 'save' then
    if p_model is null or p_model collate "C" !~ '^gemini-[a-z0-9][a-z0-9.-]{0,78}$'
      or p_key is null or pg_catalog.octet_length(p_key) not between 8 and 512 or p_key collate "C" !~ '^[!-~]+$' then
      raise exception 'Invalid connection settings' using errcode = '22023';
    end if;
    select secret_id into secret_ref from vetatlas_personal_keys.account_keys where owner_id = p_owner;
    if found then
      perform vault.update_secret(secret_ref, p_key);
      update vetatlas_personal_keys.account_keys
      set model = p_model, updated_at = pg_catalog.now() where owner_id = p_owner;
    else
      secret_ref := vault.create_secret(p_key);
      insert into vetatlas_personal_keys.account_keys(owner_id, secret_id, model)
      values (p_owner, secret_ref, p_model);
    end if;
    return pg_catalog.jsonb_build_object('saved', true, 'model', p_model);
  end if;

  if p_action = 'use' then
    select a.model, s.decrypted_secret into model_name, plaintext
    from vetatlas_personal_keys.account_keys a
    join vault.decrypted_secrets s on s.id = a.secret_id
    where a.owner_id = p_owner;
    if not found or plaintext is null then
      return pg_catalog.jsonb_build_object('saved', false, 'model', null);
    end if;
    return pg_catalog.jsonb_build_object('saved', true, 'model', model_name, 'key', plaintext);
  end if;

  select model into model_name from vetatlas_personal_keys.account_keys where owner_id = p_owner;
  return pg_catalog.jsonb_build_object('saved', found, 'model', model_name);
end
$$;
revoke all on function public.vetatlas_personal_key_operation(uuid, text, text, text)
  from public, anon, authenticated, service_role;
grant execute on function public.vetatlas_personal_key_operation(uuid, text, text, text)
  to service_role;
