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
      order: () => builder, limit: value => { call.limit = value; return builder; },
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
    'globalThis.fixture = { loadSupabaseConditions, fetchCloudRows, fetchCloudCondition, mergeCloudCatalog, queueCloudPhoto, requestCloudPhoto, dropCloudPhoto }; })();'), context);
  return { ...context.fixture, requests };
}

test('catalog pagination loads all metadata but none of the embedded image bytes', async () => {
  const first = Array.from({ length: 300 }, (_, i) => ({
    id: String(i).padStart(4, '0'), animal: 'sheep', f0: { en: 'Example', ku: 'ناو' }, f1: { ar: 'وصف' },
  }));
  const t = setup([{ data: first }, { data: [{ id: '0300', animal: 'sheep', f0: { en: 'Another' } }] }]);
  const rows = await t.loadSupabaseConditions();
  assert.equal(rows.length, 301);
  assert.equal(rows[0].data.name.ku, 'ناو');
  assert.equal(rows[0].data.summary.ar, 'وصف');
  assert.equal(rows[0].data.image, undefined);
  assert.ok(rows.every(row => row.partial));
  assert.ok(t.requests.every(r => r.select !== 'id,animal,data' && !r.select.includes('data->image,')));
  assert.deepEqual(t.requests[1].filters, [['gt', 'id', '0299']]);
  assert.ok(t.requests.every(r => r.limit === 300));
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


test('photo requests deduplicate in flight, and catalog edits invalidate cached photos', async () => {
  const img = 'data:image/webp;base64,AAA=';
  const t = setup([{ data: { image: img } }, { data: { image: img } }]);
  const d = { id: 'sample-photo', animal: 'sheep' };
  const first = t.requestCloudPhoto('sheep:sample-photo', d);
  assert.equal(t.requestCloudPhoto('sheep:sample-photo', d), first);
  assert.equal(await first, img);
  assert.equal(t.requests.length, 1);
  t.dropCloudPhoto('sheep:sample-photo');
  assert.equal(await t.requestCloudPhoto('sheep:sample-photo', d), img);
  assert.equal(t.requests.length, 2);
});

test('photo queue limits concurrent requests and prioritizes the detail view', async () => {
  const t = setup([]);
  const started = [], releases = [];
  let active = 0, max = 0;
  const work = n => () => new Promise(resolve => {
    started.push(n); active++; max = Math.max(max, active);
    releases[n] = () => { active--; resolve(n); };
  });
  const pending = [0, 1, 2, 3, 4, 5].map(n => t.queueCloudPhoto(work(n), n === 5));
  const tick = () => new Promise(resolve => setImmediate(resolve));
  await tick(); assert.deepEqual(started, [0, 1, 2, 5]);
  releases[0](); await tick(); assert.deepEqual(started, [0, 1, 2, 5]);
  releases[1](); await tick(); releases[2](); await tick();
  assert.deepEqual(started, [0, 1, 2, 5, 3, 4]);
  releases[3](); releases[4](); releases[5]();
  assert.deepEqual(await Promise.all(pending), [0, 1, 2, 3, 4, 5]);
  assert.equal(max, 4);
});

test('transient cloud metadata page gets exactly one retry, same query, fresh abort signal', async () => {
  const t=setup([{status:503,error:{message:'Unavailable'}},{data:[{id:'x',animal:'poultry',f0:{en:'Verified fixture'}}]}]);
  assert.equal((await t.loadSupabaseConditions()).length,1);
  assert.equal(t.requests.length,2);assert.equal(t.requests[0].select,t.requests[1].select);assert.notEqual(t.requests[0].signal,t.requests[1].signal);
});
test('auth denial is not retried and repeated transient failure stops',async()=>{
  const denied=setup([{status:403,error:{message:'Forbidden'}}]);await assert.rejects(denied.loadSupabaseConditions(),e=>e.message==='Forbidden');assert.equal(denied.requests.length,1);
  const unavailable=setup([{status:503,error:{message:'Unavailable'}},{status:503,error:{message:'Unavailable'}}]);await assert.rejects(unavailable.loadSupabaseConditions(),e=>e.message==='Unavailable');assert.equal(unavailable.requests.length,2);
  const absent=setup([{status:503,error:{message:'Unavailable'}}]);await assert.rejects(absent.fetchCloudRows('id',true));assert.equal(absent.requests.length,1);
});
test('network abort error gets one retry', async()=>{const t=setup([{status:0,error:{name:'AbortError',message:'AbortError: The operation was aborted'}},{data:[]}]);assert.equal((await t.loadSupabaseConditions()).length,0);assert.equal(t.requests.length,2)});
