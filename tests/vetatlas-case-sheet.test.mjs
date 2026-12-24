import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../case-sheet.js', import.meta.url), 'utf8');
const { buildCaseSheetPdf } = await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const catalog = JSON.parse(readFileSync(new URL('../data.json', import.meta.url),'utf8'));

test('Case Sheet builds individualized A4 AcroForm PDF with 15 native widgets', () => {
  const pdf = Buffer.from(buildCaseSheetPdf({disease:'Patellar luxation (dog)',species:'Dog'})).toString();
  assert.match(pdf,/^%PDF-1\.7/);
  assert.match(pdf,/\/MediaBox \[0 0 595\.28 841\.89\]/);
  assert.match(pdf,/\/AcroForm \d+ 0 R/);
  assert.equal((pdf.match(/\/Subtype \/Widget/g)||[]).length,15);
  assert.match(pdf,/Patellar luxation \\\(dog\\\)/);
  assert.match(pdf,/\/T \(animal\) \/TU \(Animal \/ species\) \/V \(Dog\)/);
  for (const field of ['patient_id','history','symptoms','exam','diagnostics','assessment','treatment','follow_up','signature']) {
    assert.ok(pdf.includes('/T ('+field+')'));
  }
  const start = Number(pdf.match(/startxref\n(\d+)/)[1]);
  assert.equal(pdf.slice(start,start+4),'xref');
});

test('each bundled disease can provide a blank PDF with no stored private field values', () => {
  for (const d of catalog.diseases) {
    const pdf = Buffer.from(buildCaseSheetPdf({disease:d.name?.en || d.id,species:d.animal})).toString();
    assert.match(pdf,/\/T \(patient_id\).*?\/V \(\)/);
    assert.match(pdf,/\/T \(history\).*?\/V \(\)/);
    assert.match(pdf,/\/T \(treatment\).*?\/V \(\)/);
    assert.match(pdf,/%%EOF\n$/);
  }
  assert.doesNotMatch(source,/\b(?:localStorage|sessionStorage|fetch|XMLHttpRequest)\s*[.(]/);
});
