import test from 'node:test';
import assert from 'node:assert/strict';
import {clinicalSourceDigest,validateClinicalOverlay,createClinicalLocaleLoader} from '../clinical-localization.js';

const disease={animal:'dog',id:'fixture-disorder',diagnosis:'Recorded diagnosis.',treatment:'Supportive care; do not change the dose.',symptoms:['Sign A','Sign B']};
const entry=async(original,text)=>({source:await clinicalSourceDigest(original),text});
const make=async()=>({version:1,lang:'ku',animal:disease.animal,id:disease.id,fields:{
 diagnosis:await entry(disease.diagnosis,'بەرهەمی تاقیکردنەوە'),treatment:await entry(disease.treatment,'وەرگێڕانی تاقیکردنەوە'),
 symptoms:await entry(disease.symptoms,['نیشانەی یەکەم','نیشانەی دووەم']),imageCredit:await entry('ignored','unsafe metadata')
}});
test('only current exact per-field clinical translations are accepted; raw records are untouched',async()=>{
 const overlay=await make(),orig=JSON.stringify(disease),result=await validateClinicalOverlay(overlay,disease,'ku');
 assert.equal(result.diagnosis,overlay.fields.diagnosis.text);assert.deepEqual(result.symptoms,overlay.fields.symptoms.text);
 assert.equal(Object.hasOwn(result,'imageCredit'),false);assert.equal(JSON.stringify(disease),orig);
 const edited={...disease,treatment:'Updated treatment wording.'};
 const after=await validateClinicalOverlay(overlay,edited,'ku');
 assert.equal(after.treatment,undefined);assert.equal(after.diagnosis,result.diagnosis);
 assert.equal((await validateClinicalOverlay(overlay,{...disease,symptoms:[...disease.symptoms].reverse()},'ku')).symptoms,undefined);
});
test('wrong record, locale, format, length and missing crypto fail closed',async()=>{
 const overlay=await make();
 for (const invalid of [{...overlay,id:'different'},{...overlay,lang:'ar'},{...overlay,animal:'cat'},{...overlay,version:2}])
  assert.deepEqual(await validateClinicalOverlay(invalid,disease,'ku'),{});
 overlay.fields.symptoms.text=['short list'];
 overlay.fields.diagnosis.source='a'.repeat(64);
 overlay.fields.treatment.text='\u202eHidden directional override';
 const after=await validateClinicalOverlay(overlay,disease,'ku');assert.equal(Object.keys(after).length,0);
 assert.equal(Object.keys(await validateClinicalOverlay(await make(),disease,'ku',null)).length,0);
});
test('lazy public manifest/record fetch deduplicates, skips English/unlisted/unsafe paths, rejects unavailable overlay',async()=>{
 const overlay=await make(),calls=[];
 const loader=createClinicalLocaleLoader(async(url,opts)=>{
  calls.push(url);assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');
  const data=url.endsWith('index.json')?{version:1,records:{ku:['dog/fixture-disorder','dog/../unsafe'],ar:[]}}:overlay;
  return{ok:true,text:async()=>JSON.stringify(data)};
 });
 assert.deepEqual(await loader(disease,'en'),{});assert.deepEqual(calls,[]);
 assert.deepEqual(await loader({...disease,id:'../unsafe'},'ku'),{});assert.deepEqual(calls,[]);
 const [a,b]=await Promise.all([loader(disease,'ku'),loader(disease,'ku')]);
 assert.deepEqual(a,b);assert.equal(a.diagnosis,overlay.fields.diagnosis.text);
 assert.deepEqual(calls,['./clinical-locales/index.json','./clinical-locales/ku/dog/fixture-disorder.json']);
 assert.deepEqual(await loader({...disease,id:'unlisted'},'ku'),{});assert.deepEqual(await loader(disease,'ar'),{});
 assert.equal(calls.length,2);
 const bad=createClinicalLocaleLoader(async()=>({ok:false}));assert.deepEqual(await bad(disease,'ku'),{});
});

test('checked-in manifest exactly indexes source-bound public overlays with supported fields',async()=>{
 const fs=await import('node:fs/promises');const root=new URL('../clinical-locales/',import.meta.url);
 const idx=JSON.parse(await fs.readFile(new URL('index.json',root),'utf8'));
 assert.equal(idx.version,1);
 for(const lang of ['ku','ar']) {
  const listed=idx.records[lang];assert.ok(Array.isArray(listed));assert.equal(new Set(listed).size,listed.length);
  const actual=[];
  for(const species of await fs.readdir(new URL(lang+'/',root))) {
   assert.ok(['dog','cat','cattle','sheep','poultry'].includes(species));
   for(const f of await fs.readdir(new URL(lang+'/'+species+'/',root))){
    assert.match(f,/^[a-z0-9]+(?:-[a-z0-9]+)*\.json$/);
    const id=f.slice(0,-5),data=JSON.parse(await fs.readFile(new URL(lang+'/'+species+'/'+f,root),'utf8'));
    assert.equal(data.version,1);assert.equal(data.lang,lang);assert.equal(data.animal,species);assert.equal(data.id,id);
    assert.ok(Object.keys(data.fields).length>0);
    for(const [field,entry] of Object.entries(data.fields)) {
     assert.ok(['causativeAgent','affected','diagnosis','postMortem','treatment','prevention','prognosis','zoonoticNote','meatNote','notifiableNote','diagnosisFooter','postMortemFooter','treatmentFooter','preventionFooter','symptoms','differentials','emergencySigns'].includes(field));
     assert.match(entry.source,/^[a-f0-9]{64}$/);assert.ok((typeof entry.text==='string'&&entry.text.trim())||(Array.isArray(entry.text)&&entry.text.length&&entry.text.every(x=>typeof x==='string'&&x.trim())));
    }
    actual.push(species+'/'+id);
   }
  }
  assert.deepEqual([...listed].sort(),actual.sort());
 }
});
