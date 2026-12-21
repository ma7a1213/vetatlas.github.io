import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../app.js', import.meta.url), 'utf8');

function setup(responses) {
  const requests = [];
  const from = table => {
    const call = { table, filters: [] };
    requests.push(call);
    const builder = {
      select: value => { call.select = value; return builder; },
      order: () => builder, limit: () => builder,
      gt: (...args) => { call.filters.push(['gt', ...args]); return builder; },
      eq: (...args) => { call.filters.push(['eq', ...args]); return builder; },
      not: (...args) => { call.filters.push(['not', ...args]); return builder; },
      neq: (...args) => { call.filters.push(['neq', ...args]); return builder; },
      abortSignal: signal => { call.signal = signal; return builder; },
      maybeSingle: () => Promise.resolve(responses.shift()),
      then: (resolve, reject) => Promise.resolve(responses.shift()).then(resolve, reject)
    };
    return builder;
  };
  const context = vm.createContext({
    window: { matchMedia: () => ({ matches: false }), vetSupabase: { from } },
    document: { documentElement: { dataset: {} }, addEventListener() {} }, AbortController, setTimeout, clearTimeout,
  });
  vm.runInContext(source.replace(/\}\)\(\);\s*$/, '' +
    'globalThis.fixture = { loadSupabaseConditions, fetchCloudRows, fetchCloudCondition, mergeCloudCatalog }; })();'), context);
  return { ...context.fixture, requests };
}

test('catalog pagination loads all metadata but none of the embedded image bytes', async () => {
  const first = Array.from({ length: 100 }, (_, i) => ({
    id: String(i).padStart(4, '0'), animal: 'sheep', f0: { en: 'Example', ku: 'ناو' }, f1: { ar: 'وصف' },
  }));
  const t = setup([{ data: first }, { data: [{ id: '0100', animal: 'sheep', f0: { en: 'Another' } }] }]);
  const rows = await t.loadSupabaseConditions();
  assert.equal(rows.length, 101);
  assert.equal(rows[0].data.name.ku, 'ناو');
  assert.equal(rows[0].data.summary.ar, 'وصف');
  assert.equal(rows[0].data.image, undefined);
  assert.ok(rows.every(row => row.partial));
  assert.ok(t.requests.every(r => r.select !== 'id,animal,data' && !r.select.includes('data->image,')));
  assert.deepEqual(t.requests[1].filters, [['gt', 'id', '0099']]);
  assert.notEqual(t.requests[0].signal, t.requests[1].signal);
});

test('detail photos and authenticated editor hydration target only the exact entry', async () => {
  const image = 'data:image/webp;base64,AAA=';
  const t = setup([{ data: { image } }, { data: { id: 'same', animal: 'sheep', data: { image, _vetatlas_rev: 'rev' } } }]);
  const d = { id: 'same', animal: 'sheep' };
  assert.equal((await t.fetchCloudCondition(d, 'image:data->>image')).image, image);
  assert.equal((await t.fetchCloudCondition(d, 'id, animal, data')).data._vetatlas_rev, 'rev');
  assert.ok(t.requests.every(r => JSON.stringify(r.filters) === JSON.stringify([['eq', 'id', 'same'], ['eq', 'animal', 'sheep']])));
});

test('merge replaces old entries, retains cross-species records and honors tombstones', () => {
  const t = setup([]);
  const base = { animals: [{ id: 'sheep' }, { id: 'cattle' }], diseases: [
    { id: 'shared', animal: 'sheep', name: { en: 'Old' } },
    { id: 'shared', animal: 'cattle', name: { en: 'Cattle' } },
    { id: 'remove-me', animal: 'sheep', name: { en: 'Retired' } }
  ] };
  const live = [
    { id: 'shared', animal: 'sheep', partial: true, data: { name: { en: 'Updated' } } },
    { id: 'remove-me', animal: 'sheep', partial: true, data: { deleted: true } },
  ];
  const catalog = t.mergeCloudCatalog(base, live);
  assert.equal(catalog.diseases.length, 2);
  assert.equal(catalog.diseases.find(row => row.animal === 'sheep').name.en, 'Updated');
  assert.equal(catalog.diseases.find(row => row.animal === 'cattle').name.en, 'Cattle');
});
