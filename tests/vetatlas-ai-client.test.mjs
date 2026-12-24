import assert from 'node:assert/strict';
import { test } from 'node:test';
globalThis.window = { addEventListener() {} };
globalThis.sessionStorage = { getItem() { return null; }, setItem() {}, removeItem() {} };
const { normalizedSources, contextTurns, readChat, deadlineSignal, errorCode } = await import('../ai.js');
const { translate } = await import('../ai-locales.js');

test('client transport safely rejects malformed and truncated streams and preserves only complete frames', async () => {
  const response = input => new Response(input, { headers: { 'Content-Type': 'application/x-ndjson' } });
  const frames = [];
  await readChat(response('{"sources":[]}\n{"delta":"hello"}\n{"done":true}\n'), frame => frames.push(frame));
  assert.deepEqual(frames, [{ sources: [] }, { delta: 'hello' }]);
  await assert.rejects(readChat(response('{"delta":"partial"}\n'), () => {}), /provider_response/);
  await assert.rejects(readChat(response('null\n'), () => {}), /provider_response/);
  await assert.rejects(readChat(response('{invalid}\n'), () => {}), /provider_response/);
  await assert.rejects(readChat(response('{"error":"provider_rate"}\n'), () => {}), /provider_rate/);
  await assert.rejects(readChat(new Response('{}'), () => {}), /provider_response/);
});
test('source references stay bounded internal links with no arbitrary URL or credential persistence', () => {
  const entries = [
    { animal:'poultry', id:'newcastle-disease-in-chickens', name:'Newcastle disease', url:'https://bad.test/', key:'fixture-key' },
    { animal:'dog', id:'//evil.test', name:'bad' },
    { animal:'dog', id:'dog-ok', name:'A title' },
    { animal:'unknown', id:'x', name:'bad' },
    { animal:'cat', id:'cat-ok', name:'B title' },
    { animal:'dog', id:'dog-extra', name:'Discarded extra' }
  ];
  assert.deepEqual(normalizedSources(entries), [
    { animal:'poultry', id:'newcastle-disease-in-chickens', name:'Newcastle disease' },
    { animal:'dog', id:'dog-ok', name:'A title' },
    { animal:'cat', id:'cat-ok', name:'B title' }
  ]);
});
test('client supports abort and timeout with correctly classified network errors', async () => {
  const controller = new AbortController();
  const signal = deadlineSignal(controller.signal, 1000);
  controller.abort();
  assert.equal(signal.aborted, true);
  assert.equal(errorCode(new DOMException('aborted', 'AbortError'), controller.signal), 'cancelled');
  assert.equal(errorCode(new DOMException('late', 'TimeoutError'), new AbortController().signal), 'timeout');
  assert.equal(errorCode(new TypeError('failed to fetch'), new AbortController().signal), 'networkError');
  const restoreAny = AbortSignal.any, restoreTimeout = AbortSignal.timeout;
  try {
    AbortSignal.any = undefined;
    AbortSignal.timeout = undefined;
    const fallbackController = new AbortController();
    const fallback = deadlineSignal(fallbackController.signal, 1000);
    fallbackController.abort();
    assert.equal(fallback.aborted, true);
    const fallbackTimeout = deadlineSignal(new AbortController().signal, 10);
    await new Promise(resolve => fallbackTimeout.addEventListener('abort', resolve, { once: true }));
    assert.equal(fallbackTimeout.reason.name, 'TimeoutError');
  } finally {
    AbortSignal.any = restoreAny;
    AbortSignal.timeout = restoreTimeout;
  }
});
test('context stays bounded, retry and status translations are present for all interface languages', () => {
  const conversation = Array.from({length:5}, (_,i) => [
    {role:'user', text:'x'.repeat(1800)},
    {role:'assistant', text:'y'.repeat(24000)}
  ]).flat();
  const turns = contextTurns('New question', conversation);
  assert.equal(turns.at(-1).text, 'New question');
  assert.ok(turns.length <= 7 && turns.length % 2 === 1);
  assert.ok(turns.reduce((n, item) => n+item.text.length,0) <= 7200);
  for (const lang of ['ar','ku','en']) for (const key of ['retry','retryHint','retryConnection','connectionError','networkError','offline','online'])
    assert.ok(translate(lang,key));
});
