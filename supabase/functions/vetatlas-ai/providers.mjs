
export class AiError extends Error {
  constructor(code, status = 400) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

const presets = {
  openai: 'https://api.openai.com/v1/chat/completions',
  gemini: 'https://generativelanguage.googleapis.com',
  anthropic: 'https://api.anthropic.com/v1/messages',
  deepseek: 'https://api.deepseek.com/chat/completions',
  openrouter: 'https://openrouter.ai/api/v1/chat/completions',
};
export const providerNames = [...Object.keys(presets), 'custom'];

export function customEndpoint(value, allowed) {
  if (typeof value !== 'string' || value.length > 300 ||
    !/^https:\/\/[a-z0-9.-]+\/[a-zA-Z0-9/_-]+$/.test(value)) throw new AiError('endpoint');
  const url = new URL(value);
  if (!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/.test(url.hostname) ||
    /\.(?:localhost|local|internal|test|example|invalid|onion|lan|home|arpa)$/.test(url.hostname) ||
    url.href !== value || !allowed.has(value)) throw new AiError('endpoint');
  return url.href;
}

function count(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 1_000_000 ? value : 0;
}

export function upstreamRequest(config, key, system, turns, jpeg, allowed) {
  const { provider, model, maxOutput, streaming } = config;
  const headers = { 'Content-Type': 'application/json' };
  let url = presets[provider];
  let body;
  if (provider === 'gemini') {
    const method = streaming ? ':streamGenerateContent?alt=sse' : ':generateContent';
    url += '/v1beta/models/' + encodeURIComponent(model) + method;
    headers['x-goog-api-key'] = key;
    const contents = turns.map(({ role, text }) => ({
      role: role === 'assistant' ? 'model' : 'user',
      parts: [{ text }]
    }));
    if (jpeg) contents.at(-1).parts.push({ inlineData: { mimeType: 'image/jpeg', data: jpeg } });
    body = { contents, systemInstruction: { parts: [{ text: system }] }, generationConfig: { maxOutputTokens: maxOutput } };
  } else if (provider === 'anthropic') {
    headers['x-api-key'] = key;
    headers['anthropic-version'] = '2023-06-01';
    const messages = turns.map(({ role, text }) => ({ role, content: [{ type: 'text', text }] }));
    if (jpeg) messages.at(-1).content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: jpeg } });
    body = { model, system, messages, max_tokens: maxOutput, stream: streaming };
  } else {
    if (provider === 'custom') url = customEndpoint(config.endpoint, allowed);
    if (!url) throw new AiError('settings');
    headers.Authorization = 'Bearer ' + key;
    const messages = [{ role: 'system', content: system }, ...turns.map(({ role, text }) => ({ role, content: text }))];
    if (jpeg) messages.at(-1).content = [
      { type: 'text', text: turns.at(-1).text },
      { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + jpeg } }
    ];
    body = { model, messages, stream: streaming, [provider === 'openai' ? 'max_completion_tokens' : 'max_tokens']: maxOutput };
    if (streaming && ['openai', 'deepseek', 'openrouter'].includes(provider)) body.stream_options = { include_usage: true };
  }
  return { url, options: { method: 'POST', headers, body: JSON.stringify(body), redirect: 'error' } };
}

export async function readBytes(body, maxBytes) {
  if (!body) throw new AiError('bad_request');
  const reader = body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) throw new AiError('too_large', 413);
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

