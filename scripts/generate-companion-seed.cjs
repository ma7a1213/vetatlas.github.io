const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const { diseases } = JSON.parse(readFileSync(join(__dirname, '..', 'data.json'), 'utf8').replace(/^\uFEFF/, ''));
const rows = diseases.filter(row => ['dog', 'cat'].includes(row.animal) && row.conditionKey)
  .map(({ id, animal, ...data }) => ({ id, animal, data }));
if (!rows.length) throw new Error('No companion profiles to seed.');
const payload = '[\n' + rows.map(row => JSON.stringify(row)).join(',\n') + '\n]';
if (payload.includes('$companion_seed$')) throw new Error('The catalog contains the SQL delimiter.');

process.stdout.write(`-- Generated from data.json by scripts/generate-companion-seed.cjs.
-- Optional for hosted editing. The static library already contains these profiles.
-- Review duplicates, verify the backup and get production approval before executing.
begin;
set local lock_timeout = '5s';
lock table public.conditions in share row exclusive mode;

with candidate as (
  select * from jsonb_to_recordset($companion_seed$${payload}$companion_seed$::jsonb)
    as row(id text, animal text, data jsonb)
)
insert into public.conditions (id, animal, data)
select candidate.id, candidate.animal, candidate.data
from candidate
where not exists (
  select 1 from public.conditions as existing
  where existing.animal = candidate.animal
    and (
      existing.data ->> 'conditionKey' = candidate.data ->> 'conditionKey'
      or exists (
        select 1
        from jsonb_array_elements_text(
          jsonb_build_array(case jsonb_typeof(existing.data -> 'name')
            when 'string' then existing.data ->> 'name'
            else existing.data -> 'name' ->> 'en' end)
          || case jsonb_typeof(existing.data -> 'aliases')
            when 'array' then existing.data -> 'aliases'
            when 'string' then jsonb_build_array(existing.data ->> 'aliases')
            else '[]'::jsonb end
        ) as existing_names(label)
        cross join jsonb_array_elements_text(
          jsonb_build_array(candidate.data -> 'name' ->> 'en') || (candidate.data -> 'aliases')
        ) as new_names(label)
        where nullif(trim(regexp_replace(lower(existing_names.label), '[^[:alnum:]]+', ' ', 'g')), '')
          = nullif(trim(regexp_replace(lower(new_names.label), '[^[:alnum:]]+', ' ', 'g')), '')
      )
    )
)
on conflict (id) do nothing;

commit;
`);
