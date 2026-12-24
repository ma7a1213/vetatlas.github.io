import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {fileURLToPath} from 'node:url';
import {test} from 'node:test';

const domModule = process.env.VETATLAS_DOM_MODULE;
test('guest form and existing admin route keep feedback private', {skip:!domModule}, async () => {
const {Window} = await import(domModule);
const repo=fileURLToPath(new URL('..',import.meta.url)).replace(/\/$/,'');
const dataset=JSON.parse(await fs.readFile(repo+'/data.json','utf8'));
const disease=dataset.diseases.find(d=>d.animal==='cattle' && d.id==='retained-placenta');
assert.ok(disease);
const w=new Window({url:'https://vetatlas.dpdns.org/#/disease/'+disease.animal+'/'+disease.id,settings:{disableJavaScriptEvaluation:true}});
const html=await fs.readFile(repo+'/index.html','utf8');
const source=await fs.readFile(repo+'/app.js','utf8');
w.document.write(html);
for(const key of ['document','location','history','localStorage','sessionStorage','HTMLElement','MutationObserver','Element','CustomEvent','Event','FormData','DOMParser']) globalThis[key]=w[key];
globalThis.window=w;
globalThis.requestAnimationFrame=w.requestAnimationFrame.bind(w);
globalThis.cancelAnimationFrame=w.cancelAnimationFrame.bind(w);
const authListeners=new Set();
let session=null;
let serverUserOverride;

const user={id:'00000000-1111-4111-8111-111111111111',email:'fixture@example.invalid',email_confirmed_at:'2026-01-01T00:00:00Z',app_metadata:{},user_metadata:{vetatlas_display_name:'ئارام حەسەن'}};
const admin={...user,id:'00000000-2222-4222-8222-222222222222',email:'admin@example.invalid',app_metadata:{vetatlas_admin:true}};
function authChange(next) {
  session=next ? {user:next,access_token:'local-only-token'} : null;
  for(const cb of authListeners) cb(next ? 'SIGNED_IN' : 'SIGNED_OUT',session);
}
const auth = {
  onAuthStateChange(cb){authListeners.add(cb);queueMicrotask(()=>{if(authListeners.has(cb))cb('INITIAL_SESSION',session);});return {data:{subscription:{unsubscribe:()=>authListeners.delete(cb)}}};},
  getSession:async()=>({data:{session}}),
  getUser:async()=>({data:{user:serverUserOverride??session?.user}}),
  signInWithPassword:async()=>{authChange(user);return {data:{user,session}};},
  signOut:async()=>{authChange(null);return {error:null};}
};
const query={select(){return this;},order(){return this;},limit(){return this;},not(){return this;},neq(){return this;},abortSignal(){return Promise.resolve({data:[]});}};
w.SUPABASE_CONFIG={url:'https://example.supabase.co',anonKey:'sb_publishable_local_fixture'};
w.supabase={createClient:()=>({auth,from:()=>query})};
const append=w.document.head.append.bind(w.document.head);
w.document.head.append=(...nodes)=>{for(const node of nodes) if(node.tagName==='SCRIPT') { const cb=node.onload; queueMicrotask(()=>cb?.()); } else append(node);};
const actions=[];
const feedbackId='00000000-3333-4333-8333-333333333333';
let seenAt=null;
function fixtureRow(){return {id:feedbackId,animal:disease.animal,diseaseId:disease.id,createdAt:'2026-12-22T10:00:00Z',seenAt};}
globalThis.fetch=w.fetch=async (input, options={})=>{
  const url=String(input);
  if(url.includes('data.json')) return Response.json(dataset);
  if(url.includes('/settings')) return Response.json({external:{email:true,google:true},disable_signup:false,mailer_autoconfirm:false});
  if(url.includes('/vetatlas-feedback')){
    const body=JSON.parse(options.body); actions.push(body.action);
    if(body.action==='unread') return Response.json({count:seenAt?0:1});
    if(body.action==='list') return Response.json({reports:[fixtureRow()]});
    if(body.action==='submit') {assert.equal(options.headers.Authorization,undefined);assert.equal(body.name,'ئارام حەسەن');return Response.json({ok:true});}
    if(body.action==='view'){
      seenAt='2026-12-22T14:00:00Z';
      return Response.json({report:{...fixtureRow(),message:'Fixture article error',senderName:'ئارام حەسەن'}});
    }
  }
  throw Error('Unmocked request: '+url);
};
const resolved=source.replace(/import\(['"]\.\/([^?'"]+)(?:\?[^'"]+)?['"]\)/g,(_m,file)=>'import('+JSON.stringify(pathToFileURL(repo+'/'+file).href)+')');
await import('data:text/javascript;base64,'+Buffer.from(resolved).toString('base64'));
w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
async function expect(predicate,label){
  for(let i=0;i<100;i++){if(predicate())return;await new Promise(r=>setTimeout(r,15));}
  console.log({hash:w.location.hash,cloud:!!w.vetSupabase,listeners:authListeners.size,heading:w.document.querySelector('main h1')?.textContent});assert.fail(label);
}
function go(hash){w.location.hash=hash;w.dispatchEvent(new w.Event('hashchange'));}
await expect(()=>w.document.querySelector('main [data-disease-feedback] form')?.hidden === false,'guest can see report form');
const form=w.document.querySelector('main [data-disease-feedback] form');
const name=form.querySelector('#disease-feedback-name');
assert.equal(name.value,'');
assert.equal(name.readOnly,false);
name.value='ئارام حەسەن';
name.dispatchEvent(new w.Event('input',{bubbles:true}));
const text=form.querySelector('textarea');text.value='Please check the guide.';text.dispatchEvent(new w.Event('input',{bubbles:true}));
form.dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true}));
await expect(()=>actions.includes('submit'),'article reaches report endpoint');
go('#/account');
await expect(()=>w.document.querySelector('#login-form'),'existing account remains administrator sign-in');
assert.ok(!w.document.querySelector('main [data-feedback-unread]'));
assert.ok(!w.document.querySelector('main [data-admin-quality]'));
go('#/feedback');
await expect(()=>!w.document.querySelector('main [data-feedback-unread]') && !actions.includes('list'),'non-admin does not get inbox');
authChange(admin);
go('#/account');
await expect(()=>w.document.querySelector('main [data-feedback-unread]')?.textContent.trim()==='1','administration page loads unread badge');
await expect(()=>w.document.querySelector('main .admin-quality'),'verified administrator sees catalog quality center');
assert.ok(w.document.querySelector('main .quality-stat'));
go('#/feedback');
await expect(()=>w.document.querySelector('main a[href="#/disease/cattle/retained-placenta"]'),'inbox links to exact article');
assert.ok(!actions.includes('view'));
assert.ok(!w.document.querySelector('main').textContent.includes('ئارام حەسەن'));
const open=[...w.document.querySelectorAll('main button')].find(el=>el.textContent==='Open report');
assert.ok(open);
open.click();
await expect(()=>w.document.querySelector('main').textContent.includes('Fixture article error'),'open shows private report body');
assert.equal(actions.filter(a=>a==='view').length,1);
assert.equal(w.document.querySelector('main bdi')?.textContent,'ئارام حەسەن');
serverUserOverride=user;
go('#/account');
await expect(()=>w.document.querySelector('main [data-admin-quality]')?.textContent.includes('could not be verified'),'server verification rejects a stale admin claim');
assert.ok(!w.document.querySelector('main .admin-quality'));
authChange(null);
await expect(()=>!w.document.querySelector('main').textContent.includes('Fixture article error'),'sign-out removes private inbox');
assert.ok(!w.document.querySelector('main [data-admin-quality]'));
await w.close();
});
