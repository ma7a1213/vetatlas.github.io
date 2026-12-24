import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const moduleURL=process.env.VETATLAS_PGLITE_MODULE;
test('secure catalog bootstrap in isolated PostgreSQL denies non-admin mutation and physical deletes',{skip:!moduleURL},async()=>{
 const {PGlite}=await import(moduleURL);
 const db=new PGlite();
 try{
  await db.exec(`create role anon; create role authenticated; create schema auth;
   create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
   grant usage on schema auth to anon, authenticated; grant execute on function auth.jwt() to anon, authenticated;`);
  const sql=await fs.readFile(new URL('../supabase.sql',import.meta.url),'utf8');
  await db.exec(sql);await db.exec(sql);
  await db.exec("insert into public.conditions(id,animal,data) values ('fixture','dog','{}')");
  await db.exec("set role anon");
  assert.equal((await db.query('select id from public.conditions')).rows.length,1);
  await assert.rejects(db.exec("insert into public.conditions(id,animal) values ('anon','dog')"),/permission denied/i);
  await assert.rejects(db.exec("update public.conditions set animal='cat'"),/permission denied/i);
  await assert.rejects(db.exec("delete from public.conditions"),/permission denied/i);
  await db.exec("reset role; set role authenticated");
  await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({role:'authenticated',app_metadata:{},user_metadata:{vetatlas_admin:true}})]);
  assert.equal((await db.query('select id from public.conditions')).rows.length,1);
  await assert.rejects(db.exec("insert into public.conditions(id,animal) values ('normal','cat')"),/row-level security/i);
  const update=await db.query("update public.conditions set animal='sheep' returning id");
  assert.equal(update.rows.length,0);
  await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({role:'authenticated',app_metadata:{vetatlas_admin:true}})]);
  await db.exec("insert into public.conditions(id,animal) values ('admin','cat')");
  assert.equal((await db.query("update public.conditions set animal='sheep' where id='fixture' returning id")).rows.length,1);
  await assert.rejects(db.exec("delete from public.conditions where id='fixture'"),/permission denied/i);
  await db.exec("reset role");
  assert.equal((await db.query('select count(*)::int as count from public.conditions')).rows[0].count,2);
 }finally{await db.close();}
});
