import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPersonalKeyHandler } from '../supabase/functions/vetatlas-personal-key/handler.mjs';

const site = 'https://vetatlas.dpdns.org';
const base = 'https://supabase.fixture.invalid';
const alice = '00000000-0000-4000-8000-000000000001';
const bob = '00000000-0000-4000-8000-000000000002';
const records = new Map();
const calls = [];
const env = { SUPABASE_URL: base, SUPABASE_ANON_KEY: 'fixture-anon', SUPABASE_SERVICE_ROLE_KEY: 'sb_secret_fixture' };
const create = () => {
  records.clear(); calls.length = 0;
  return createPersonalKeyHandler(env, async (url, options) => {
    if (url === base + '/auth/v1/user') {
      const token = options.headers.Authorization;
      if (token === 'Bearer fixture.alice.signature') return Response.json({ id: alice });
      if (token === 'Bearer fixture.bob.signature') return Response.json({ id: bob });
      if (token === 'Bearer fixture.anonymous.signature') return Response.json({ id: alice, is_anonymous: true });
      return Response.json({}, { status: 401 });
    }
    if (url === base + '/rest/v1/rpc/vetatlas_personal_key_operation') {
      assert.equal(options.headers.apikey, env.SUPABASE_SERVICE_ROLE_KEY);
      const { p_owner: owner, p_action: action, p_model: model, p_key: key } = JSON.parse(options.body);
      calls.push({ owner, action });
      if (action === 'save') records.set(owner, { saved: true, model, key });
      if (action === 'forget') records.delete(owner);
      // Deliberately over-return a key in the fixture to prove Edge never passes
      // secrets to callers through status, save, or forget responses.
      return Response.json(records.get(owner) || { saved: false, model: null });
    }
    assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-helium:streamGenerateContent?alt=sse');
    assert.equal(options.headers['x-goog-api-key'], 'fixture-alice-secret');
    assert.doesNotMatch(options.body, /fixture-alice-secret|attacker-key/);
    calls.push({ provider: 'gemini' });
    const frame = { candidates: [{ content: { parts: [{ text: 'Text echoed: fixture-alice-secret' }] }, finishReason: 'STOP' }] };
    return new Response('data: ' + JSON.stringify(frame) + '\n\n', { headers: { 'Content-Type': 'text/event-stream' } });
  });
};
const turn = [{ role: 'user', text: 'What is a routine dog checkup?' }];
function post(handle, body, bearer = 'fixture.alice.signature', origin = site) {
  return handle(new Request(base + '/functions/v1/vetatlas-personal-key', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', ...(bearer ? { Authorization: 'Bearer ' + bearer } : {}) },
    body: JSON.stringify(body)
  }));
}
test('credential metadata and requests are scoped to the verified account, never client IDs or secrets', async () => {
  const handle = create();
  const save = await post(handle, { action: 'save', owner: bob, p_owner: bob, key: 'fixture-alice-secret', model: 'gemini-helium' });
  assert.equal(save.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(await save.json(), { saved: true, model: 'gemini-helium' });
  assert.deepEqual(await (await post(handle, { action: 'status' })).json(), { saved: true, model: 'gemini-helium' });
  assert.equal(calls[0].owner, alice);
  assert.deepEqual(await (await post(handle, { action: 'status', owner: alice }, 'fixture.bob.signature')).json(), { saved: false, model: null });
  assert.equal((await post(handle, { action: 'chat', turns: turn, owner: alice }, 'fixture.bob.signature')).status, 409);
  const answer = await post(handle, { action: 'chat', turns: turn, key: 'attacker-key', model: 'bad-model', endpoint: 'https://evil.invalid' });
  const text = await answer.text();
  assert.match(text, /Text echoed: \[redacted\]/);
  assert.doesNotMatch(text, /fixture-alice-secret|attacker-key/);
  assert.match(text, /"done":true/);
  assert.deepEqual(await (await post(handle, { action: 'forget' })).json(), { saved: false, model: null });
  assert.equal((await post(handle, { action: 'chat', turns: turn })).status, 409);
});
test('unauthenticated, expired, anonymous and other-origin operations cannot open the vault', async () => {
  const handle = create();
  for (const token of [null, 'expired.token.signature', 'fixture.anonymous.signature']) {
    assert.equal((await post(handle, { action: 'status' }, token)).status, 401);
  }
  assert.equal((await post(handle, { action: 'status' }, undefined, 'https://wrong.invalid')).status, 403);
  assert.equal(calls.length, 0);
});
test('invalid models and keys cannot reach storage; urgent content stays on the local safety path', async () => {
  const handle = create();
  assert.equal((await post(handle, { action: 'save', key: 'fixture-key', model: 'models/gemini-helium' })).status, 400);
  assert.equal((await post(handle, { action: 'save', key: 'short', model: 'gemini-helium' })).status, 400);
  assert.equal(calls.length, 0);
  await post(handle, { action: 'save', key: 'fixture-alice-secret', model: 'gemini-helium' });
  const urgent = await (await post(handle, { action: 'chat', animal: 'dog', turns: [{ role: 'user', text: 'My dog cannot breathe' }] })).json();
  assert.ok(urgent.emergency);
  assert.equal(calls.some(x => x.provider), false);
});
