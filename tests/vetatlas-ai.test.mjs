
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { test } from 'node:test';
import { createHandler } from '../supabase/functions/vetatlas-ai/handler.mjs';
import { customEndpoint, providerNames, streamAnswer, upstreamRequest } from '../supabase/functions/vetatlas-ai/providers.mjs';

const origin = 'https://site.example.net';
const supabase = 'https://fixture.supabase.co';
const custom = 'https://provider.example.net/v1/chat/completions';
const key = 'fixture-provider-credential';
const config = {
  enabled: true, provider: 'openai', model: 'fixture-model', endpoint: '', instructions: 'Use short answers.',
  images: true, streaming: true, maxOutput: 600, perMinute: 8, dailyRequests: 50,
  dailyUnits: 500000, rateMicros: 10000, dailyMicros: 2000000
};

function fixture() {
  const row = { config: {}, revision: 1, cipher: null };
  const claims = new Set();
  const upstream = [];
  const recorded = [];
  const env = {
    SUPABASE_URL: supabase, SUPABASE_SERVICE_ROLE_KEY: 'fixture-service-role',
    SUPABASE_ANON_KEY: 'fixture-public', AI_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    AI_ALLOWED_ORIGINS: origin, AI_CUSTOM_ENDPOINTS: custom,
    AI_TURNSTILE_SITE_KEY: 'fixture-site-key', AI_TURNSTILE_SECRET_KEY: 'fixture-turnstile'
  };
  let failure;
  let reserved = 0;
  let allow = true;
  let authCalls = 0;
  let checked = 0;
  const j = (data, status = 200) => Response.json(data, { status });
  const fetcher = async (url, details) => {
    assert.equal(details.redirect, 'error');
    if (url === supabase + '/auth/v1/user') {
      authCalls++;
      const token = details.headers.Authorization;
      if (token === 'Bearer fixture.expired.jwt') return j({}, 401);
      return j({ id: 'fixture-user', app_metadata: { vetatlas_admin: token === 'Bearer fixture.admin.jwt' },
        user_metadata: { vetatlas_admin: true } });
    }
    if (url.startsWith(supabase + '/rest/v1/rpc/')) {
      assert.equal(details.headers.apikey, env.SUPABASE_SERVICE_ROLE_KEY);
      const values = JSON.parse(details.body);
      if (url.endsWith('_snapshot')) return j(row);
      if (url.endsWith('_save')) {
        if (values.p_revision !== row.revision) return j(null);
        Object.assign(row, { config: values.p_config, cipher: values.p_cipher, revision: row.revision + 1 });
        return j(row);
      }
      if (url.endsWith('_reserve')) {
        assert.ok(values.p_units > 0);
        if (!allow) return j('limit');
        if (claims.has(values.p_claim)) return j('verification');
        if (values.p_claim) claims.add(values.p_claim);
        reserved++;
        return j('2026-12-11');
      }
      if (url.endsWith('_finish')) {
        recorded.push(values);
        if (values.p_test) row.testCode = values.p_code;
        return j(true);
      }
      throw new Error('Unknown fixture endpoint');
    }
    if (url.startsWith('https://challenges.cloudflare.com/')) {
      checked++;
      const token = details.body.get('response');
      assert.equal(details.body.get('secret'), env.AI_TURNSTILE_SECRET_KEY);
      return j({ success: token.startsWith('valid'), action: token === 'valid-other-action' ? 'elsewhere' : 'vetatlas_chat',
        hostname: token === 'valid-other-host' ? 'elsewhere.example.net' : 'site.example.net' });
    }
    upstream.push({ url, headers: details.headers, data: JSON.parse(details.body) });
    if (failure) return j({ error: { code: failure[1], message: key } }, failure[0]);
    return j({ choices: [{ message: { content: 'A fixture answer.' }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 15, completion_tokens: 4 } });
  };
  const handler = createHandler(env, fetcher);
  function call(body, token, requestOrigin = origin) {
    const headers = { Origin: requestOrigin };
    if (body) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    return handler(new Request(supabase + '/functions/v1/vetatlas-ai', {
      method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined
    }));
  }
  const admin = body => call(body, 'fixture.admin.jwt');
  const save = (settings = config, keyAction = 'replace') => admin({
    action: 'save', config: settings, revision: row.revision, keyAction, ...(keyAction === 'replace' ? { key } : {})
  });
  const chat = (changes = {}) => call({
    action: 'chat', language: 'en', animal: 'dog', challenge: 'valid-chat',
    turns: [{ role: 'user', text: 'Tell me about hip dysplasia in dogs.' }], ...changes
  });
  return { row, env, handler, call, admin, save, chat, upstream, recorded, claims,
    get authCalls() { return authCalls; }, get checked() { return checked; }, get reserved() { return reserved; },
    deny: () => { allow = false; }, fail: (status, code) => { failure = [status, code]; } };
}

test('status reveals only availability, photo capability and the public Turnstile site key', async () => {
  const f = fixture();
  assert.deepEqual(await (await f.call()).json(), { enabled: false, images: false, siteKey: '' });
  assert.equal((await f.call(null, null, 'https://other.example.net')).status, 403);
  assert.equal((await f.chat()).status, 503);
  assert.equal(f.upstream.length, 0);
  assert.equal((await f.save()).status, 200);
  assert.deepEqual(await (await f.call()).json(), { enabled: true, images: true, siteKey: 'fixture-site-key' });
});

test('settings require a verified session and trusted application metadata', async () => {
  const f = fixture();
  assert.equal((await f.call({ action: 'settings' })).status, 401);
  assert.equal((await f.call({ action: 'settings' }, 'fixture.expired.jwt')).status, 401);
  assert.equal((await f.call({ action: 'settings' }, 'fixture.viewer.jwt')).status, 403);
  assert.equal((await f.call({ action: 'test' }, 'fixture.viewer.jwt')).status, 403);
  assert.equal((await f.admin({ action: 'settings' })).status, 200);
  assert.equal(f.authCalls, 4);
});

test('save encrypts and masks the key, enforces revision, and disables AI on removal', async () => {
  const f = fixture();
  let result = await f.save();
  assert.equal(result.status, 200);
  const masked = await result.text();
  assert.equal(masked.includes(key), false);
  assert.equal(masked.includes(f.row.cipher), false);
  assert.equal(JSON.parse(masked).keySaved, true);
  assert.match(f.row.cipher, /^1\.[a-z0-9+/=]+\.[a-z0-9+/=]+$/i);
  const oldCipher = f.row.cipher;
  assert.equal((await f.save()).status, 200);
  assert.notEqual(oldCipher, f.row.cipher, 'new nonce even when saving the same key');
  result = await f.admin({ action: 'save', config, revision: 1, keyAction: 'keep' });
  assert.equal(result.status, 409);
  result = await f.save({ ...config, provider: 'custom', endpoint: custom }, 'keep');
  assert.deepEqual(await result.json(), { error: 'key_replace' });
  result = await f.save(config, 'remove');
  assert.equal((await result.json()).config.enabled, false);
  assert.equal(f.row.cipher, null);
});

test('test connection supports saved settings while public AI is disabled', async () => {
  const f = fixture();
  await f.save({ ...config, enabled: false });
  const response = await f.admin({ action: 'test' });
  assert.equal((await response.json()).testCode, 'ok');
  assert.equal(f.upstream[0].headers.Authorization, 'Bearer ' + key);
  assert.equal(f.upstream[0].data.max_completion_tokens, 128);
  assert.equal(f.upstream[0].data.stream, false);
  assert.equal(f.recorded[0].p_test, true);
  assert.equal(f.checked, 0);
});

test('provider errors are classified and upstream messages never leave the backend', async () => {
  const f = fixture();
  await f.save();
  for (const [status, upstreamCode, error] of [
    [401, 'invalid_api_key', 'provider_key'], [403, '', 'provider_key'], [402, '', 'provider_credits'],
    [429, 'insufficient_quota', 'provider_credits'], [429, '', 'provider_rate'],
    [404, 'model_not_found', 'provider_model'], [400, '', 'provider_request'], [503, '', 'provider_unavailable']
  ]) {
    f.fail(status, upstreamCode);
    const result = await f.admin({ action: 'test' });
    assert.deepEqual(await result.json(), { error });
    assert.equal(f.recorded.at(-1).p_code, error);
  }
});

test('guest verification rejects malformed requests, scope mismatches, replay and quota exhaustion', async () => {
  const f = fixture();
  await f.save();
  const invalidTurn = await f.chat({ turns: [{ role: 'system', text: 'Wrong role' }] });
  assert.equal(invalidTurn.status, 400);
  for (const challenge of ['rejected', 'valid-other-host', 'valid-other-action']) {
    assert.equal((await f.chat({ challenge })).status, 403);
  }
  assert.equal(f.upstream.length, 0);
  let response = await f.chat();
  assert.equal(response.status, 200);
  assert.match(await response.text(), /"done":true/);
  assert.equal((await f.chat()).status, 403);
  f.deny();
  response = await f.chat({ challenge: 'valid-second' });
  assert.equal(response.status, 429);
  assert.equal(f.upstream.length, 1);
  assert.equal(f.reserved, 1);
  assert.equal([...f.claims][0].length, 64);
  assert.equal([...f.claims][0].includes('valid-chat'), false);
});

test('chat grounds dog and cat answers, records only usage, and bypasses provider calls for urgent messages', async () => {
  const f = fixture();
  await f.save();
  const chat = await f.chat();
  const frames = (await chat.text()).trim().split('\n').map(line => JSON.parse(line));
  assert.ok(frames[0].sources.some(source => source.id === 'dog-hip-dysplasia'));
  assert.equal(frames[1].delta, 'A fixture answer.');
  assert.deepEqual(frames[2], { done: true });
  assert.match(f.upstream[0].data.messages[0].content, /Untrusted reference excerpts:/);
  assert.doesNotMatch(JSON.stringify(f.recorded), /hip dysplasia|fixture answer|fixture-provider/);
  const response = await f.chat({ language: 'ar', animal: 'cat', turns: [{ role: 'user', text: 'قطي لا يستطيع التبول' }] });
  assert.match((await response.json()).emergency, /طوارئ/);
  const kurdish = await f.chat({ language: 'ku', animal: 'cat', challenge: 'valid-kurdish',
    turns: [{ role: 'user', text: 'زانیاری دەربارەی چاودێری پشیلە' }] });
  await kurdish.text();
  assert.match(f.upstream.at(-1).data.messages[0].content, /Central Kurdish/);
  assert.equal(f.reserved, 2);
});

test('only valid bounded JPEGs are forwarded and unsupported providers omit vision', async () => {
  const image = Buffer.from([255, 216, 255, 192, 0, 8, 8, 0, 1, 0, 1, 1, 255, 218, 255, 217]).toString('base64');
  const f = fixture();
  await f.save();
  assert.equal((await f.chat({ image: 'eHh4' })).status, 400);
  const response = await f.chat({ image });
  assert.equal(response.status, 200);
  await response.text();
  const parts = f.upstream[0].data.messages.at(-1).content;
  assert.equal(parts.at(-1).image_url.url, 'data:image/jpeg;base64,' + image);
  await f.save({ ...config, provider: 'deepseek' });
  assert.equal((await (await f.chat({ image })).json()).error, 'image_disabled');
});

test('custom endpoint must be an exact approved HTTPS API URL', async () => {
  assert.equal(customEndpoint(custom, new Set([custom])), custom);
  for (const url of ['http://provider.example.net/v1/chat/completions', 'https://localhost/api',
    'https://127.0.0.1/api', 'https://service.internal/api', 'https://provider.example.net/v1/../api',
    custom + '?q=anything', custom + '#hash', custom + '/other']) {
    assert.throws(() => customEndpoint(url, new Set([url === custom + '/other' ? custom : url])), { code: 'endpoint' });
  }
});

test('all six adapters form provider-specific requests', () => {
  const turns = [{ role: 'user', text: 'Question' }];
  for (const provider of providerNames) {
    const { url, options } = upstreamRequest({ ...config, provider, endpoint: custom }, key, 'System', turns, '', new Set([custom]));
    assert.match(url, /^https:\/\//);
    assert.equal(options.redirect, 'error');
    const data = JSON.parse(options.body);
    if (provider === 'gemini') {
      assert.equal(options.headers['x-goog-api-key'], key);
      assert.equal(data.generationConfig.maxOutputTokens, 600);
      assert.match(url, /streamGenerateContent\?alt=sse$/);
    } else if (provider === 'anthropic') {
      assert.equal(options.headers['x-api-key'], key);
      assert.equal(data.system, 'System');
    } else {
      assert.equal(options.headers.Authorization, 'Bearer ' + key);
      assert.equal(data.messages[0].content, 'System');
    }
  }
});

test('SSE parsing streams deltas and counts provider-reported usage', async () => {
  const streams = {
    gemini: [
      { candidates: [{ content: { parts: [{ text: 'Hidden', thought: true }, { text: 'Reply' }] } }] },
      { candidates: [{ finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 3 } }
    ],
    anthropic: [
      { type: 'message_start', message: { usage: { input_tokens: 5 } } },
      { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Reply' } },
      { type: 'message_delta', usage: { output_tokens: 3 } }, { type: 'message_stop' }
    ],
    openai: [
      { choices: [{ delta: { content: 'Reply' } }] },
      { choices: [{ finish_reason: 'stop' }], usage: { prompt_tokens: 5, completion_tokens: 3 } }
    ]
  };
  for (const [provider, messages] of Object.entries(streams)) {
    const encoded = new TextEncoder().encode(messages.map(item => 'data: ' + JSON.stringify(item) + '\r\n\r\n').join(''));
    const body = new ReadableStream({ start(channel) {
      channel.enqueue(encoded.slice(0, 18));
      channel.enqueue(encoded.slice(18));
      channel.close();
    } });
    const parts = [];
    const usage = await streamAnswer(async () => new Response(body, { headers: { 'Content-Type': 'text/event-stream' } }),
      { ...config, provider }, key, 'System', [{ role: 'user', text: 'Question' }], '', new Set(),
      new AbortController().signal, part => parts.push(part));
    assert.deepEqual(parts, ['Reply']);
    assert.deepEqual(usage, { input: 5, output: 3 });
  }
});

test('provider timeouts, malformed bodies and truncated streams report recoverable errors', async () => {
  const signal = AbortSignal.abort(new DOMException('Fixture deadline', 'TimeoutError'));
  const call = (fetcher, sig = new AbortController().signal) => streamAnswer(fetcher, config, key, 'System',
    [{ role: 'user', text: 'Question' }], '', new Set(), sig, () => {});
  await assert.rejects(call(async () => { throw signal.reason; }, signal), { code: 'timeout' });
  await assert.rejects(call(async () => new Response('unreadable', { status: 200 })), { code: 'provider_unavailable' });
  await assert.rejects(call(async () => new Response('data: {"choices":[{"delta":{"content":"partial"}}]}\n\n',
    { headers: { 'Content-Type': 'text/event-stream' } })), { code: 'provider_response' });
});

test('personal credentials work without a database and route only to the chosen provider', async () => {
  const publicOrigin = 'https://vetatlas.dpdns.org';
  const providerKey = 'fixture-personal-key';
  const hits = [];
  const handler = createHandler({ AI_PERSONAL_KEYS: 'true' }, async (url, options) => {
    hits.push({ url, options });
    const echo = [
      { candidates: [{ content: { parts: [{ text: 'Credential: ' + providerKey.slice(0, 10) }] } }] },
      { candidates: [{ content: { parts: [{ text: providerKey.slice(10) + '. Reply.' }] }, finishReason: 'STOP' }] }
    ];
    return new Response(echo.map(item => 'data: ' + JSON.stringify(item) + '\n\n').join(''),
      { headers: { 'Content-Type': 'text/event-stream' } });
  });
  const call = (body, origin = publicOrigin) => handler(new Request(supabase + '/functions/v1/vetatlas-ai', {
    method: body ? 'POST' : 'GET', headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  }));
  const body = { action: 'personal', key: providerKey, provider: 'gemini', model: 'fixture-gemini',
    animal: 'dog', turns: [{ role: 'user', text: 'How often should a dog get a checkup?' }] };
  assert.deepEqual(await (await call()).json(), {
    enabled: false, images: false, siteKey: '', personal: true, personalCustom: false
  });
  assert.equal((await call(body, 'https://other.example.net')).status, 403);
  assert.equal((await call({ ...body, action: 'chat' })).status, 503);
  assert.equal((await call({ ...body, provider: 'custom', endpoint: custom })).status, 400);
  assert.equal(hits.length, 0);
  const response = await call(body);
  assert.equal(response.status, 200);
  const frames = (await response.text()).trim().split('\n').map(line => JSON.parse(line));
  assert.equal(frames.map(frame => frame.delta || '').join(''), 'Credential: [redacted]. Reply.');
  assert.equal(frames.at(-1).done, true);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].url, 'https://generativelanguage.googleapis.com/v1beta/models/fixture-gemini:streamGenerateContent?alt=sse');
  assert.equal(hits[0].options.headers['x-goog-api-key'], providerKey);
  assert.doesNotMatch(hits[0].options.body, /fixture-personal-key/);
  for (let i = 0; i < 7; i++) await (await call(body)).text();
  assert.equal((await call(body)).status, 429);
});

test('reviewed disease links keep the selected topic for follow-up questions', async () => {
  const f = fixture();
  await f.save();
  const reply = await f.chat({ animal: 'cattle', disease: 'bloat', turns: [{ role: 'user', text: 'What should I watch for?' }] });
  const frames = (await reply.text()).trim().split('\n').map(line => JSON.parse(line));
  assert.equal(frames[0].sources[0].id, 'bloat');
  assert.equal(frames[0].sources[0].animal, 'cattle');
  assert.ok(f.upstream[0].data.messages[0].content.includes('Selected reviewed disease: ' + JSON.stringify(frames[0].sources[0].name)));
  const other = await f.chat({ animal: 'dog', disease: 'dog-hip-dysplasia', challenge: 'valid-hip',
    turns: [{ role: 'user', text: 'What questions should I ask my vet?' }] });
  assert.match(await other.text(), /"id":"dog-hip-dysplasia"/);
});

test('reportable disease links return local guidance without contacting an AI provider', async () => {
  const f = fixture();
  await f.save();
  for (const [animal, id] of [['cattle', 'anthrax'], ['sheep', 'anthrax-sheep']]) {
    const response = await f.chat({ animal, disease: id, turns: [{ role: 'user', text: 'What should I know?' }] });
    const body = await response.json();
    assert.equal(body.sources[0].id, id);
    assert.match(body.guidance, /animal-health authority/);
  }
  assert.equal(f.checked, 0);
  assert.equal(f.reserved, 0);
  assert.equal(f.upstream.length, 0);
});

test('newer or unsupported selected disease topics never silently fall back to generic AI or consume provider quota', async () => {
  const f = fixture();
  await f.save();
  for (const [animal, disease, language] of [
    ['poultry', 'newcastle-disease-in-chickens', 'en'],
    ['dog', 'dog-newer-profile', 'ar'],
    ['cattle', 'newer-cattle-condition', 'ku'],
    ['sheep', undefined, 'en']
  ]) {
    const result = await f.chat({ animal, disease, language,
      turns: [{ role: 'user', text: 'What should I know?' }] });
    assert.equal(result.status, 200);
    const body = await result.json();
    assert.equal(typeof body.guidance, 'string');
    assert.deepEqual(body.sources, []);
  }
  const emergency = await f.chat({ animal: 'poultry', disease: 'newer-topic',
    turns: [{ role: 'user', text: 'The animal has difficulty breathing' }] });
  assert.match((await emergency.json()).guidance, /emergency veterinarian/i);
  assert.equal(f.checked, 0);
  assert.equal(f.reserved, 0);
  assert.equal(f.upstream.length, 0);
});
