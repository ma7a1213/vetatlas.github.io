
import { translate } from './ai-locales.js?v=20261224-modern-ai';

/**
 * @typedef {{
 *   render: (container: Element, options: Record<string, unknown>) => string,
 *   execute: (widget: string) => void,
 *   reset: (widget: string) => void,
 *   remove: (widget: string) => void,
 *   ready?: (callback: () => void) => void
 * }} Turnstile
 */
/** @typedef {{data?: {session?: {access_token?: string}}}} BrowserSession */
/** @typedef {{auth: {getSession: () => Promise<BrowserSession>}}} BrowserAuth */
const services = /** @type {Window & {
  SUPABASE_CONFIG?: {url: string, anonKey: string}, vetSupabase?: BrowserAuth, turnstile?: Turnstile
}} */ (window);
const errorText = (t, code) => t(({ settings: 'settingsInvalid', endpoint: 'endpointInvalid', cancelled: 'interrupted' })[code] || code) || t('generalError');
const historyKey = 'vetatlas.ai.tab-history.v1';
const preferenceKey = 'vetatlas.ai.keep-tab-history.v1';
const historyOwnerKey = 'vetatlas.ai.tab-history-owner.v1';
const session = {
  get(key) { try { return sessionStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { sessionStorage.setItem(key, value); return true; } catch { return false; } },
  remove(key) { try { sessionStorage.removeItem(key); } catch { /* unavailable */ } }
};
let keepHistory = session.get(preferenceKey) === 'yes';
let history = [];
let historyOwner;
let refreshVisibleHistory;
function clearRememberedHistory() {
  session.remove(historyKey);
  session.remove(historyOwnerKey);
}
// Wait for the initial authentication state before revealing stored history.
// Legacy unpartitioned tab history is discarded once rather than shown to another user.
function establishHistoryOwner(account, restore) {
  historyOwner = account ? 'account:' + account : 'visitor';
  if (!keepHistory || !restore || session.get(historyOwnerKey) !== historyOwner) {
    if (restore && keepHistory && session.get(historyOwnerKey) !== historyOwner) {
      keepHistory = false;
      session.remove(preferenceKey);
    }
    clearRememberedHistory();
    return;
  }
  try {
    const saved = JSON.parse(session.get(historyKey) || '[]');
    if (Array.isArray(saved)) history = saved.slice(-20).filter(item =>
      ['user', 'assistant'].includes(item?.role) && typeof item.text === 'string' && item.text.length <= 24000).map(item => ({
      role: item.role, text: item.text, sources: normalizedSources(item.sources)
    }));
  } catch { clearRememberedHistory(); }
}
if (!keepHistory) clearRememberedHistory();
function normalizedSources(sources) {
  if (!Array.isArray(sources)) return [];
  return sources.filter(source => ['dog', 'cat', 'cattle', 'sheep', 'poultry'].includes(source?.animal) &&
    typeof source.id === 'string' && /^[a-z0-9-]{1,100}$/.test(source.id) &&
    typeof source.name === 'string' && source.name.trim() && source.name.length <= 240)
    .slice(0, 3).map(({ animal, id, name }) => ({ animal, id, name }));
}
function persistHistory() {
  if (!keepHistory || historyOwner === undefined) return;
  if (session.set(historyKey, JSON.stringify(history.map(({ role, text, sources }) => ({
    role, text, sources: normalizedSources(sources)
  }))))) session.set(historyOwnerKey, historyOwner);
}
function errorCode(cause, signal) {
  if (signal?.aborted) return 'cancelled';
  if (cause?.name === 'TimeoutError' || cause?.name === 'AbortError') return 'timeout';
  if (cause instanceof TypeError) return 'networkError';
  return cause?.message;
}
// Older Safari/embedded browsers may not expose AbortSignal.any or timeout.
function deadlineSignal(signal, milliseconds) {
  if (typeof AbortSignal.any === 'function' && typeof AbortSignal.timeout === 'function') {
    return AbortSignal.any([signal, AbortSignal.timeout(milliseconds)]);
  }
  const controller = new AbortController();
  let timer;
  const cleanup = () => { clearTimeout(timer); signal.removeEventListener('abort', abort); };
  const abort = () => { cleanup(); controller.abort(signal.reason); };
  if (signal.aborted) abort();
  else {
    signal.addEventListener('abort', abort, { once: true });
    timer = setTimeout(() => {
      cleanup();
      controller.abort(new DOMException('Request deadline exceeded', 'TimeoutError'));
    }, milliseconds);
  }
  return controller.signal;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}
function button(text, variant = 'secondary') {
  const node = element('button', 'btn btn--' + variant + ' btn--small', text);
  node.type = 'button';
  return node;
}
let fieldSequence = 0;
function labelled(label, input) {
  const field = element('div', 'ai-field field');
  const caption = element('label', 'ai-field__label', label);
  input.id = 'ai-field-' + ++fieldSequence;
  caption.htmlFor = input.id;
  field.append(caption, input);
  return field;
}
function makeSelect(options) {
  const select = element('select', 'select');
  for (const [value, title] of options) {
    const option = element('option', '', title);
    option.value = value;
    select.append(option);
  }
  return select;
}
function fieldInput(type) {
  const input = element('input', 'input');
  input.type = type;
  return input;
}
function checkbox(label) {
  const input = element('input');
  input.type = 'checkbox';
  const field = element('label', 'ai-toggle');
  field.append(input, element('span', '', label));
  return [field, input];
}
function preparePage(container, t, type) {
  container.querySelector('.page-head')?.append(element('p', '', t(type === 'chat' ? 'intro' : 'settingsIntro')));
  container.querySelector('[data-ai-loading]')?.remove();
}

async function api(body, signal, admin = false, vaultAccount = null) {
  const config = services.SUPABASE_CONFIG;
  if (!config?.url || !config.anonKey) throw new Error('setup');
  const url = new URL(config.url);
  if (url.protocol !== 'https:' || url.href !== url.origin + '/') throw new Error('setup');
  const headers = { apikey: config.anonKey };
  if (admin || vaultAccount) {
    const result = await services.vetSupabase?.auth.getSession();
    const session = result?.data?.session;
    if (vaultAccount && session?.user?.id !== vaultAccount) throw new Error('sign_in');
    const access = session?.access_token;
    if (!access) throw new Error('sign_in');
    headers.Authorization = 'Bearer ' + access;
  }
  if (body) headers['Content-Type'] = 'application/json';
  const response = await fetch(url.origin + (vaultAccount ? '/functions/v1/vetatlas-personal-key' : '/functions/v1/vetatlas-ai'), {
    method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store', credentials: 'omit', redirect: 'error',
    signal: deadlineSignal(signal, 35000)
  });
  if (!response.ok) {
    let data;
    try { data = await response.json(); } catch { /* gateway response unavailable */ }
    throw new Error(data?.error || 'setup');
  }
  return response;
}

/** @type {Promise<Turnstile> | undefined} */
let widgetScript;
function loadWidget() {
  if (services.turnstile?.render) return Promise.resolve(services.turnstile);
  if (widgetScript) return widgetScript;
  widgetScript = new Promise((resolve, reject) => {
    const script = element('script');
    const timer = setTimeout(failed, 12000);
    function failed() {
      clearTimeout(timer);
      script.remove();
      widgetScript = undefined;
      reject(new Error('verification'));
    }
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.onload = () => {
      clearTimeout(timer);
      if (services.turnstile?.render) {
        if (typeof services.turnstile.ready === 'function') services.turnstile.ready(() => resolve(services.turnstile));
        else resolve(services.turnstile);
      } else failed();
    };
    script.onerror = failed;
    document.head.append(script);
  });
  return widgetScript;
}

function verifier(container, sitekey, lang) {
  let widget;
  let pending;
  let ui;
  async function get(signal) {
    try { ui = await loadWidget(); } catch { throw new Error('verification'); }
    if (signal.aborted) throw new Error('cancelled');
    if (widget === undefined) widget = ui.render(container, {
      sitekey, action: 'vetatlas_chat', execution: 'execute', appearance: 'interaction-only',
      size: window.innerWidth <= 380 ? 'compact' : 'normal', language: lang === 'ku' ? 'auto' : lang,
      callback: token => pending?.resolve(token),
      'error-callback': () => { pending?.reject(new Error('verification')); return true; },
      'timeout-callback': () => pending?.reject(new Error('verification')),
      'expired-callback': () => pending?.reject(new Error('verification'))
    });
    else ui.reset(widget);
    const abort = () => pending?.reject(new Error('cancelled'));
    const timer = setTimeout(() => pending?.reject(new Error('verification')), 90000);
    signal.addEventListener('abort', abort, { once: true });
    try {
      return await new Promise((resolve, reject) => {
        pending = { resolve, reject };
        ui.execute(widget);
      });
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
      pending = undefined;
      if (signal.aborted && widget !== undefined) ui.reset(widget);
    }
  }
  return { get, remove() { if (widget !== undefined) ui.remove(widget); widget = undefined; } };
}

function stripJpegMetadata(encoded) {
  const bytes = atob(encoded);
  const segments = [bytes.slice(0, 2)];
  for (let offset = 2; offset + 4 <= bytes.length;) {
    if (bytes.charCodeAt(offset) !== 255) break;
    const marker = bytes.charCodeAt(offset + 1);
    if (marker === 218) {
      segments.push(bytes.slice(offset));
      return btoa(segments.join(''));
    }
    const length = (bytes.charCodeAt(offset + 2) << 8) | bytes.charCodeAt(offset + 3);
    const end = offset + 2 + length;
    if (length < 2 || end > bytes.length) break;
    // Canvas output can include an ICC profile. Decoding and re-encoding only needs the JPEG frame.
    if ((marker < 225 || marker > 239) && marker !== 254) segments.push(bytes.slice(offset, end));
    offset = end;
  }
  throw new Error('image');
}

async function photoJpeg(file) {
  if (!file?.size || file.size > 8 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('image');
  }
  const bitmap = await createImageBitmap(file);
  try {
    const ratio = Math.min(1, 1120 / Math.max(bitmap.width, bitmap.height));
    const canvas = element('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('image');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.68, 0.48]) {
      const jpeg = canvas.toDataURL('image/jpeg', quality).split(',')[1];
      if (jpeg && jpeg.length < 480000) return stripJpegMetadata(jpeg);
    }
    throw new Error('image');
  } finally { bitmap.close(); }
}

function contextTurns(question, conversation) {
  const turns = [{ role: 'user', text: question }];
  let characters = question.length;
  for (let i = conversation.length - 2; i >= 0 && turns.length < 7; i -= 2) {
    const [user, answer] = conversation.slice(i, i + 2);
    if (user.role !== 'user' || answer.role !== 'assistant') break;
    const excerpt = answer.text.slice(0, 2400);
    characters += user.text.length + excerpt.length;
    if (characters > 7200) break;
    turns.unshift({ role: 'user', text: user.text }, { role: 'assistant', text: excerpt });
  }
  return turns;
}

function addMessage(log, t, item) {
  const article = element('article', 'ai-message ai-message--' + item.role);
  article.setAttribute('aria-label', t(item.role === 'user' ? 'you' : 'chat'));
  const text = element('div', 'ai-message__text', item.text);
  text.dir = 'auto';
  article.append(text);
  appendReferences(article, t, item.sources);
  log.append(article);
  return text;
}
function appendReferences(article, t, sources) {
  const approved = normalizedSources(sources);
  if (!approved.length) return;
  const refs = element('ul', 'ai-references');
  refs.setAttribute('aria-label', t('references'));
  for (const source of approved) {
    const link = element('a', '', source.name);
    link.dir = 'auto';
    link.href = '#/disease/' + source.animal + '/' + source.id;
    const li = element('li');
    li.append(link);
    refs.append(li);
  }
  article.append(refs);
}

async function readChat(response, onFrame) {
  if (!response.headers.get('Content-Type')?.includes('x-ndjson')) {
    let data;
    try { data = await response.json(); } catch (cause) {
      if (cause?.name === 'AbortError' || cause?.name === 'TimeoutError' || cause instanceof TypeError) throw cause;
      throw new Error('provider_response');
    }
    const message = data?.emergency || data?.guidance;
    if (typeof message !== 'string') throw new Error('provider_response');
    onFrame({ delta: message, sources: data.sources });
    return;
  }
  if (!response.body) throw new Error('provider_response');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  let done = false;
  try {
    while (!done) {
      const chunk = await reader.read();
      if (chunk.done) break;
      pending += decoder.decode(chunk.value, { stream: true });
      let newline;
      while ((newline = pending.indexOf('\n')) >= 0) {
        let frame;
        try { frame = JSON.parse(pending.slice(0, newline)); } catch { throw new Error('provider_response'); }
        if (!frame || typeof frame !== 'object' || Array.isArray(frame)) throw new Error('provider_response');
        pending = pending.slice(newline + 1);
        if (frame.error) throw new Error(frame.error);
        if (frame.done) { done = true; break; }
        onFrame(frame);
      }
      if (pending.length > 50000) throw new Error('provider_response');
    }
    if (!done) throw new Error('provider_response');
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

const providerModels = {
  gemini: [['gemini-3.5-flash-lite', 'Gemini 3.5 Flash-Lite'], ['gemini-3.8-flash', 'Gemini 3.8 Flash'], ['gemini-helium', 'Gemini Helium']],
  openai: [['gpt-5.4-mini', 'GPT-5.4 mini'], ['gpt-5.4', 'GPT-5.4']],
  anthropic: [['claude-haiku-4-5', 'Claude Haiku 4.5'], ['claude-sonnet-4-6', 'Claude Sonnet 4.6']],
  deepseek: [['deepseek-v4-flash', 'DeepSeek Flash'], ['deepseek-v4-pro', 'DeepSeek Pro']],
  openrouter: [['openrouter/auto', 'Auto Router']]
};
const customModel = '__custom_model__';
// Keep credentials only in this document's memory across VetAtlas routes.
// Do not use sessionStorage, localStorage, history, URLs, or the shared key.
let personalConnection = null;
let discardVisibleKey;
function discardPersonalConnection(clearDraft = false) {
  personalConnection = null;
  discardVisibleKey?.(clearDraft === true);
}
window.addEventListener('pagehide', () => discardPersonalConnection());
let currentAccount;
let refreshVisibleAccount;
services.vetSupabase?.auth.onAuthStateChange?.((event, authSession) => {
  const account = authSession?.user?.id ?? null;
  const changed = currentAccount !== account || event === 'SIGNED_OUT';
  if (event === 'SIGNED_OUT' || (currentAccount !== undefined && changed)) {
    history = [];
    keepHistory = false;
    session.remove(preferenceKey);
    clearRememberedHistory();
    discardPersonalConnection(true);
  }
  if (currentAccount === undefined || changed) {
    establishHistoryOwner(account, currentAccount === undefined && event !== 'SIGNED_OUT');
    refreshVisibleHistory?.();
  }
  currentAccount = account;
  // Do not call Supabase Auth methods synchronously from its event callback.
  if (changed) setTimeout(() => refreshVisibleAccount?.(), 0);
});
if (!services.vetSupabase?.auth.onAuthStateChange) establishHistoryOwner(null, true);
const personalConnectionCopy = {
  en: ['Forget API key', 'Your API key stays in this tab while you browse VetAtlas. It clears when you reload, leave the site, or sign out. The selected provider bills your account.'],
  ku: ['کلیلی API بسڕەوە', 'کلیلەکەت لە هەمان تاب دەمێنێتەوە کاتێک لە VetAtlas دەگەڕێیت. بە نوێکردنەوە، دەرچوون لە سایت یان دەرچوون لە ئەکاونت دەسڕێتەوە. تێچوو لەسەر ئەکاونتی خۆتە.'],
  ar: ['مسح مفتاح API', 'يبقى مفتاحك في علامة التبويب هذه أثناء تصفّح VetAtlas. يُمسح عند إعادة التحميل أو مغادرة الموقع أو تسجيل الخروج. يحاسبك المزوّد المحدد على حسابك.']
};

const vaultCopy = {
  en: {
    account: 'AI account (existing users)', email: 'Account email', password: 'Account password',
    signIn: 'Sign in to save your key', signOut: 'Sign out of AI account',
    signError: 'Sign-in failed. Check the email and password for your existing account.',
    choice: 'My saved Gemini key', save: 'Save Gemini key to my account', forget: 'Remove saved key',
    saved: 'Your saved key is private to this account.', missing: 'No Gemini key is saved to this account yet.',
    hint: 'Paste your own Gemini API key here, not in the chat. It is saved encrypted and never shown back to the browser.',
    unavailable: 'Account key storage is unavailable. You can still use your key in this tab.'
  },
  ku: {
    account: 'هەژماری AI (بەکارهێنەرانی ئێستا)', email: 'ئیمەیڵی هەژمار', password: 'تێپەڕەوشەی هەژمار',
    signIn: 'بچۆ ژوورەوە بۆ خەزنکردنی کلیلەکەت', signOut: 'لە هەژماری AI بچۆ دەرەوە',
    signError: 'چوونەژوورەوە سەرکەوتوو نەبوو. ئیمەیڵ و تێپەڕەوشەی هەژمارەکەت بپشکنە.',
    choice: 'کلیلی Gemini خەزنکراوی من', save: 'کلیلی Gemini لە هەژمارەکەم خەزن بکە', forget: 'کلیلی خەزنکراو بسڕەوە',
    saved: 'کلیلە خەزنکراوەکەت تەنها بۆ ئەم هەژمارەیە.', missing: 'هێشتا کلیلی Gemini لە ئەم هەژمارەیە خەزن نەکراوە.',
    hint: 'کلیلی Gemini ـی خۆت لێرە دابنێ، نە لە چات. بە شێوەی کۆدکراو خەزن دەکرێت و ناگەڕێتەوە بۆ وێبگەڕ.',
    unavailable: 'خەزنی کلیلی هەژمار بەردەست نییە. هێشتا دەتوانیت لەم تابە کلیلی خۆت بەکاربهێنیت.'
  },
  ar: {
    account: 'حساب المساعد (للمستخدمين الحاليين)', email: 'البريد الإلكتروني للحساب', password: 'كلمة مرور الحساب',
    signIn: 'سجّل الدخول لحفظ مفتاحك', signOut: 'تسجيل الخروج من حساب المساعد',
    signError: 'تعذّر تسجيل الدخول. تحقّق من بريد حسابك الحالي وكلمة مروره.',
    choice: 'مفتاح Gemini المحفوظ لحسابي', save: 'احفظ مفتاح Gemini في حسابي', forget: 'احذف المفتاح المحفوظ',
    saved: 'مفتاحك المحفوظ خاص بهذا الحساب.', missing: 'لا يوجد مفتاح Gemini محفوظ لهذا الحساب بعد.',
    hint: 'الصق مفتاح Gemini الخاص بك هنا، لا في المحادثة. يُحفظ مشفّراً ولا يعاد إلى المتصفح.',
    unavailable: 'تخزين مفاتيح الحساب غير متاح. لا يزال بإمكانك استخدام مفتاحك في علامة التبويب هذه.'
  }
};

export function assistant(container, lang, topic = null) {
  const t = key => translate(lang, key);
  const view = new AbortController();
  let request;
  let verify;
  let configLoading = false;
  let configFailed = false;
  let retryPending = false;
  let currentPhoto = '';
  let photoSequence = 0;
  let busyPhoto = false;
  let shared = false;
  let sharedImages = false;
  let personal = false;
  let conversation = [];
  const copy = vaultCopy[lang] || vaultCopy.en;
  let vaultAccount = null;
  let vaultReady = false;
  let vaultSaved = false;
  let vaultBusy = false;
  let vaultSequence = 0;
  const usePersonal = () => personal && mode.value === 'personal';
  const useVault = () => vaultReady && mode.value === 'vault';
  const available = () => shared || personal || vaultReady;
  preparePage(container, t, 'chat');

  const general = element('aside', 'info-callout ai-disclaimer');
  general.append(element('strong', '', t('disclaimer')), element('p', '', t('urgent')));
  container.append(general);
  const panel = element('div', 'detail-card ai-panel');
  if (topic) {
    const context = element('p', 'ai-topic');
    const entry = element('a', '', topic.name + ' · ' + topic.species);
    entry.href = topic.href;
    context.append(element('span', '', t('diseaseTopic')), entry);
    panel.append(context);
  }
  const log = element('div', 'ai-log');
  log.setAttribute('role', 'region');
  log.setAttribute('aria-label', t('chat'));
  log.tabIndex = 0;
  const status = element('p', 'ai-status', t('loading'));
  status.setAttribute('role', 'status');
  const error = element('p', 'form-errors');
  error.setAttribute('role', 'alert');
  error.hidden = true;
  const form = element('form', 'ai-compose');
  form.autocomplete = 'off';
  const mode = makeSelect([['shared', t('siteKeyMode')], ['personal', t('personalKeyMode')], ['vault', copy.choice]]);
  mode.options[2].disabled = true;
  const modeField = labelled(t('keyMode'), mode);
  modeField.hidden = true;
  const provider = makeSelect(providerList);
  provider.value = 'gemini';
  const model = makeSelect([]);
  const modelId = fieldInput('text');
  modelId.maxLength = 140;
  modelId.dir = 'ltr';
  const modelIdField = labelled(t('model'), modelId);
  const selectedModel = () => (model.value === customModel ? modelId.value.trim() : model.value);
  function updateModels() {
    const presets = Object.hasOwn(providerModels, provider.value) ? providerModels[provider.value] : [];
    model.replaceChildren(...presets.map(([id, name]) => new Option(name, id)), new Option(t('otherModel'), customModel));
    modelId.value = '';
  }
  updateModels();
  const endpoint = fieldInput('url');
  endpoint.maxLength = 300;
  endpoint.dir = 'ltr';
  const endpointField = labelled(t('endpoint'), endpoint);
  const key = fieldInput('password');
  key.autocomplete = 'new-password';
  key.spellcheck = false;
  key.maxLength = 4096;
  key.dir = 'ltr';
  const [forgetLabel, personalPrivacy] = personalConnectionCopy[lang] || personalConnectionCopy.en;
  const forget = button(forgetLabel, 'ghost');
  const personalFields = element('fieldset', 'ai-settings__fields');
  const personalGrid = element('div', 'ai-settings__grid');
  personalGrid.append(labelled(t('provider'), provider), labelled(t('chooseModel'), model), modelIdField, endpointField,
    labelled(t('personalKey'), key));
  personalFields.append(personalGrid, element('p', 'field-hint', personalPrivacy), forget);
  personalFields.hidden = true;
  const vaultFields = element('fieldset', 'ai-settings__fields');
  const vaultGrid = element('div', 'ai-settings__grid');
  const vaultModel = makeSelect(providerModels.gemini);
  vaultModel.value = 'gemini-helium';
  const vaultKey = fieldInput('password');
  vaultKey.autocomplete = 'off';
  vaultKey.spellcheck = false;
  vaultKey.maxLength = 4096;
  vaultKey.dir = 'ltr';
  const vaultSave = button(copy.save, 'primary');
  const vaultForget = button(copy.forget, 'ghost');
  const vaultNote = element('p', 'field-hint');
  vaultNote.setAttribute('role', 'status');
  const vaultActions = element('div', 'ai-actions');
  vaultActions.append(vaultSave, vaultForget);
  vaultGrid.append(labelled(t('model'), vaultModel), labelled(t('personalKey'), vaultKey));
  vaultFields.append(vaultGrid, element('p', 'field-hint', copy.hint), vaultNote, vaultActions);
  vaultFields.hidden = true;

  const account = element('details', 'ai-connection');
  const accountForm = element('form', 'ai-settings__fields');
  const accountGrid = element('div', 'ai-settings__grid');
  const accountEmail = fieldInput('email');
  accountEmail.autocomplete = 'username';
  accountEmail.required = true;
  const accountPassword = fieldInput('password');
  accountPassword.autocomplete = 'current-password';
  accountPassword.required = true;
  const accountSubmit = button(copy.signIn, 'primary');
  accountSubmit.type = 'submit';
  const accountSignout = button(copy.signOut, 'ghost');
  accountSignout.hidden = true;
  const accountResult = element('p', 'field-hint');
  accountResult.setAttribute('role', 'status');
  accountGrid.append(labelled(copy.email, accountEmail), labelled(copy.password, accountPassword));
  accountForm.append(accountGrid, accountSubmit);
  account.append(element('summary', '', copy.account), accountForm, accountSignout, accountResult);
  account.hidden = !services.vetSupabase?.auth.signInWithPassword;

  const connection = element('details', 'ai-connection');
  connection.append(element('summary', '', t('connection')), modeField, personalFields, vaultFields);
  connection.hidden = true;
  const message = element('textarea', 'input ai-chat-input');
  message.setAttribute('aria-label', t('messageInput'));
  message.placeholder = t('messagePlaceholder');
  message.dir = 'auto';
  message.rows = 1;
  message.maxLength = 1800;
  message.required = true;
  if (topic) {
    const parts = { disease: topic.name, animal: topic.species };
    message.value = t('diseasePrompt').replace(/\{(disease|animal)\}/g, (_, name) => parts[name]).slice(0, message.maxLength);
  }
  const file = fieldInput('file');
  file.accept = 'image/jpeg,image/png,image/webp';
  file.hidden = true;
  const attach = button('+', 'ghost');
  attach.classList.add('ai-attach');
  attach.setAttribute('aria-label', t('photo'));
  attach.title = t('photoHint');
  attach.hidden = true;
  const hint = element('small', 'field-hint ai-photo-status');
  hint.setAttribute('role', 'status');
  attach.addEventListener('click', () => file.click());
  const remove = button(t('removePhoto'), 'ghost');
  remove.hidden = true;
  const send = button(t('send'), 'primary');
  send.type = 'submit';
  const stop = button(t('stop'));
  stop.hidden = true;
  const clear = button(t('clear'), 'ghost');
  const retry = button(t('retry'), 'secondary');
  retry.hidden = true;
  const retryHint = element('p', 'field-hint', t('retryHint'));
  retryHint.hidden = true;
  const retryConfig = button(t('retryConnection'), 'secondary');
  retryConfig.hidden = true;
  const [rememberLabel, remember] = checkbox(t('remember'));
  remember.checked = keepHistory;
  const composer = element('div', 'ai-composer-row');
  composer.append(attach, message, send, stop);
  const photoActions = element('div', 'ai-actions ai-photo-actions');
  photoActions.append(hint, remove);
  photoActions.hidden = true;
  const toolbar = element('div', 'ai-chat-tools');
  toolbar.append(rememberLabel, clear, retry);
  const gate = element('div', 'ai-verification');
  gate.setAttribute('aria-label', t('human'));
  form.append(connection, log, status, error, retryConfig, gate, file, photoActions, composer, toolbar, retryHint);
  panel.append(account, form, element('p', 'field-hint ai-privacy', t('privacy')));
  container.append(panel);

  function setControls() {
    const own = usePersonal();
    const accountKey = useVault();
    const canSend = Boolean(accountKey ? vaultSaved : own ? key.value.trim() && selectedModel() : shared);
    mode.options[0].disabled = !shared;
    mode.options[1].disabled = !personal;
    mode.options[2].disabled = !vaultReady;
    modeField.hidden = [shared, personal, vaultReady].filter(Boolean).length < 2;
    connection.hidden = !(personal || vaultReady);
    vaultFields.hidden = !accountKey;
    vaultFields.disabled = !accountKey || Boolean(request) || vaultBusy;
    vaultSave.disabled = !vaultKey.value.trim();
    vaultForget.disabled = !vaultSaved;
    personalFields.hidden = !own;
    personalFields.disabled = !own || Boolean(request);
    mode.disabled = Boolean(request);
    model.required = own;
    modelIdField.hidden = model.value !== customModel;
    modelId.disabled = !own || modelIdField.hidden;
    modelId.required = !modelId.disabled;
    key.required = own;
    forget.disabled = !key.value && !personalConnection;
    endpointField.hidden = provider.value !== 'custom';
    endpoint.required = own && !endpointField.hidden;
    attach.hidden = !(accountKey || (own ? provider.value !== 'deepseek' : sharedImages));
    attach.disabled = Boolean(request);
    send.hidden = Boolean(request);
    send.disabled = !canSend || Boolean(request) || busyPhoto || !message.value.trim() || navigator.onLine === false;
    file.disabled = attach.disabled || attach.hidden;
    message.disabled = !available();
    stop.hidden = !request;
    retry.hidden = !retryPending || Boolean(request);
    retry.disabled = send.disabled;
    retryHint.hidden = retry.hidden;
    retryConfig.hidden = !configFailed;
    retryConfig.disabled = configLoading || navigator.onLine === false;
    // Keep working, offline and interrupted feedback visible as well as announced.
    status.classList.toggle('sr-only', status.textContent === t('responseReady'));
  }
  function setError(code) { error.textContent = code ? errorText(t, code) : ''; error.hidden = !code; }
  function redraw() {
    log.replaceChildren();
    if (!history.length) log.append(element('p', 'ai-empty', t('empty')));
    history.forEach(item => addMessage(log, t, item));
    log.scrollTop = log.scrollHeight;
  }
  function resetPhoto() {
    photoSequence++;
    currentPhoto = '';
    file.value = '';
    busyPhoto = false;
    remove.hidden = true;
    hint.textContent = '';
    photoActions.hidden = true;
    setControls();
  }
  function savePersonalConnection() {
    if (!usePersonal()) return;
    const value = key.value.trim();
    personalConnection = value ? {
      provider: provider.value, model: model.value, modelId: modelId.value.trim(),
      endpoint: endpoint.value.trim(), key: value
    } : null;
  }
  const clearVisibleKey = (clearDraft = false) => {
    key.value = '';
    vaultKey.value = '';
    accountPassword.value = '';
    conversation = [];
    const active = request;
    request = undefined;
    active?.abort();
    retryPending = false;
    if (clearDraft) {
      message.value = '';
      remember.checked = keepHistory;
      vaultAccount = null;
      vaultReady = false;
      vaultSaved = false;
      vaultSequence++;
      vaultBusy = false;
      fallbackMode();
      resetPhoto();
      setError('');
      status.textContent = '';
    }
    redraw();
    setControls();
  };
  discardVisibleKey = clearVisibleKey;
  forget.addEventListener('click', () => discardPersonalConnection());
  function fallbackMode() {
    if (!available()) return;
    if (mode.value === 'vault' && vaultReady || mode.value === 'personal' && personal || mode.value === 'shared' && shared) return;
    mode.value = personal ? 'personal' : shared ? 'shared' : 'vault';
  }
  function showVault(data) {
    vaultSaved = data?.saved === true;
    if (Array.from(vaultModel.options).some(option => option.value === data?.model)) vaultModel.value = data.model;
    vaultNote.textContent = vaultSaved ? copy.saved : copy.missing;
  }
  async function refreshAccount() {
    const sequence = ++vaultSequence;
    const id = currentAccount;
    vaultAccount = id || null;
    vaultReady = false;
    vaultSaved = false;
    vaultBusy = false;
    vaultKey.value = '';
    accountForm.hidden = Boolean(id);
    accountSignout.hidden = !id;
    accountResult.textContent = '';
    fallbackMode();
    setControls();
    if (!id) return;
    try {
      const response = await api({ action: 'status' }, view.signal, false, id);
      const data = await response.json();
      if (view.signal.aborted || sequence !== vaultSequence || currentAccount !== id) return;
      vaultReady = true;
      showVault(data);
      if (vaultSaved || !personal) mode.value = 'vault';
      if (mode.value === 'vault' && !vaultSaved) connection.open = true;
      if (useVault() || status.textContent === t('disabled')) status.textContent = '';
    } catch {
      if (!view.signal.aborted && sequence === vaultSequence && currentAccount === id) accountResult.textContent = copy.unavailable;
    } finally {
      if (!view.signal.aborted && sequence === vaultSequence) {
        fallbackMode();
        setControls();
      }
    }
  }
  refreshVisibleAccount = refreshAccount;
  accountForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (accountSubmit.disabled) return;
    accountSubmit.disabled = true;
    accountResult.textContent = '';
    try {
      const attempt = services.vetSupabase.auth.signInWithPassword({
        email: accountEmail.value.trim(), password: accountPassword.value
      });
      accountPassword.value = '';
      if ((await attempt).error) throw new Error('sign_in');
    } catch {
      if (!view.signal.aborted) accountResult.textContent = copy.signError;
    } finally {
      accountPassword.value = '';
      accountSubmit.disabled = false;
    }
  });
  accountSignout.addEventListener('click', async () => {
    accountSignout.disabled = true;
    vaultKey.value = '';
    try {
      if ((await services.vetSupabase.auth.signOut({ scope: 'local' })).error) throw new Error('sign_in');
    } catch {
      if (!view.signal.aborted) accountResult.textContent = t('generalError');
    } finally { accountSignout.disabled = false; }
  });
  async function mutateVault(action) {
    const id = vaultAccount;
    const sequence = vaultSequence;
    const value = action === 'save' ? vaultKey.value.trim() : '';
    if (!id || !useVault() || vaultBusy || request || (action === 'save' && !value)) return;
    vaultBusy = true;
    vaultKey.value = '';
    setError('');
    setControls();
    try {
      const payload = action === 'save' ? { action, model: vaultModel.value, key: value } : { action };
      const response = await api(payload, view.signal, false, id);
      payload.key = undefined;
      const data = await response.json();
      if (!view.signal.aborted && sequence === vaultSequence && currentAccount === id) {
        conversation = [];
        showVault(data);
      }
    } catch (cause) {
      if (!view.signal.aborted && sequence === vaultSequence && currentAccount === id) setError(errorCode(cause, view.signal));
    } finally {
      if (!view.signal.aborted && sequence === vaultSequence) { vaultBusy = false; setControls(); }
    }
  }
  vaultKey.addEventListener('input', setControls);
  vaultSave.addEventListener('click', () => mutateVault('save'));
  vaultForget.addEventListener('click', () => mutateVault('forget'));
  mode.addEventListener('change', () => {
    vaultKey.value = '';
    personalConnection = null;
    key.value = '';
    conversation = [];
    retryPending = false;
    status.textContent = '';
    setError('');
    resetPhoto();
  });
  provider.addEventListener('change', () => {
    conversation = [];
    retryPending = false;
    personalConnection = null;
    key.value = '';
    updateModels();
    resetPhoto();
  });
  endpoint.addEventListener('change', () => { conversation = []; retryPending = false; personalConnection = null; key.value = ''; setControls(); });
  personalFields.addEventListener('input', event => {
    conversation = [];
    retryPending = false;
    if (event.target === provider || event.target === endpoint) {
      personalConnection = null;
      key.value = '';
    } else {
      savePersonalConnection();
    }
    setControls();
  });
  model.addEventListener('change', () => { conversation = []; retryPending = false; savePersonalConnection(); setControls(); });
  file.addEventListener('change', async () => {
    const selected = file.files?.[0];
    if (!selected) { resetPhoto(); return; }
    currentPhoto = '';
    const sequence = ++photoSequence;
    busyPhoto = true;
    remove.hidden = false;
    photoActions.hidden = false;
    hint.textContent = t('preparing');
    setControls();
    setError('');
    try {
      const resized = await photoJpeg(selected);
      if (sequence !== photoSequence || view.signal.aborted) return;
      currentPhoto = resized;
      hint.textContent = t('photoReady');
    } catch {
      if (sequence === photoSequence && !view.signal.aborted) {
        resetPhoto();
        setError('image');
      }
    } finally {
      if (sequence === photoSequence) { busyPhoto = false; setControls(); }
    }
  });
  remove.addEventListener('click', resetPhoto);
  stop.addEventListener('click', () => request?.abort());
  retry.addEventListener('click', () => {
    if (!send.disabled) form.requestSubmit(send);
  });
  window.addEventListener('offline', () => {
    if (!request) status.textContent = t('offline');
    setControls();
  }, { signal: view.signal });
  window.addEventListener('online', () => {
    if (status.textContent === t('offline')) status.textContent = t('online');
    setControls();
  }, { signal: view.signal });
  clear.addEventListener('click', () => {
    const active = request;
    request = undefined;
    active?.abort();
    history = [];
    conversation = [];
    retryPending = false;
    clearRememberedHistory();
    message.value = '';
    resetPhoto();
    setError('');
    status.textContent = t('cleared');
    redraw();
  });
  remember.addEventListener('change', () => {
    keepHistory = remember.checked && session.set(preferenceKey, 'yes');
    remember.checked = keepHistory;
    if (keepHistory) persistHistory();
    else {
      session.remove(preferenceKey);
      clearRememberedHistory();
    }
  });

  message.addEventListener('input', () => { retryPending = false; setControls(); });
  message.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey &&
      !event.isComposing && !window.matchMedia('(pointer: coarse)').matches) {
      event.preventDefault();
      if (!send.disabled) form.requestSubmit(send);
    }
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const own = usePersonal();
    const accountKey = useVault();
    const accountID = accountKey ? vaultAccount : null;
    if (navigator.onLine === false) { status.textContent = t('offline'); return; }
    if (request || busyPhoto || (accountKey ? !vaultSaved || !accountID : own ? !key.value.trim() || !selectedModel() : !verify)) return;
    const question = message.value.trim();
    if (!question) {
      setError('bad_request');
      message.focus();
      return;
    }
    const sendHadFocus = document.activeElement === send;
    if (own || accountKey) connection.open = false;
    message.value = '';
    const active = new AbortController();
    let completed = false;
    request = active;
    retryPending = false;
    status.textContent = t(own || accountKey ? 'working' : 'verifying');
    setControls();
    if (sendHadFocus) message.focus({ preventScroll: true });
    setError('');
    const payload = {
      action: own ? 'personal' : 'chat', language: lang, animal: topic?.animal || 'any', disease: topic?.id,
      turns: contextTurns(question, conversation), image: currentPhoto || undefined,
      ...(own ? { provider: provider.value, model: selectedModel(), endpoint: endpoint.value.trim(), key: key.value.trim() } : {}),
      challenge: undefined
    };
    const first = { role: 'user', text: question };
    const answer = { role: 'assistant', text: '', sources: [] };
    log.querySelector('.ai-empty')?.remove();
    addMessage(log, t, first);
    const bubble = addMessage(log, t, answer);
    const typing = element('span', 'ai-typing');
    typing.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i++) typing.append(element('span'));
    bubble.after(typing);
    let frame = 0;
    function paint() {
      frame = 0;
      if (request !== active || view.signal.aborted) return;
      const following = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
      bubble.textContent = answer.text;
      typing.remove();
      if (following) log.scrollTop = log.scrollHeight;
    }
    log.scrollTop = log.scrollHeight;
    try {
      if (!own && !accountKey) payload.challenge = await verify.get(active.signal);
      if (active.signal.aborted) return;
      status.textContent = t('working');
      const response = await api(payload, active.signal, false, accountID);
      await readChat(response, item => {
        if (typeof item.delta === 'string') {
          answer.text += item.delta;
          if (answer.text.length > 24000) throw new Error('provider_response');
          if (!frame) frame = requestAnimationFrame(paint);
        }
        if (Array.isArray(item.sources)) answer.sources = normalizedSources(item.sources);
      });
      if (request !== active || active.signal.aborted || view.signal.aborted) return;
      if (!answer.text.trim()) throw new Error('provider_response');
      history = [...history, first, answer].slice(-20);
      conversation = [...conversation, first, answer].slice(-6);
      persistHistory();
      resetPhoto();
      status.textContent = t('responseReady');
      completed = true;
    } catch (cause) {
      if (request === active && !view.signal.aborted) {
        if (active.signal.aborted) status.textContent = t('interrupted');
        else {
          const code = errorCode(cause, active.signal);
          setError(code);
          status.textContent = '';
        }
      }
    } finally {
      payload.key = undefined;
      if (frame) cancelAnimationFrame(frame);
      if (request === active) {
        request = undefined;
        if (!completed && !message.value) {
          message.value = question;
          retryPending = true;
        }
        setControls();
        const following = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
        const previousScroll = log.scrollTop;
        if (completed && bubble.parentElement?.isConnected && log.children.length >= history.length) {
          // Streaming already painted the latest bubble: finalize that node and
          // keep older DOM nodes (including focus and links) instead of rebuilding the log.
          bubble.textContent = answer.text;
          typing.remove();
          appendReferences(bubble.parentElement, t, answer.sources);
          while (log.children.length > history.length) log.firstElementChild.remove();
          if (following) log.scrollTop = log.scrollHeight;
          else log.scrollTop = previousScroll;
        } else {
          // Never retain or forward an incomplete clinical answer. Rebuild only
          // if abort/failure or asynchronous history initialization replaced the bubble.
          redraw();
          if (!following) log.scrollTop = previousScroll;
        }
      }
    }
  });

  const refreshHistory = () => { remember.checked = keepHistory; if (!request) redraw(); };
  refreshVisibleHistory = refreshHistory;
  redraw();
  setControls();
  async function loadConfig() {
    if (configLoading || view.signal.aborted) return;
    configLoading = true;
    configFailed = false;
    if (!available()) status.textContent = navigator.onLine === false ? t('offline') : t('loading');
    setControls();
    try {
      const response = await api(null, view.signal);
      const config = await response.json();
      if (view.signal.aborted) return;
      shared = config.enabled === true && typeof config.siteKey === 'string' && !!config.siteKey;
      personal = config.personal === true;
      if (shared) verify = verifier(gate, config.siteKey, lang);
      sharedImages = shared && config.images === true;
      if (config.personalCustom === true && !Array.from(provider.options).some(option => option.value === 'custom')) provider.append(new Option(t('custom'), 'custom'));
      fallbackMode();
      if (!shared && personal && mode.value === 'personal') connection.open = true;
      if (personal && personalConnection && mode.value !== 'vault' && Array.from(provider.options).some(option => option.value === personalConnection.provider)) {
        const previous = personalConnection;
        mode.value = 'personal';
        provider.value = previous.provider;
        updateModels();
        if (Array.from(model.options).some(option => option.value === previous.model)) {
          model.value = previous.model;
          modelId.value = previous.modelId;
          endpoint.value = previous.endpoint;
          key.value = previous.key;
        } else {
          personalConnection = null;
        }
      }
      status.textContent = shared || useVault() ? '' : t(personal ? 'personalOnly' : 'disabled');
    } catch {
      if (!view.signal.aborted) {
        configFailed = true;
        if (!available()) status.textContent = navigator.onLine === false ? t('offline') : t('connectionError');
      }
    } finally {
      configLoading = false;
      if (!view.signal.aborted) setControls();
    }
  }
  retryConfig.addEventListener('click', () => { void loadConfig(); });
  void loadConfig();
  refreshAccount();
  return () => {
    key.value = '';
    vaultKey.value = '';
    accountPassword.value = '';
    if (refreshVisibleAccount === refreshAccount) refreshVisibleAccount = undefined;
    if (refreshVisibleHistory === refreshHistory) refreshVisibleHistory = undefined;
    if (discardVisibleKey === clearVisibleKey) discardVisibleKey = undefined;
    view.abort();
    request?.abort();
    verify?.remove();
  };
}

