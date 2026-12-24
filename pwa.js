/* PWA status and explicit update flow. No data, credentials or user inputs are persisted. */
(() => {
  'use strict';
  const labels = {
    en: {
      offline: 'Offline: cached public information only. New articles and online services may be unavailable.',
      restored: 'Connection restored. Reload when ready to refresh the public catalog.',
      update: 'A VetAtlas update is ready. Reload when you are done editing or filling forms.',
      updatePrivate: 'A VetAtlas update is ready. Finish your current work and return to the home page before reloading.',
      reload: 'Reload', activate: 'Update and reload'
    },
    ku: {
      offline: 'بەبێ ئینتەرنێت: تەنها زانیارییە گشتییە پاشەکەوتکراوەکان بەردەستن.',
      restored: 'پەیوەندی گەڕایەوە. کاتێک ئامادەیت پەڕەکە نوێ بکەرەوە.',
      update: 'نوێکردنەوەی VetAtlas ئامادەیە. دوای تەواوکردنی کارەکەت پەڕەکە نوێ بکەرەوە.',
      updatePrivate: 'نوێکردنەوە ئامادەیە. کارەکەت تەواو بکە و بگەڕێوە بۆ پەڕەی سەرەکی.',
      reload: 'نوێکردنەوە', activate: 'نوێکردنەوەی بەرنامە'
    },
    ar: {
      offline: 'دون اتصال: المعلومات العامة المحفوظة فقط. قد لا تتوفر المقالات الجديدة والخدمات عبر الإنترنت.',
      restored: 'عاد الاتصال. أعد تحميل الصفحة عندما تكون جاهزاً لتحديث الدليل.',
      update: 'يتوفر تحديث لـ VetAtlas. أعد تحميل الصفحة بعد إنهاء التحرير أو تعبئة النماذج.',
      updatePrivate: 'يتوفر تحديث. أنهِ عملك وعد إلى الصفحة الرئيسية قبل التحديث.',
      reload: 'إعادة التحميل', activate: 'تحديث وإعادة التحميل'
    }
  };
  const status = document.createElement('div');
  status.className = 'vetatlas-pwa-status';
  status.hidden = true;
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  const note = document.createElement('span');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn btn--secondary btn--small';
  button.hidden = true;
  status.append(note, button);
  const main = document.getElementById('main');
  if (!main) return;
  main.before(status);

  let registration, updateReady = false, wasOffline = !navigator.onLine, reconnected = false;
  let reloadRequested = false;
  function safeForReload() {
    // A private route or a case worksheet might contain unsaved input. No automatic reload.
    const route = location.hash.split('?')[0].replace(/^#/, '');
    return !route || route === '/' || /^\/(dog|cat|cattle|sheep|poultry)$/.test(route);
  }
  function draw() {
    const words = labels[document.documentElement.lang] || labels.en;
    const safe = safeForReload();
    button.hidden = true;
    status.hidden = navigator.onLine && !updateReady && !reconnected;
    if (status.hidden) return;
    if (!navigator.onLine) note.textContent = words.offline;
    else if (updateReady) {
      note.textContent = safe ? words.update : words.updatePrivate;
      if (safe) { button.hidden = false; button.textContent = words.activate; }
    } else if (reconnected) {
      note.textContent = words.restored;
      if (safe) { button.hidden = false; button.textContent = words.reload; }
    }
  }
  window.addEventListener('offline', () => { wasOffline = true; reconnected = false; draw(); });
  window.addEventListener('online', () => { reconnected = wasOffline; wasOffline = false; draw(); });
  window.addEventListener('hashchange', draw);
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  button.addEventListener('click', () => {
    if (!safeForReload() || !navigator.onLine) return;
    if (updateReady && registration?.waiting) {
      reloadRequested = true;
      registration.waiting.postMessage({ type: 'VETATLAS_ACTIVATE_UPDATE' });
    } else location.reload();
  });
  draw();
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadRequested) { reloadRequested = false; location.reload(); }
  });
  function register() {
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then(reg => {
    registration = reg;
    if (reg.waiting && navigator.serviceWorker.controller) { updateReady = true; draw(); }
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          updateReady = true;
          draw();
        }
      });
    });
    }).catch(() => { /* optional enhancement; the normal application remains usable */ });
  }
  // Do not compete for initial page resources while installing the offline catalog.
  const scheduleRegister = () => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(register, { timeout: 3000 });
    else window.setTimeout(register, 500);
  };
  if (document.readyState === 'complete') scheduleRegister();
  else window.addEventListener('load', scheduleRegister, { once: true });
})();
