import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const catalog = JSON.parse(readFileSync(new URL('../data.json', import.meta.url), 'utf8'));
const context = vm.createContext({ state: { data: catalog }, URL });
vm.runInContext(app.slice(app.indexOf('  const REFERENCE_FIELDS'), app.indexOf('  function localizedClinicalFooter')) +
  '\nObject.assign(globalThis, { collectDiseaseReferences, readReferenceLines, normalizeReferenceURL });', context);
const { collectDiseaseReferences, readReferenceLines, normalizeReferenceURL } = context;
const plain = value => JSON.parse(JSON.stringify(value));

test('deduplicates DOI links, refuses unsafe URLs, preserves user title', () => {
  const parsed = plain(readReferenceLines('Title | 10.1000/ABC\nDuplicate | https://doi.org/10.1000/abc\nBad | javascript:alert(1)\nUnsafe | https://user:pass@example.com'));
  assert.deepEqual(parsed.refs, [{ title:'Title', url:'https://doi.org/10.1000/abc' }]);
  assert.deepEqual(parsed.errors,[3,4]);
  assert.equal(normalizeReferenceURL('data:text/html,foo'),'');
  assert.equal(normalizeReferenceURL('https://bad.example\\@good.example'),'');
});

test('moves standalone citations, preserves medical advice and photo attribution', () => {
  const fixture = { animal:'dog', id:'fixture', diagnosis:'Consult your veterinarian. Reference: Journal article, https://doi.org/10.1000/abc. Image credit: Clinic, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/', treatment:'Seek urgent veterinary care.' };
  const actual = plain(collectDiseaseReferences(fixture));
  assert.match(actual.diagnosis,/Consult your veterinarian/);
  assert.match(actual.diagnosis,/Image credit: Clinic/);
  assert.doesNotMatch(actual.diagnosis,/Reference: Journal article/);
  assert.equal(actual.treatment,fixture.treatment);
  assert.equal(actual.references[0].url,'https://doi.org/10.1000/abc');
  assert.ok(!actual.references.some(r=>r.url.includes('creativecommons')));
  assert.match(fixture.diagnosis,/Reference: Journal article/);
});

test('all bundled disease pages have clickable reference or curated supplement', () => {
  for (const d of catalog.diseases) {
    const row = collectDiseaseReferences(d);
    assert.ok(row.references.length, d.animal + '/' + d.id);
    for (const r of row.references) assert.match(r.url,/^https:\/\//);
  }
  const backfill = collectDiseaseReferences({animal:'cattle',id:'foot-and-mouth-disease'});
  assert.match(backfill.references[0].url,/woah\.org/);
  assert.equal(collectDiseaseReferences({animal:'cattle',id:'foot-and-mouth-disease',references:[]}).references.length,0);
});
