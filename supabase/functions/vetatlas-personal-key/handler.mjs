import { createHandler as createAssistant } from '../vetatlas-ai/handler.mjs';
import { readBytes } from '../vetatlas-ai/providers.mjs';

export function createPersonalKeyHandler(env, fetcher = fetch, assistantOverride) {
  const base = env.SUPABASE_URL?.replace(/\/$/, '') || '';
  const backendKey = env.SUPABASE_SERVICE_ROLE_KEY;
  const publicKey = env.SUPABASE_ANON_KEY;
  const origin = 'https://vetatlas.dpdns.org';
  const limit = 540000;
  const userIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const modelPattern = /^gemini-[a-z0-9][a-z0-9.-]{0,78}$/;
  const keyPattern = /^[!-~]{8,512}$/;
  const assistant = assistantOverride || createAssistant({
    SUPABASE_URL: base,
    AI_ALLOWED_ORIGINS: origin,
    AI_PERSONAL_KEYS: 'true'
  }, fetcher);

  return async request => {
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'apikey, authorization, content-type',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Vary': 'Origin'
    };
    const json = (body, status = 200) => Response.json(body, { status, headers });
    const failure = (error, status) => json({ error }, status);
    if (request.headers.get('Origin') !== origin) return new Response(null, { status: 403 });
    if (request.method === 'OPTIONS') return new Response(null, { headers, status: 204 });
    if (request.method !== 'POST') return failure('method', 405);
    const auth = request.headers.get('Authorization');
    if (!auth || auth.length > 8192 || !/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(auth)) {
      return failure('sign_in', 401);
    }
    if (!base || !backendKey || !publicKey) return failure('setup', 503);
    if (!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type') || '')) return failure('bad_request', 415);
    if (Number(request.headers.get('Content-Length')) > limit) return failure('too_large', 413);

    let payload;
    try {
      payload = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readBytes(request.body, limit)));
    } catch (e) {
      return e?.code === 'too_large' ? failure('too_large', 413) : failure('bad_request', 400);
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
        !['status', 'save', 'forget', 'chat'].includes(payload.action)) {
      return failure('bad_request', 400);
    }

    try {
      const verify = await fetcher(base + '/auth/v1/user', {
        method: 'GET', headers: { apikey: publicKey, Authorization: auth },
        redirect: 'error', signal: AbortSignal.any([request.signal, AbortSignal.timeout(5000)])
      });
      if (verify.status === 401 || verify.status === 403) return failure('sign_in', 401);
      if (!verify.ok) return failure('setup', 503);
      const user = await verify.json();
      if (typeof user.id !== 'string' || !userIdPattern.test(user.id) || user.is_anonymous === true) {
        return failure('sign_in', 401);
      }

      const rpcBody = { p_owner: user.id, p_action: payload.action === 'chat' ? 'use' : payload.action };
      if (payload.action === 'save') {
        const model = typeof payload.model === 'string' ? payload.model.trim() : '';
        const key = typeof payload.key === 'string' ? payload.key.trim() : '';
        if (!modelPattern.test(model) || !keyPattern.test(key)) return failure('settings', 400);
        rpcBody.p_model = model;
        rpcBody.p_key = key;
      }
      // Only this server-to-server hop can call the Vault transaction. The ID
      // above comes from verified Auth, never from fields controlled by the caller.
      const rpcHeaders = { 'Content-Type': 'application/json', apikey: backendKey };
      if (!backendKey.startsWith('sb_secret_')) rpcHeaders.Authorization = 'Bearer ' + backendKey;
      const stored = await fetcher(base + '/rest/v1/rpc/vetatlas_personal_key_operation', {
        method: 'POST', headers: rpcHeaders, body: JSON.stringify(rpcBody),
        redirect: 'error', signal: AbortSignal.any([request.signal, AbortSignal.timeout(7000)])
      });
      delete rpcBody.p_key;
      if (!stored.ok) return failure('setup', 503);
      const record = await stored.json();
      const model = typeof record?.model === 'string' && modelPattern.test(record.model) ? record.model : null;
      const saved = record?.saved === true && Boolean(model);
      if (payload.action !== 'chat') return json({ saved, model: saved ? model : null });
      if (!saved || typeof record.key !== 'string' || !keyPattern.test(record.key)) return failure('key_missing', 409);

      // Reuse the same safety policies, emergency triage, image validation,
      // provider limits and response filtering used by the current BYOK assistant.
      // Build an allowlisted payload; callers cannot override account, model,
      // provider, URL, key or any privileged settings through a chat request.
      const { language, animal, disease, turns, image } = payload;
      return await assistant(new Request(request.url, {
        method: 'POST', signal: request.signal,
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'personal', provider: 'gemini', model, key: record.key,
          language, animal, disease, turns, image })
      }));
    } catch {
      return failure('setup', 503);
    }
  };
}
