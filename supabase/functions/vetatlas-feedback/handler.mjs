import { cleanDisplayName } from './display-name.mjs';
import staticDiseases from './diseases.json' with { type: 'json' };

const origin = 'https://vetatlas.dpdns.org';
const actions = new Set(['submit','list','view','unread']);
const animals = new Set(['dog','cat','cattle','sheep','poultry']);
const catalog = new Set(staticDiseases);
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const slug = /^[a-z0-9][a-z0-9-]{0,149}$/;
const statuses = {bad_request:400,name_required:400,sign_in:401,forbidden:403,disease_missing:404,not_found:404,limit:429};
const limit = 12000;

async function readBytes(body, cap) {
  if (!body) throw new Error('bad_request');
  const reader = body.getReader();
  const bytes = new Uint8Array(cap);
  let offset = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return bytes.subarray(0, offset);
      if (offset + value.byteLength > cap) throw new Error('too_large');
      bytes.set(value, offset);
      offset += value.byteLength;
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export function createFeedbackHandler(env, fetcher = fetch, mode = 'admin') {
  const base = env.SUPABASE_URL?.replace(/\/$/,'');
  const service = env.SUPABASE_SERVICE_ROLE_KEY;
  const anon = env.SUPABASE_ANON_KEY;
  return async request => {
    if (request.headers.get('Origin') !== origin) return new Response(null,{status:403});
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'apikey, authorization, content-type',
      'Cache-Control':'no-store',
      'X-Content-Type-Options':'nosniff',
      'Vary':'Origin'
    };
    const json = (value,status=200) => Response.json(value,{status,headers});
    const fail = (error,status) => json({error},status);
    if (request.method === 'OPTIONS') return new Response(null,{status:204,headers});
    if (request.method !== 'POST') return fail('method',405);
    const bearer = request.headers.get('Authorization');
    if (!base || !service || !anon) return fail('setup',503);
    if (!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type') || '')) return fail('bad_request',415);
    if (Number(request.headers.get('Content-Length')) > limit) return fail('too_large',413);
    let payload;
    try {
      payload = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await readBytes(request.body,limit)));
    } catch(e) { return e?.message === 'too_large' ? fail('too_large',413) : fail('bad_request',400); }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) || !actions.has(payload.action)) return fail('bad_request',400);

    if ((mode === 'submit') !== (payload.action === 'submit')) return fail('forbidden',403);

    try {
      const params = {p_actor:null,p_action:payload.action};
      if (payload.action !== 'submit') {
        if (!bearer || bearer.length>8192 || !/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(bearer)) return fail('sign_in',401);
        const verified = await fetcher(base+'/auth/v1/user',{
          method:'GET',headers:{apikey:anon,Authorization:bearer},redirect:'error',
          signal:AbortSignal.any([request.signal,AbortSignal.timeout(5000)])
        });
        if (verified.status===401 || verified.status===403) return fail('sign_in',401);
        if (!verified.ok) return fail('setup',503);
        const user = await verified.json();
        if (typeof user.id!=='string' || !uuid.test(user.id) || user.is_anonymous===true) return fail('sign_in',401);
        if (user.app_metadata?.vetatlas_admin!==true) return fail('forbidden',403);
        params.p_actor=user.id;
      }
      if (payload.action==='submit') {
        const {animal,diseaseId} = payload;
        const message = typeof payload.message==='string' ? payload.message.trim() : '';
        if (!animals.has(animal) || typeof diseaseId!=='string' || !slug.test(diseaseId) ||
            [...message].length<5 || [...message].length>1600 || /\p{Cc}/u.test(message.replace(/[\r\n\t]/g,''))) {
          return fail('bad_request',400);
        }
        const senderName = cleanDisplayName(payload.name);
        if (payload.website) return fail('bad_request',400);
        if (!senderName) return fail('name_required',400);
        Object.assign(params,{p_name:senderName,p_animal:animal,p_disease:diseaseId,p_message:message,p_static:catalog.has(animal+'/'+diseaseId)});
      }
      if (payload.action==='view') {
        if (typeof payload.id!=='string' || !uuid.test(payload.id)) return fail('bad_request',400);
        params.p_id=payload.id;
      }
      const rpcHeaders={apikey:service,'Content-Type':'application/json'};
      if (!service.startsWith('sb_secret_')) rpcHeaders.Authorization='Bearer '+service;
      const response=await fetcher(base+'/rest/v1/rpc/vetatlas_feedback_operation',{
        method:'POST',headers:rpcHeaders,body:JSON.stringify(params),redirect:'error',
        signal:AbortSignal.any([request.signal,AbortSignal.timeout(6000)])
      });
      if (!response.ok) return fail('setup',503);
      const result=await response.json();
      if (!result || typeof result!=='object') return fail('setup',503);
      if (typeof result.error==='string') return Object.hasOwn(statuses,result.error) ? fail(result.error,statuses[result.error]) : fail('setup',503);
      return json(result);
    } catch {return fail('setup',503);}
  };
}
