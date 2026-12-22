import { cleanDisplayName } from './supabase/functions/vetatlas-feedback/display-name.mjs';
// VetAtlas account-scoped article feedback. Report contents are rendered only as text.
const COPY = {
  en: {
    title: 'Report a problem', intro: 'Use this form to flag an error or issue on this article. It is not for animal emergencies.',
    private: 'Only the site admin sees your name and report. Do not add contact or private medical details to the report.', name: 'Your name', from: 'Name provided by sender', needName: 'Enter your name before sending.',
    signIn: 'Sign in to send a report', register: 'Create a verified account', label: 'What should we fix?', send: 'Send report',
    sent: 'Report sent privately to the administrator.', retry: 'Could not complete this. Please try again.',
    limit: 'Too many reports right now. Please try again later.', signAgain: 'Please sign in again.',
    inbox: 'Disease feedback inbox', retention: 'Reports are automatically deleted 24 hours after an administrator first opens them.',
    loading: 'Loading reports…', empty: 'There are no reports to show.', unread: 'Unread', opened: 'Seen',
    open: 'Open report', report: 'Report', refresh: 'Refresh', back: 'Back to account', article: 'Open disease page',
    diseaseMissing: 'This article is no longer available for reports.', unavailable: 'This report is no longer available.', unreadTotal: 'unread reports'
  },
  ku: {
    title: 'ڕاپۆرتی کێشە بدە', intro: 'ئەگەر هەڵە یان کێشەیەک لەم بابەتەدا دەبینیت، لێرە ڕایبگەیەنە. ئەمە بۆ فریاکەوتنی ئاژەڵ نییە.',
    private: 'ناوت و ڕاپۆرتەکەت تەنها بۆ بەڕێوەبەری سایت دەردەکەون. زانیاریی پەیوەندی یان وردەکاریی تەندروستیی تایبەتی تێدا مەنووسە.', name: 'ناوت', from: 'ناوی نووسراو لەلایەن نێرەرەوە', needName: 'پێش ناردن ناوت بنووسە.',
    signIn: 'بچۆ ژوورەوە بۆ ناردنی ڕاپۆرت', register: 'ئەکاونتێکی پشتڕاستکراو دروست بکە', label: 'چی چاک بکەینەوە؟', send: 'ڕاپۆرت بنێرە',
    sent: 'ڕاپۆرتەکەت بە تایبەتی بۆ بەڕێوەبەر نێردرا.', retry: 'تەواو نەبوو. تکایە دووبارە هەوڵ بدەوە.',
    limit: 'ئێستا ژمارەی ڕاپۆرتەکان زۆرە. تکایە دواتر هەوڵ بدەوە.', signAgain: 'تکایە دووبارە بچۆ ژوورەوە.',
    inbox: 'سندووقی ڕاپۆرتەکانی نەخۆشی', retention: 'ڕاپۆرتەکان ٢٤ سەعات پاش یەکەم جار کە بەڕێوەبەر دەیانکاتەوە، خۆکارانە دەسڕدرێنەوە.',
    loading: 'ڕاپۆرتەکان باردەکرێن…', empty: 'هیچ ڕاپۆرتێک نییە.', unread: 'نەخوێندراوە', opened: 'بینراوە',
    open: 'ڕاپۆرتەکە بکەرەوە', report: 'ڕاپۆرت', refresh: 'نوێکردنەوە', back: 'گەڕانەوە بۆ ئەکاونت', article: 'کردنەوەی پەڕەی نەخۆشی',
    diseaseMissing: 'چیتر ڕاپۆرت بۆ ئەم بابەتە وەرناگیرێت.', unavailable: 'ئەم ڕاپۆرتە چیتر بەردەست نییە.', unreadTotal: 'ڕاپۆرتی نەخوێندراوە'
  },
  ar: {
    title: 'أبلغ عن مشكلة', intro: 'أبلغ عن خطأ أو مشكلة في هذا المقال. هذا النموذج ليس للطوارئ البيطرية.',
    private: 'لا يرى اسمك وبلاغك إلا مشرف الموقع. لا تكتب بيانات الاتصال أو تفاصيل طبية خاصة في البلاغ.', name: 'اسمك', from: 'الاسم الذي كتبه المرسل', needName: 'اكتب اسمك قبل الإرسال.',
    signIn: 'سجّل الدخول لإرسال بلاغ', register: 'أنشئ حسابًا موثّقًا', label: 'ما الذي ينبغي تصحيحه؟', send: 'إرسال البلاغ',
    sent: 'أُرسل البلاغ إلى المشرف بشكل خاص.', retry: 'تعذّر إتمام الطلب. يُرجى المحاولة مرة أخرى.',
    limit: 'أُرسل عدد كبير من البلاغات. يُرجى المحاولة لاحقًا.', signAgain: 'يُرجى تسجيل الدخول مرة أخرى.',
    inbox: 'صندوق بلاغات الأمراض', retention: 'تُحذف البلاغات تلقائيًا بعد ٢٤ ساعة من أول مرة يفتحها فيها أحد المشرفين.',
    loading: 'جارٍ تحميل البلاغات…', empty: 'لا توجد بلاغات لعرضها.', unread: 'غير مقروء', opened: 'تمت مشاهدته',
    open: 'فتح البلاغ', report: 'البلاغ', refresh: 'تحديث', back: 'العودة إلى الحساب', article: 'فتح صفحة المرض',
    diseaseMissing: 'لم يعد هذا المقال متاحًا لاستقبال البلاغات.', unavailable: 'لم يعد هذا البلاغ متاحًا.', unreadTotal: 'بلاغات غير مقروءة'
  }
};
const language = lang => COPY[lang] || COPY.en;
export const inboxTitle = lang => language(lang).inbox;
const element = (tag, value, className) => {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  if (className) node.className = className;
  return node;
};
function button(label, style = 'secondary') {
  const node = element('button', label, 'btn btn--' + style + ' btn--small');
  node.type = 'button';
  return node;
}
function link(href, label) {
  const node = element('a', label, 'btn btn--ghost btn--small');
  node.href = href;
  return node;
}
function identity(session) {
  return session?.user?.is_anonymous === true ? null : session?.user || null;
}
function trackAccount(signal, change) {
  const auth = window.vetSupabase?.auth;
  let sequence = 0;
  let current;
  const accept = session => {
    if (signal.aborted) return;
    const user = identity(session);
    const id = user?.id || '';
    const admin = user?.app_metadata?.vetatlas_admin === true;
    if (current?.id !== id || current?.admin !== admin) {
      current = { id, admin };
      change(current);
    }
  };
  if (!auth) { accept(null); return; }
  let subscription;
  try {
    subscription = auth.onAuthStateChange?.((_event, session) => {
      sequence++;
      accept(session);
    })?.data?.subscription;
  } catch { /* a locally initialized client can still supply the session */ }
  const before = sequence;
  Promise.resolve().then(() => auth.getSession()).then(result => {
    if (before === sequence) accept(result?.data?.session);
  }, () => { if (before === sequence) accept(null); });
  signal.addEventListener('abort', () => subscription?.unsubscribe(), { once: true });
}
async function request(data, signal, accountId, admin = false) {
  const config = window.SUPABASE_CONFIG;
  if (!config?.url || !config?.anonKey) throw new Error('setup');
  const host = new URL(config.url);
  if (host.protocol !== 'https:' || host.href !== host.origin + '/') throw new Error('setup');
  const headers = { apikey: config.anonKey, 'Content-Type': 'application/json' };
  if (admin) {
    const session = (await window.vetSupabase?.auth?.getSession())?.data?.session;
    const user = identity(session);
    if (!user?.id || user.id !== accountId || !session?.access_token) throw new Error('sign_in');
    if (user.app_metadata?.vetatlas_admin !== true) throw new Error('forbidden');
    headers.Authorization = 'Bearer ' + session.access_token;
  }
  const response = await fetch(host.origin + '/functions/v1/' + (admin ? 'vetatlas-feedback' : 'vetatlas-feedback-submit'), {
    method: 'POST', signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
    cache: 'no-store', credentials: 'omit', redirect: 'error',
    headers,
    body: JSON.stringify(data)
  });
  let result;
  try { result = await response.json(); } catch { throw new Error('unavailable'); }
  if (response.status === 429) throw new Error('limit');
  if (response.status === 401) throw new Error('sign_in');
  if (result?.error === 'name_required') throw new Error('name_required');
  if (result?.error === 'disease_missing') throw new Error('disease_missing');
  if (response.status === 404) throw new Error('not_found');
  if (!response.ok || !result || typeof result !== 'object') throw new Error('unavailable');
  return result;
}
function errorText(copy, error) {
  if (error?.message === 'name_required') return copy.needName;
  if (error?.message === 'limit') return copy.limit;
  if (error?.message === 'sign_in') return copy.signAgain;
  if (error?.message === 'disease_missing') return copy.diseaseMissing;
  if (error?.message === 'not_found') return copy.unavailable;
  return copy.retry;
}
export function mountReport(host, { lang, diseaseId, animal }) {
  const copy = language(lang);
  const lifetime = new AbortController();
  const panel = element('section', '', 'detail-card');
  const heading = element('h2', copy.title);
  heading.id = 'disease-feedback-title';
  panel.setAttribute('aria-labelledby', heading.id);
  const form = element('form', '', 'auth-form');
  const label = element('label', copy.label);
  label.htmlFor = 'disease-feedback-message';
  const field = element('textarea', '', 'input');
  field.id = label.htmlFor;
  field.dir = 'auto';
  field.rows = 4;
  field.required = true;
  field.minLength = 5;
  field.maxLength = 1600;
  field.autocomplete = 'off';
  const send = button(copy.send, 'primary');
  send.type = 'submit';
  send.disabled = true;
  const status = element('p', '', 'muted');
  status.setAttribute('role', 'status');
  const nameLabel = element('label', copy.name);
  nameLabel.htmlFor = 'disease-feedback-name';
  const nameField = element('input', '', 'input');
  nameField.id = nameLabel.htmlFor;
  nameField.autocomplete = 'name';
  nameField.dir = 'auto';
  nameField.maxLength = 80;
  nameField.required = true;
  const trap = element('input');
  trap.type = 'text'; trap.hidden = true; trap.tabIndex = -1; trap.autocomplete = 'off';
  form.append(nameLabel, nameField, trap, label, field, send);
  panel.append(heading, element('p', copy.intro), element('p', copy.private, 'muted'), form, status);
  host.replaceChildren(panel);
  let pending;
  const sync = () => { send.disabled = Boolean(pending) || !cleanDisplayName(nameField.value) || field.value.trim().length < 5; };
  nameField.addEventListener('input', sync, { signal: lifetime.signal });
  field.addEventListener('input', sync, { signal: lifetime.signal });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const message = field.value.trim();
    const fallbackName = cleanDisplayName(nameField.value);
    if (!fallbackName || pending || message.length < 5 || message.length > 1600) return;
    const controller = new AbortController();
    pending = controller;
    status.textContent = '';
    sync();
    try {
      const result = await request({ action: 'submit', diseaseId, animal, message, name: fallbackName, website: trap.value },
        AbortSignal.any([lifetime.signal, controller.signal]));
      if (result.ok !== true) throw new Error('unavailable');
      if (!lifetime.signal.aborted && pending === controller) {
        field.value = '';
        status.textContent = copy.sent;
      }
    } catch (error) {
      if (!lifetime.signal.aborted && pending === controller) status.textContent = errorText(copy, error);
    } finally {
      if (pending === controller) { pending = undefined; if (!lifetime.signal.aborted) sync(); }
    }
  }, { signal: lifetime.signal });
  return () => lifetime.abort();
}
function formatDate(text, lang) {
  if (typeof text !== 'string') return '';
  const date = new Date(text);
  if (!Number.isFinite(date.getTime())) return '';
  return new Intl.DateTimeFormat(lang === 'ku' ? 'ckb' : lang, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
function validReportId(value) {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
function diseaseLink(entry, copy) {
  if (!['dog', 'cat', 'cattle', 'sheep'].includes(entry.animal) || typeof entry.diseaseId !== 'string' || !entry.diseaseId) return null;
  return link('#/disease/' + encodeURIComponent(entry.animal) + '/' + encodeURIComponent(entry.diseaseId), copy.article);
}
export function mountInbox(host, { lang, names }) {
  const copy = language(lang);
  const lifetime = new AbortController();
  let pending;
  let accountId = '';
  let reports = [];
  let lastOpened;
  const status = element('p', copy.loading, 'muted');
  status.setAttribute('role', 'status');
  const list = element('ul', '', 'symptom-list');
  const detail = element('div');
  const refresh = button(copy.refresh);
  refresh.disabled = true;
  const toolbar = element('div', '', 'add-actions');
  toolbar.append(refresh, link('#/account', copy.back));
  host.replaceChildren(element('p', copy.retention), toolbar, status, list, detail);
  function diseaseName(entry) {
    const key = String(entry.animal) + '/' + String(entry.diseaseId);
    return Object.hasOwn(names || {}, key) ? names[key] : String(entry.diseaseId || '');
  }
  function redraw() {
    list.replaceChildren();
    for (const entry of reports) {
      if (!validReportId(entry?.id)) continue;
      const row = element('li');
      const title = element('strong', diseaseName(entry));
      const metadata = element('p', [entry.seenAt ? copy.opened : copy.unread, formatDate(entry.createdAt, lang)].filter(Boolean).join(' · '), 'muted');
      const open = button(copy.open);
      open.setAttribute('aria-label', copy.open + ': ' + diseaseName(entry));
      open.disabled = Boolean(pending);
      open.addEventListener('click', () => run('view', entry.id), { once: true });
      const actions = element('div', '', 'add-actions');
      actions.append(open);
      const article = diseaseLink(entry, copy);
      if (article) actions.append(article);
      row.append(title, metadata, actions);
      list.append(row);
    }
  }
  async function run(action, reportId) {
    if (!accountId || pending) return;
    const id = accountId;
    const controller = new AbortController();
    pending = controller;
    refresh.disabled = true;
    status.textContent = copy.loading;
    if (action === 'view') { lastOpened = undefined; detail.replaceChildren(); }
    redraw();
    let focusTarget;
    try {
      const result = await request({ action, ...(reportId ? { id: reportId } : {}) },
        AbortSignal.any([lifetime.signal, controller.signal]), id, true);
      if (lifetime.signal.aborted || pending !== controller || accountId !== id) return;
      if (action === 'list') {
        reports = Array.isArray(result.reports) ? result.reports.filter(entry => validReportId(entry?.id)) : [];
        if (lastOpened && !reports.some(entry => entry.id === lastOpened)) detail.replaceChildren();
        status.textContent = reports.length ? '' : copy.empty;
      } else {
        const entry = result.report;
        if (entry?.id !== reportId || typeof entry.message !== 'string') throw new Error('not_found');
        reports = reports.map(row => row.id === reportId ? {
          ...row, seenAt: entry.seenAt || row.seenAt
        } : row);
        lastOpened = reportId;
        const title = element('h2', copy.report + ': ' + diseaseName(entry));
        title.tabIndex = -1;
        const message = element('p', entry.message);
        message.dir = 'auto';
        message.style.whiteSpace = 'pre-wrap';
        message.style.overflowWrap = 'anywhere';
        detail.className = 'detail-card';
        const name = cleanDisplayName(entry.senderName);
        const sender = element('p');
        if (name) {
          const visibleName = element('bdi', name);
          sender.append(document.createTextNode(copy.from + ': '), visibleName);
        }
        detail.replaceChildren(title, ...(name ? [sender] : []), message);
        const article = diseaseLink(entry, copy);
        if (article) detail.append(article);
        status.textContent = '';
        focusTarget = title;
      }
    } catch (error) {
      if (!lifetime.signal.aborted && pending === controller && accountId === id) status.textContent = errorText(copy, error);
    } finally {
      if (!lifetime.signal.aborted && pending === controller) {
        pending = undefined;
        refresh.disabled = !accountId;
        redraw();
        focusTarget?.focus();
      }
    }
  }
  trackAccount(lifetime.signal, ({ id, admin }) => {
    pending?.abort();
    pending = undefined;
    accountId = admin ? id : '';
    reports = [];
    lastOpened = undefined;
    detail.replaceChildren();
    redraw();
    refresh.disabled = !accountId;
    if (accountId) run('list');
    else status.textContent = copy.signAgain;
  });
  refresh.addEventListener('click', () => run('list'), { signal: lifetime.signal });
  return () => lifetime.abort();
}
export function mountUnread(host, { lang }) {
  const copy = language(lang);
  const lifetime = new AbortController();
  let owner = '';
  let pending;
  const update = async () => {
    if (!owner || pending || document.hidden) return;
    const id = owner;
    const controller = new AbortController();
    pending = controller;
    try {
      const response = await request({ action: 'unread' },
        AbortSignal.any([lifetime.signal, controller.signal]), id, true);
      if (lifetime.signal.aborted || pending !== controller || owner !== id) return;
      const count = response.count;
      if (Number.isSafeInteger(count) && count >= 0) {
        host.textContent = count > 0 ? new Intl.NumberFormat(lang === 'ku' ? 'ckb' : lang).format(count) : '';
        host.title = copy.unreadTotal;
        host.hidden = count === 0;
      }
    } catch { /* the inbox remains available when a badge cannot refresh */ }
    finally { if (pending === controller) pending = undefined; }
  };
  trackAccount(lifetime.signal, ({ id, admin }) => {
    pending?.abort();
    pending = undefined;
    owner = admin ? id : '';
    host.hidden = true;
    host.textContent = '';
    if (owner) update();
  });
  const timer = window.setInterval(update, 60000);
  document.addEventListener('visibilitychange', update, { signal: lifetime.signal });
  return () => { lifetime.abort(); window.clearInterval(timer); };
}