async function* eventData(body) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      pending += done ? decoder.decode() : decoder.decode(value, { stream: true });
      let newline;
      while ((newline = pending.indexOf('\n')) >= 0) {
        const line = pending.slice(0, newline).trimEnd();
        pending = pending.slice(newline + 1);
        if (line.startsWith('data:')) yield line.slice(5).trimStart();
      }
      if (pending.length > 131072) throw new AiError('provider_response', 502);
      if (done) {
        if (pending.startsWith('data:')) yield pending.slice(5).trim();
        break;
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

function content(provider, data, stream) {
  if (data.error || data.type === 'error') throw new AiError('provider_response', 502);
  if (provider === 'gemini') {
    if (data.promptFeedback?.blockReason || ['SAFETY', 'PROHIBITED_CONTENT', 'RECITATION'].includes(data.candidates?.[0]?.finishReason)) {
      throw new AiError('provider_filtered', 422);
    }
    return {
      text: data.candidates?.[0]?.content?.parts?.filter(part => !part.thought).map(part => part.text || '').join('') || '',
      input: count(data.usageMetadata?.promptTokenCount),
      output: count(data.usageMetadata?.candidatesTokenCount) + count(data.usageMetadata?.thoughtsTokenCount),
      final: Boolean(data.candidates?.[0]?.finishReason)
    };
  }
  if (provider === 'anthropic') {
    return {
      text: stream ? (data.delta?.type === 'text_delta' ? data.delta.text : '')
        : data.content?.filter(part => part.type === 'text').map(part => part.text).join('') || '',
      input: count(data.message?.usage?.input_tokens ?? data.usage?.input_tokens),
      output: count(data.usage?.output_tokens),
      final: data.type === 'message_stop'
    };
  }
  const choice = data.choices?.[0];
  if (choice?.finish_reason === 'content_filter') throw new AiError('provider_filtered', 422);
  return {
    text: (stream ? choice?.delta?.content : choice?.message?.content) || '',
    input: count(data.usage?.prompt_tokens),
    output: count(data.usage?.completion_tokens),
    final: Boolean(choice?.finish_reason)
  };
}

function rejection(status, code) {
  if (status === 401 || status === 403 || ['invalid_api_key', 'API_KEY_INVALID', 'authentication_error'].includes(code)) {
    return new AiError('provider_key', 502);
  }
  if (status === 402 || ['insufficient_quota', 'billing_hard_limit_reached', 'billing_error'].includes(code)) {
    return new AiError('provider_credits', 502);
  }
  if (status === 429) return new AiError('provider_rate', 503);
  if (status === 404 || ['model_not_found', 'not_found_error'].includes(code)) return new AiError('provider_model', 502);
  if (status === 400 || status === 422) return new AiError('provider_request', 502);
  return new AiError('provider_unavailable', 502);
}

export async function streamAnswer(fetcher, config, key, system, turns, jpeg, allowed, signal, onText) {
  try {
    const { url, options } = upstreamRequest(config, key, system, turns, jpeg, allowed);
    const response = await fetcher(url, { ...options, signal });
    if (!response.ok) {
      let code;
      try {
        const parsed = JSON.parse(new TextDecoder().decode(await readBytes(response.body, 16384)));
        code = parsed.error?.code ?? parsed.error?.type;
        if (parsed.error?.details?.some(detail => detail.reason === 'API_KEY_INVALID')) code = 'API_KEY_INVALID';
      } catch { /* only accept known provider error codes */ }
      throw rejection(response.status, code);
    }
    let input = 0;
    let output = 0;
    let characters = 0;
    let complete = false;
    const emit = event => {
      input = Math.max(input, event.input);
      output = Math.max(output, event.output);
      complete ||= event.final;
      if (typeof event.text !== 'string' || !event.text) return;
      characters += event.text.length;
      if (characters > 24000) throw new AiError('provider_response', 502);
      onText(event.text);
    };
    if (response.headers.get('Content-Type')?.includes('text/event-stream') && response.body) {
      for await (const event of eventData(response.body)) {
        if (event === '[DONE]') { complete = true; break; }
        emit(content(config.provider, JSON.parse(event), true));
      }
    } else {
      const bytes = await readBytes(response.body, 262144);
      emit(content(config.provider, JSON.parse(new TextDecoder().decode(bytes)), false));
      complete = true;
    }
    if (!characters || !complete) throw new AiError('provider_response', 502);
    return { input, output };
  } catch (error) {
    if (signal.aborted) throw new AiError(signal.reason?.name === 'TimeoutError' ? 'timeout' : 'cancelled', 504);
    if (error instanceof AiError && error.code !== 'too_large') throw error;
    throw new AiError('provider_unavailable', 502);
  }
}
