import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createFeedbackHandler} from '../supabase/functions/vetatlas-feedback/handler.mjs';
test('poultry guest submission passes only through lookup-checked shared feedback handler',async()=>{
 const env={SUPABASE_URL:'https://fixture.invalid',SUPABASE_ANON_KEY:'test-anon',SUPABASE_SERVICE_ROLE_KEY:'test-service'};
 let calls=0;
 const send=createFeedbackHandler(env,async(_url,req)=>{calls++;const p=JSON.parse(req.body);assert.equal(p.p_action,'submit');assert.equal(p.p_actor,null);assert.equal(p.p_animal,'poultry');assert.equal(p.p_static,false);return Response.json({ok:true});},'submit');
 const post=animal=>send(new Request('https://fixture.invalid',{method:'POST',headers:{Origin:'https://vetatlas.dpdns.org','Content-Type':'application/json'},body:JSON.stringify({action:'submit',animal,diseaseId:'newcastle',name:'Example',message:'Please review this.'})}));
 assert.equal((await post('poultry')).status,200);assert.equal((await post('unknown')).status,400);assert.equal(calls,1);
});
const moduleURL=process.env.VETATLAS_PGLITE_MODULE;
test('isolated SQL migration enables poultry without changing private feedback grants, rows or first-read expiry',{skip:!moduleURL},async()=>{
 const {PGlite}=await import(moduleURL);const db=new PGlite();
 try{
  const admin='00000000-1111-4111-8111-111111111111';
  await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;
   create table auth.users(id uuid primary key,raw_app_meta_data jsonb);
   insert into auth.users values ('${admin}','{"vetatlas_admin":true}');
   create table public.conditions(id text primary key,animal text);
   insert into public.conditions values ('fixture','dog'),('poultry-fixture','poultry');`);
  const old=await fs.readFile(new URL('../supabase/migrations/20261222131715_vetatlas_disease_feedback.sql',import.meta.url),'utf8');
  await db.exec(old.split('create extension')[0]);
  const op=async(actor,action,id=null,animal=null,disease=null,message=null)=>(await db.query(
   'select public.vetatlas_feedback_operation($1,$2,$3,$4,$5,$6,$7,$8) as result',[actor,action,id,animal,disease,message,false,'Fixture User'])).rows[0].result;
  assert.equal((await op(null,'submit',null,'dog','fixture','Old report')).ok,true);
  const before=(await op(admin,'list')).reports[0];
  assert.equal((await op(null,'submit',null,'poultry','poultry-fixture','Poultry report')).error,'bad_request');
  const sql=await fs.readFile(new URL('../supabase/migrations/20261224205111_vetatlas_poultry_feedback.sql',import.meta.url),'utf8');
  await db.exec(sql);
  assert.deepEqual((await op(admin,'list')).reports,[before]);
  assert.equal((await op(null,'submit',null,'poultry','poultry-fixture','Poultry report')).ok,true);
  assert.equal((await op(null,'submit',null,'poultry','nonexistent','Missing disease')).error,'disease_missing');
  const reports=(await op(admin,'list')).reports;
  const poultry=reports.find(r=>r.animal==='poultry');assert.ok(poultry);assert.equal(poultry.seenAt,null);
  assert.equal((await op(null,'view',poultry.id)).error,'forbidden');
  const viewed=(await op(admin,'view',poultry.id)).report;assert.ok(viewed.seenAt);
  assert.equal((await op(admin,'view',poultry.id)).report.seenAt,viewed.seenAt);
  await db.query("update vetatlas_feedback_private.reports set seen_at=now()-interval '24 hours' where id=$1",[poultry.id]);
  assert.equal((await op(admin,'view',poultry.id)).error,'not_found');
  for(const role of ['anon','authenticated']){
   const r=(await db.query("select has_function_privilege($1,'public.vetatlas_feedback_operation(uuid,text,uuid,text,text,text,boolean,text)','EXECUTE') as allowed,has_schema_privilege($1,'vetatlas_feedback_private','USAGE') as private",[role])).rows[0];
   assert.deepEqual(r,{allowed:false,private:false});
  }
 }finally{await db.close();}
});
