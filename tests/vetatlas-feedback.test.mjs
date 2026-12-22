import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFeedbackHandler } from '../supabase/functions/vetatlas-feedback/handler.mjs';

const signedIn = '00000000-1111-4111-8111-111111111111';
const reportId = '00000000-3333-4333-8333-333333333333';
const valid = { id: signedIn, email_confirmed_at: '2026-01-01T00:00:00Z', app_metadata:{} };
const origin = 'https://vetatlas.dpdns.org';
const env = {SUPABASE_URL:'https://example.invalid',SUPABASE_ANON_KEY:'test-anon',SUPABASE_SERVICE_ROLE_KEY:'test-service'};
function scenario(user = valid, data = {ok:true}) {
  const calls = [];
  const fetcher = async (url, req) => {
    calls.push({url, req});
    return url.endsWith('/auth/v1/user')
      ? (user === false ? new Response(null,{status:401}) : Response.json(user))
      : Response.json(data);
  };
  const adminHandler=createFeedbackHandler(env,fetcher,'admin');
  const submitHandler=createFeedbackHandler(env,fetcher,'submit');
  const post = (data, override = {}, forced) => (forced ?? (data.action==='submit' ? submitHandler : adminHandler))(new Request(origin, {method:'POST', body:JSON.stringify(data), headers:{Origin:origin, Authorization:'Bearer mock.header.signature','Content-Type':'application/json',...override}}));
  return {calls, post, adminHandler, submitHandler};
}

test('guest report sends self-reported name without using Auth; only administrators can read', async () => {
  const {calls,post}=scenario({...valid,user_metadata:{vetatlas_display_name:'Other Name'}});
  for (const action of ['unread','list','view']) assert.equal((await post({action,id:reportId})).status,403);
  assert.equal(calls.length,3);
  assert.deepEqual(await (await post({action:'submit',animal:'cattle',diseaseId:'retained-placenta',message:'  Please check the text.  ',p_actor:'other',name:'  ئارام  حەسەن '},{Authorization:''})).json(),{ok:true});
  assert.equal(calls.length,4);
  const payload = JSON.parse(calls.at(-1).req.body);
  assert.equal(calls.at(-1).req.headers.apikey,'test-service');
  assert.equal(payload.p_actor,null);
  assert.equal(payload.p_name,'ئارام حەسەن');
  assert.equal(payload.p_static,true);
  assert.equal(payload.p_message,'Please check the text.');
});
test('wrong origins, guest inbox requests, and automated form traps are denied', async () => {
  const report={action:'submit',animal:'dog',diseaseId:'example',message:'Please review this.',name:'Aram'};
  const {post,calls,submitHandler,adminHandler}=scenario();
  assert.equal((await post(report,{Origin:'https://example.invalid'})).status,403);
  assert.equal((await post({action:'list'},{Authorization:''})).status,401);
  assert.equal((await post({...report,website:'example.invalid'})).status,400);
  assert.equal((await post({action:'list'},{},submitHandler)).status,403);
  assert.equal((await post(report,{},adminHandler)).status,403);
  assert.equal(calls.length,0);
});
test('oversized, malformed and invalid reports are refused; no write is attempted', async () => {
  const {calls,post}=scenario();
  const item={action:'submit',animal:'sheep',diseaseId:'example'};
  assert.equal((await post({...item,message:'a'.repeat(14000)})).status,413);
  assert.equal(calls.length,0);
  for(const details of [{message:'too long '.repeat(220)},{diseaseId:'../other',message:'Valid text'},{message:'   '}]) {
    assert.equal((await post({...item,...details})).status,400);
  }
  assert.equal(calls.length,0);
});
test('guests must supply a safe self-reported name', async () => {
  const {calls,post}=scenario();
  const report={action:'submit',animal:'dog',diseaseId:'example',message:'Please review this.'};
  for(const name of ['', 'reader@example.org','<script>Reader','Read\u202eer']) {
    assert.equal((await (await post({...report,name})).json()).error,'name_required');
  }
  assert.equal(calls.length,0);
  assert.equal((await post({...report,name:'آدم فاضل'})).status,200);
  assert.equal(JSON.parse(calls.at(-1).req.body).p_name,'آدم فاضل');
});
test('admin-only detail passes report id; persistence errors do not expose upstream details', async () => {
  const admin={...valid,app_metadata:{vetatlas_admin:true}};
  for(const [response,expected] of [[{report:{id:reportId}},200],[{error:'not_found'},404],[{error:'internal private detail'},503]]) {
    const {post,calls}=scenario(admin,response);
    const reply=await post({action:'view',id:reportId});
    assert.equal(reply.status, expected);
    assert.equal(reply.headers.get('Cache-Control'),'no-store');
    assert.equal(JSON.parse(calls.at(-1).req.body).p_id,reportId);
    assert.ok(!(await reply.text()).includes('internal private detail'));
  }
});

