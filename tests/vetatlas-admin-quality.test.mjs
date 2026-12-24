import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeCatalog, mountQualityCenter } from '../admin-quality.js';
const names = (name) => ({en:name,ku:'کوردی '+name,ar:'عربي '+name});
const base={name:names('Foot rot'),summary:names('article'),affected:'x',causativeAgent:'x',symptoms:['x'],diagnosis:'x',differentials:['x'],treatment:'x',prevention:'x',references:[{title:'Clinical source',url:'https://example.org/x'}]};
const records=[
 {...base,id:'a',animal:'dog',displayName:'<script>alert(1)</script>'},
 {...base,id:'b',animal:'dog',name:names('Different name'),aliases:['Foot rot'],summary:{en:'translation incomplete'},differentials:[],references:[{title:'Image article: picture',url:'https://example.org'}]},
 {...base,id:'c',animal:'sheep'},
 {...base,id:'d',animal:'poultry',deleted:true},
 {...base,id:'e',animal:'poultry',references:[{title:'Unsafe',url:'javascript:alert(1)'}]}
];
const options={diseases:records,animals:['dog','cat','cattle','sheep','poultry'].map(id=>({id,label:id})),photoStatus:r=>r.id==='b'?'missing':r.id==='c'?'unknown':'present'};
test('quality indicators are conservative, species-specific and count unknown photo separately',()=>{
 const r=analyzeCatalog(options);
 assert.equal(r.total,4);assert.equal(r.photos,2);
 assert.deepEqual(r.counts,{ missingPhoto:1,pendingPhoto:1,missingReference:2,translation:1,clinical:1,duplicate:2});
 assert.deepEqual(r.species.map(x=>x.count),[2,0,0,1,1]);
 assert.deepEqual(r.rows.find(row=>row.id==='c').flags,['pendingPhoto']);
 assert.ok(!r.rows.find(row=>row.id==='e').flags.includes('duplicate'));
});
const domModule=process.env.VETATLAS_DOM_MODULE;
test('quality dashboard requires explicit verified state, escapes names and supports review and cleanup',{skip:!domModule},async()=>{
 const {Window}=await import(domModule);
 const window=new Window({url:'https://example.invalid',settings:{disableJavaScriptEvaluation:true,disableCSSFileLoading:true}});
 const host=window.document.createElement('div');window.document.body.append(host);
 let reads=0;
 const readSnapshot=()=>{reads++;return {...options,live:true};};
 const stopGuest=mountQualityCenter(host,{readSnapshot,verified:false});
 assert.equal(reads,0);assert.equal(host.querySelector('.admin-quality'),null);stopGuest();
 const stopAdmin=mountQualityCenter(host,{readSnapshot,verified:true,lang:'en'});
 assert.equal(reads,1);assert.equal(host.querySelectorAll('.quality-stat').length,8);
 assert.equal(host.querySelectorAll('.quality-row').length,4);
 assert.ok(host.textContent.includes('<script>alert(1)</script>'));
 assert.equal(host.querySelectorAll('script').length,0);
 assert.ok(host.querySelector('a[href="#/edit/dog/a"]'));
 const select=host.querySelector('select');select.value='duplicate';select.dispatchEvent(new window.Event('change'));
 assert.equal(host.querySelectorAll('.quality-row').length,2);
 stopAdmin();assert.equal(host.childNodes.length,0);await window.happyDOM.close();
});