const providerList = [
  ['openai', 'OpenAI'], ['gemini', 'Google Gemini'], ['anthropic', 'Anthropic Claude'],
  ['deepseek', 'DeepSeek'], ['openrouter', 'OpenRouter']
];
export function admin(container, lang) {
  const t = key => translate(lang, key);
  const view = new AbortController();
  preparePage(container, t, 'settings');
  const status = element('p', 'ai-status', t('loading'));
  status.setAttribute('role', 'status');
  const error = element('p', 'form-errors');
  error.hidden = true;
  error.setAttribute('role', 'alert');
  const form = element('form', 'detail-card ai-settings');
  form.autocomplete = 'off';
  form.hidden = true;
  const inputs = element('fieldset', 'ai-settings__fields');
  const grid = element('div', 'ai-settings__grid');
  const [enabledLabel, enabled] = checkbox(t('enable'));
  const [imagesLabel, images] = checkbox(t('images'));
  const [streamingLabel, streaming] = checkbox(t('streaming'));
  const provider = makeSelect([...providerList, ['custom', t('custom')]]);
  const model = fieldInput('text');
  model.required = true;
  model.maxLength = 140;
  model.dir = 'ltr';
  const endpoint = fieldInput('url');
  endpoint.maxLength = 300;
  endpoint.dir = 'ltr';
  const endpointField = labelled(t('endpoint'), endpoint);
  endpointField.append(element('small', 'field-hint', t('endpointHint')));
  const instructions = element('textarea', 'input');
  instructions.maxLength = 1400;
  instructions.rows = 4;
  const keyAction = makeSelect([['keep', t('keep')], ['replace', t('replace')], ['remove', t('remove')]]);
  const key = fieldInput('password');
  key.autocomplete = 'new-password';
  key.spellcheck = false;
  key.maxLength = 4096;
  key.dir = 'ltr';
  const keyField = labelled(t('newKey'), key);
  const keyStatus = element('p', 'field-hint');
  /** @type {[string, number, number, number][]} */
  const limitSpecs = [
    ['maxOutput', 128, 2000, 1], ['perMinute', 1, 20, 1], ['dailyRequests', 1, 1000, 1],
    ['dailyUnits', 2000, 10000000, 1], ['rateMicros', 0.000001, 1, 0.000001], ['dailyMicros', 0.001, 50, 0.000001]
  ];
  const limits = limitSpecs.map(([name, min, max, step]) => {
    const input = fieldInput('number');
    Object.assign(input, { min: String(min), max: String(max), step: String(step), required: true, dir: 'ltr' });
    return { name, input, field: labelled(t(name), input), money: name.endsWith('Micros') };
  });
  const save = button(t('save'), 'primary');
  save.type = 'submit';
  const test = button(t('test'));
  const refresh = button(t('refresh'), 'ghost');
  const actions = element('div', 'ai-actions');
  actions.append(save, test, refresh);
  grid.append(labelled(t('provider'), provider), labelled(t('model'), model), endpointField,
    labelled(t('key'), keyAction), keyField, ...limits.map(limit => limit.field));
  inputs.append(enabledLabel, imagesLabel, streamingLabel, grid, keyStatus, labelled(t('editorial'), instructions),
    element('p', 'field-hint', t('budgetNote')), actions);
  form.append(inputs);
  const initialRetry = button(t('retryConnection'), 'secondary');
  initialRetry.hidden = true;
  const meter = element('section', 'detail-card ai-meter');
  meter.hidden = true;
  const metrics = element('dl', 'ai-settings__grid');
  meter.append(element('h2', '', t('usage')), metrics);
  container.append(status, error, initialRetry, form, meter);

  let saved;
  let busy = false;
  let dirty = false;
  const locale = lang === 'ku' ? 'ckb' : lang;
  const number = new Intl.NumberFormat(locale);
  const dollars = new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD', maximumFractionDigits: 4 });
  function fields() {
    endpointField.hidden = provider.value !== 'custom';
    endpoint.required = !endpointField.hidden;
    keyField.hidden = keyAction.value !== 'replace';
    key.required = !keyField.hidden;
    if (keyField.hidden) key.value = '';
    images.disabled = provider.value === 'deepseek';
    if (images.disabled) images.checked = false;
    test.disabled = busy || dirty || !saved?.keySaved;
    test.title = dirty ? t('needsSave') : '';
    refresh.disabled = busy;
    initialRetry.disabled = busy;
    inputs.disabled = busy;
  }
  form.addEventListener('input', () => { dirty = true; fields(); });
  form.addEventListener('change', () => { dirty = true; fields(); });

  function display(data, replaceSettings) {
    const config = data.config;
    if (replaceSettings) {
      saved = data;
      enabled.checked = config.enabled;
      images.checked = config.images;
      streaming.checked = config.streaming;
      provider.value = config.provider;
      model.value = config.model;
      endpoint.value = config.endpoint;
      instructions.value = config.instructions;
      keyAction.value = 'keep';
      key.value = '';
      keyStatus.textContent = data.keySaved ? t('keySaved') : t('keyMissing');
      for (const { input, name, money } of limits) input.value = String(money ? config[name] / 1000000 : config[name]);
      dirty = false;
    }
    fields();
    form.hidden = false;
    initialRetry.hidden = true;
    if (status.parentElement !== inputs) actions.after(status, error);
    meter.hidden = false;
    metrics.replaceChildren();
    const date = value => value ? new Date(value).toLocaleString(locale) : t('never');
    const usage = data.usage || {};
    for (const [label, value] of [
      ['status', t(config.enabled ? 'active' : 'inactive')],
      ['requests', number.format(usage.requests || 0)], ['units', number.format(usage.units || 0)],
      ['estimate', dollars.format((usage.estimatedMicros || 0) / 1000000)],
      ['input', number.format(usage.inputTokens || 0)], ['output', number.format(usage.outputTokens || 0)],
      ['failures', number.format(usage.failures || 0)],
      ['lastError', usage.lastError ? errorText(t, usage.lastError) + ' · ' + date(usage.lastErrorAt) : '—'],
      ['lastTest', data.testCode ? (data.testCode === 'ok' ? t('testOk') : errorText(t, data.testCode)) + ' · ' + date(data.testAt) : t('never')]
    ]) {
      const item = element('div', 'ai-metric');
      item.append(element('dt', '', t(label)), element('dd', '', value));
      metrics.append(item);
    }
  }
  async function run(payload) {
    if (busy) return;
    busy = true;
    fields();
    form.setAttribute('aria-busy', 'true');
    error.hidden = true;
    status.textContent = t('loading');
    try {
      const response = await api(payload, view.signal, true);
      const data = await response.json();
      if (view.signal.aborted) return;
      display(data, !dirty || payload.action === 'save');
      status.textContent = payload.action === 'save' ? t('saved') : payload.action === 'test' ? t('testOk') :
        data.guestConfigured ? '' : t('noGuest');
    } catch (cause) {
      if (!view.signal.aborted) {
        status.textContent = '';
        error.textContent = errorText(t, errorCode(cause, view.signal));
        error.hidden = false;
        if (!saved) initialRetry.hidden = false;
        if (payload.action === 'test') {
          try {
            const response = await api({ action: 'settings' }, view.signal, true);
            const data = await response.json();
            if (!view.signal.aborted) display(data, false);
          } catch { /* keep the original connection error */ }
        }
        if (cause?.message === 'conflict') dirty = false;
      }
    } finally {
      busy = false;
      fields();
      form.removeAttribute('aria-busy');
    }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!saved || busy) return;
    const config = {
      enabled: enabled.checked, provider: provider.value, model: model.value, endpoint: endpoint.value,
      instructions: instructions.value, images: images.checked, streaming: streaming.checked
    };
    for (const { input, name, money } of limits) config[name] = money ? Math.round(input.valueAsNumber * 1000000) : input.valueAsNumber;
    const payload = { action: 'save', revision: saved.revision, config, keyAction: keyAction.value };
    if (keyAction.value === 'replace') payload.key = key.value;
    key.value = '';
    void run(payload);
  });
  test.addEventListener('click', () => { void run({ action: 'test' }); });
  refresh.addEventListener('click', () => { void run({ action: 'settings' }); });
  initialRetry.addEventListener('click', () => { void run({ action: 'settings' }); });
  void run({ action: 'settings' });
  return () => view.abort();
}

export { normalizedSources, errorCode, deadlineSignal, readChat, contextTurns };
