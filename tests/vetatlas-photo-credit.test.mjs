import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const context = vm.createContext({
  window: { matchMedia: () => ({ matches: false }) },
  document: { documentElement: { dataset: {} }, addEventListener() {} },
  URL, AbortController, setTimeout, clearTimeout,
});
vm.runInContext(source.replace(/\}\)\(\);\s*$/, 'globalThis.fixture = { collectPhotoCredit, photoCreditValues }; })();'), context);
const collect = (...args) => JSON.parse(JSON.stringify(context.fixture.collectPhotoCredit(...args)));
const credit = {source:'https://example.org/photo',title:'Original photo',author:'Named author',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',changes:'Resized',graphic:true,width:100,height:150};
test('unrelated edits preserve exact existing credit including unknown metadata and dimensions', () => {
 const existing = {...credit, custom: 'old metadata'};
 assert.deepEqual(collect(context.fixture.photoCreditValues(existing), existing,false,true), {valid:true,credit:existing});
 assert.deepEqual(collect({},undefined,false,false), {valid:true});
 const malformed = {source:'broken legacy URL'};
 assert.deepEqual(collect(context.fixture.photoCreditValues(malformed),malformed,false,true), {valid:true,credit:malformed});
});
test('new photo never inherits old attribution; optional blank credit stays blank',()=>{
 assert.deepEqual(collect({},credit,true,true),{valid:true,credit:null});
 const result=collect({...credit,author:'New author'},credit,true,true);
 assert.equal(result.valid,true);assert.equal(result.credit.author,'New author'); assert.equal(result.credit.width,undefined);
 assert.deepEqual(collect({},credit,true,false),{valid:true,credit:null});
});
test('new or revised attribution requires safe URLs and actual author/license; no invented placeholders',()=>{
 const base={source:'https://example.org/photo',author:'Actual author',license:'CC0',licenseUrl:'https://creativecommons.org/publicdomain/zero/1.0/'};
 for(const patch of [{source:'javascript:alert(1)'},{source:'https://a:b@example.org/photo'},{source:'http://example.org'},{author:''},{license:''},{licenseUrl:'data:text/html,hi'},{licenseUrl:'https://x:y@creativecommons.org/'}]){
  assert.deepEqual(collect({...base,...patch},null,true,true),{valid:false});
 }
 assert.deepEqual(collect(base,null,true,false),{valid:false});
 const result=collect({...base,title:'Figure 2',changes:'Cropped',graphic:true},null,true,true);
 assert.equal(result.valid,true);assert.equal(result.credit.title,'Figure 2');assert.equal(result.credit.graphic,true);
});
test('explicit unchanged-photo edit preserves image dimensions and graphic flag, clear action is explicit',()=>{
 const result=collect({...credit,author:'Updated author'},credit,false,true);
 assert.equal(result.valid,true);assert.equal(result.credit.width,100);assert.equal(result.credit.graphic,true);
 assert.deepEqual(collect({},credit,false,true),{valid:true,credit:null});
 assert.deepEqual(collect({graphic:true},undefined,true,true),{valid:true,credit:{graphic:true}});
});
