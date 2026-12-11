import { createHandler } from './handler.mjs';

const env = Deno.env.toObject();
if (env.SUPABASE_URL?.replace(/\/$/, '') === 'https://apcyhufyishrmjlhqijw.supabase.co') {
  env.AI_PERSONAL_KEYS ??= 'true';
}
Deno.serve(createHandler(env));
