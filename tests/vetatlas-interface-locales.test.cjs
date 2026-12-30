'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'..'),source=fs.readFileSync(path.join(root,'app.js'),'utf8'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const dictionary=vm.runInNewContext(source.slice(source.indexOf('const STRINGS ='),source.indexOf('/* ---------- App state ---------- */'))+';'+source.slice(source.indexOf('const COMPANION_STRINGS ='),source.indexOf('function t(key'))+'; Object.fromEntries(["en","ku","ar"].map(k=>[k,{...STRINGS[k],...COMPANION_STRINGS[k]}]))');
test('every interactive interface key and interpolation placeholder is present in English, Sorani and Arabic',()=>{
  const keys=Object.keys(dictionary.en);
  const tokens=x=>[...x.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort();
  for(const lang of ['ku','ar']) {
    assert.deepEqual(Object.keys(dictionary[lang]).sort(),keys.sort());
    for(const key of keys) {
      assert(dictionary[lang][key].trim(),lang+' '+key);
      assert.deepEqual(tokens(dictionary[lang][key]),tokens(dictionary.en[key]),lang+' '+key);
    }
  }
});
test('loading shell, navigation, and emergency disclaimer use localized labels',()=>{
  const keys=[...html.matchAll(/data-i18n(?:-aria)?="([^"]+)"/g)].map(m=>m[1]);
  for(const key of keys)for(const lang of ['en','ku','ar'])assert(dictionary[lang][key],lang+' '+key);
  assert.match(html,/id="journal-title" data-i18n="uiJournalTitle"/);
  assert.match(html,/class="disclaimer-english" data-i18n="eduStrip"/);
  assert.doesNotMatch(source,/aria-label="Breadcrumb"/);
  assert.match(source,/document.querySelectorAll\('\[data-i18n-aria\]'\)/);
});
test('English fallbacks are not used for loading, reportability or admin destructive confirmations',()=>{
  for(const lang of ['ku','ar'])for(const key of ['loading','uiDeleteDisease','uiDeleteDiseaseConfirm','uiDeleteAnimalConfirm','uiAnimalDeleted','uiAnimalDeleteFailed','uiDiseaseDeleted','uiDiseaseDeleteFailed','symptomsHeading','diagnosisHeading','reportable','zoonoticRisk']) {
    assert.notEqual(dictionary[lang][key],dictionary.en[key]);
  }
  assert.match(dictionary.ku.reportable,/ڕابگەیەنرێت/);
  assert.match(dictionary.ar.zoonoticRisk,/الانتقال إلى الإنسان/);
  assert.match(source,/window.confirm\(t\('uiDeleteDiseaseConfirm', \{ name: localizedName\(disease\) \}\)\)/);
  assert.match(source,/window.confirm\(t\('uiDeleteAnimalConfirm', \{ name: tr\(animal\) \}\)\)/);
});
test('alternate names use the actual fallback language rather than assuming Sorani',()=>{
  const body=source.slice(source.indexOf('  function altName(d)'),source.indexOf('  function systemChip'));
  const context={state:{lang:'en'},tr:o=>o.en,repairText:s=>String(s||'')};
  vm.runInNewContext(body+'; result=altName({name:{en:"English",ku:"",ar:"عربي"}});',context);
  assert.equal(context.result.lang,'ar');
  assert.equal(context.result.value,'عربي');
  assert.match(source,/lang="\$\{other.lang\}" dir="\$\{langDir\(other.lang\)\}"/);
});

test('homepage presents consistent brand identity and meaningful scope before and after hydration',()=>{
  assert.match(html,/<link rel="canonical" href="https:\/\/vetatlas\.dpdns\.org\/">/);
  const schema=JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1]);
  assert.equal(schema['@type'],'WebSite');assert.equal(schema.name,'VetAtlas');assert.equal(schema.url,'https://vetatlas.dpdns.org/');
  assert(schema.alternateName.includes('Vet Atlas'));
  assert(html.includes('>'+dictionary.en.uiJournalTitle+'</h1>'));
  for(const key of ['uiBrandAboutTitle','uiBrandAboutScope','uiBrandAboutLanguage']){
    assert(html.includes('data-i18n="'+key+'">'+dictionary.en[key]));
    assert(source.includes("t('"+key+"')"));
    for(const lang of ['ku','ar'])assert.notEqual(dictionary[lang][key],dictionary.en[key]);
  }
  assert.match(dictionary.en.uiJournalTitle,/^VetAtlas/);
  assert.match(dictionary.en.uiBrandAboutScope,/dogs, cats, cattle, sheep and poultry/);
  assert.match(dictionary.en.uiBrandAboutLanguage,/original English is clearly labeled/);
});
