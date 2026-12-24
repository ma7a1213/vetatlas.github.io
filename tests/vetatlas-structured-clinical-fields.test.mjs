import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const context = vm.createContext({
  window: { matchMedia: () => ({ matches: false }) },
  document: { documentElement: { dataset: {} }, addEventListener() {} },
  AbortController, setTimeout, clearTimeout,
});
vm.runInContext(source.replace(/\}\)\(\);\s*$/, 'globalThis.fixture = collectStructuredClinicalFields; })();'), context);
const collect = (...args) => JSON.parse(JSON.stringify(context.fixture(...args)));
test('optional clinical fields stay missing on unrelated edits', () => {
 assert.deepEqual(collect('', '', {}), {});
 assert.deepEqual(collect('', '', null), {});
});
test('existing values including malformed legacy values are not overwritten by an unrelated edit', () => {
 const prev = { prognosis: '  Supported text  ', emergencySigns: ['First warning ', 'Second warning'] };
 assert.deepEqual(collect(prev.prognosis, prev.emergencySigns.join('\n'), prev), {});
 assert.deepEqual(collect('', '', { prognosis: null, emergencySigns: 'Legacy text' }), {});
 assert.deepEqual(collect('Line one\nLine two', 'First\nSecond', { prognosis: 'Line one\r\nLine two', emergencySigns: ['First\r\nSecond'] }), {});
});
test('changed prognosis and emergency signs update only these fields and deduplicate list entries', () => {
 const previous = { prognosis: 'Prior prognosis', emergencySigns: ['First warning'], treatment: 'unchanged' };
 const patch = collect(' Revised prognosis ', 'First warning\n New sign\nNew sign\n ', previous);
 assert.deepEqual(patch, { prognosis: 'Revised prognosis', emergencySigns: ['First warning', 'New sign'] });
 assert.deepEqual({ ...previous, ...patch }.treatment, 'unchanged');
 assert.deepEqual(collect('Prior prognosis','First warning\nSecond warning',previous), { emergencySigns: ['First warning','Second warning'] });
});