const pglitePath=process.env.VETATLAS_PGLITE_MODULE;
test('database access and first-view expiry with real PostgreSQL semantics', {skip:!pglitePath}, async t => {
  const {PGlite}=await import(pglitePath);
  const db=new PGlite();
  t.after(()=>db.close());
  const admin='00000000-2222-4222-8222-222222222222';
  await db.exec(`create role anon; create role authenticated; create role service_role;
    create schema auth; create table auth.users(id uuid primary key,email_confirmed_at timestamptz,raw_app_meta_data jsonb);
    create table public.conditions(id text primary key, animal text);
    insert into public.conditions values ('sample','dog');
    insert into auth.users values ('${signedIn}',now(),'{}'),('${admin}',now(),'{"vetatlas_admin":true}');
  `);
  // pg_cron is hosted-only. Apply all schema and RPC SQL, then run the same scheduled command locally.
  const migration=await readFile(new URL('../supabase/migrations/20261222131715_vetatlas_disease_feedback.sql',import.meta.url),'utf8');
  await db.exec(migration.split('create extension')[0]);
  const prune=migration.match(/\$\$(delete from[\s\S]*?)\$\$/i)[1];
  const op=async (actor,action,id=null,animal=null,disease=null,message=null,isStatic=false,name='Aram Hassan')=>(await db.query(
    'select public.vetatlas_feedback_operation($1,$2,$3,$4,$5,$6,$7,$8) as value',
    [actor,action,id,animal,disease,message,isStatic,name])).rows[0].value;
  for(const role of ['anon','authenticated']) {
    const r=await db.query("select has_function_privilege($1,'public.vetatlas_feedback_operation(uuid,text,uuid,text,text,text,boolean,text)','EXECUTE') as allowed, has_schema_privilege($1,'vetatlas_feedback_private','USAGE') as can_read",[role]);
    assert.deepEqual(r.rows[0],{allowed:false,can_read:false});
  }
  assert.equal((await op(signedIn,'unread')).error,'forbidden');
  assert.equal((await op(signedIn,'list')).error,'forbidden');
  assert.equal((await op(null,'submit',null,'sheep','sample','Ordinary user feedback')).error,'disease_missing');
  assert.equal((await op(null,'submit',null,'dog','sample','Ordinary user feedback')).ok,true);
  assert.equal((await op(null,'submit',null,'cattle','retained-placenta','Unopened report sample',true)).ok,true);
  const list=await op(admin,'list');
  const [target]=list.reports.filter(r=>r.diseaseId==='sample');
  assert.equal(list.reports[0].seenAt,null);
  assert.ok(!('message' in target));
  assert.ok(!('senderName' in target));
  assert.equal((await op(signedIn,'view',target.id)).error,'forbidden');
  assert.equal((await op(admin,'unread')).count,2);
  const seen=(await op(admin,'view',target.id)).report;
  assert.equal(seen.message,'Ordinary user feedback');
  assert.equal(seen.senderName,'Aram Hassan');
  assert.ok(!('email' in seen) && !('reporter_id' in seen));
  assert.ok(seen.seenAt);
  assert.equal((await op(admin,'unread')).count,1);
  assert.equal((await op(admin,'view',target.id)).report.seenAt,seen.seenAt);
  await db.query("update vetatlas_feedback_private.reports set seen_at=now()-interval '24 hours' where id=$1",[target.id]);
  assert.equal((await op(admin,'view',target.id)).error,'not_found');
  await db.exec(prune);
  assert.equal((await op(admin,'list')).reports.length,1);
  assert.equal((await db.query('select count(*)::int as count from vetatlas_feedback_private.reports')).rows[0].count,1);
  for(let i=0;i<12;i++) assert.equal((await op(null,'submit',null,'dog','sample','Report number '+i)).ok,true);
  assert.equal((await op(null,'submit',null,'dog','sample','One more')).error,'limit');
  assert.equal((await op(null,'submit',null,'cattle','retained-placenta','Unopened report sample',true)).error,'limit');
  await db.exec(`insert into vetatlas_feedback_private.reports (animal,disease_id,sender_name,message)
    select 'cattle','retained-placenta','Guest','Synthetic local test' from generate_series(1,70)`);
  assert.equal((await op(null,'submit',null,'dog','unrelated','Daily limit test',true)).error,'limit');
});
