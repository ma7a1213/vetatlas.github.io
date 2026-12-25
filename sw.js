/* VetAtlas public offline shell. No authenticated API, private pages or writes are cached.
   Bump RELEASE for each change to shell/precache files. */
'use strict';
const RELEASE = '2026-12-25-clinical-locales-1';
const PREFIX = 'vetatlas-public-';
const SHELL = PREFIX + 'shell-' + RELEASE;
const PAGES = PREFIX + 'pages-' + RELEASE;
const MEDIA = PREFIX + 'media-' + RELEASE;
const LOCALES = PREFIX + 'locales-' + RELEASE;
const ORIGIN = self.location.origin;
const PAGE_LIMIT = 45;
const MEDIA_LIMIT = 65;
const LOCALE_LIMIT = 50;
const CORE = [
  '/index.html', '/offline.html', '/404.html',
  '/app.min.js', '/style.min.css', '/search-engine.js', '/search.css', '/static-seo.css', '/static-photo.js', '/case-sheet.css', '/case-sheet.js', '/pwa.js', '/pwa.css',
  '/data.compact.json', '/manifest.webmanifest', '/favicon.png',
  '/diseases.html', '/dog-diseases.html', '/cat-diseases.html', '/cattle-diseases.html', '/sheep-diseases.html', '/poultry-diseases.html',
  '/images/app/icon-180.png', '/images/app/icon-192.png', '/images/app/icon-512.png',
  '/images/journal/dog.webp', '/images/journal/cat.webp', '/images/journal/cattle.webp',
  '/images/journal/sheep.webp', '/images/journal/poultry.webp',
  '/images/journal/dog-mobile.webp', '/images/journal/cat-mobile.webp', '/images/journal/cattle-mobile.webp', '/images/journal/sheep-mobile.webp', '/images/journal/poultry-mobile.webp'
];
const CORE_PATHS = new Set(CORE);
const PUBLIC_DIRECTORIES = new Set([
  '/diseases.html', '/dog-diseases.html', '/cat-diseases.html',
  '/cattle-diseases.html', '/sheep-diseases.html', '/poultry-diseases.html'
]);

function publicArticle(path) {
  return /^\/disease\/(?:dog|cat|cattle|sheep|poultry)\/[a-z0-9][a-z0-9-]{0,159}\/(?:index\.html)?$/.test(path);
}
function publicImage(path) {
  return /^\/images\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:png|jpe?g|webp|avif|svg|gif)$/i.test(path);
}
function validAssetQuery(url) {
  return !url.search || /^\?v=[a-zA-Z0-9._-]{1,80}$/.test(url.search);
}
function classify(request) {
  if (request.method !== 'GET' || request.headers.has('authorization') ||
      request.headers.has('apikey') || request.headers.has('range') || request.cache === 'no-store') return null;
  const url = new URL(request.url);
  if (url.origin !== ORIGIN || url.username || url.password) return null;
  const path = url.pathname;
  if (request.mode === 'navigate') {
    // OAuth codes, tokens, user inputs, account/API paths and unknown routes are never cached.
    if (url.search) return null;
    if (path === '/' || path === '/index.html') return { bucket: SHELL, key: '/index.html', kind: 'html' };
    if (PUBLIC_DIRECTORIES.has(path)) return { bucket: SHELL, key: path, kind: 'html' };
    if (publicArticle(path)) return { bucket: PAGES, key: path, kind: 'html' };
    return null;
  }
  if (validAssetQuery(url) && CORE_PATHS.has(path)) {
    const kind = path.endsWith('.html') ? 'html' : path.endsWith('.js') ? 'script'
      : path.endsWith('.css') ? 'style' : path.endsWith('.json') || path.endsWith('.webmanifest') ? 'json' : 'image';
    if (kind !== 'html') return { bucket: SHELL, key: path, kind };
  }
  // Lazy public locale data only; no locale files added to the English shell precache.
  if (validAssetQuery(url) && path === '/clinical-localization.js') return { bucket: LOCALES, key:path, kind:'script' };
  if (!url.search && (path === '/clinical-locales/index.json' || /^\/clinical-locales\/(?:ku|ar)\/(?:dog|cat|cattle|sheep|poultry)\/[a-z0-9][a-z0-9-]{0,159}\.json$/.test(path))) return { bucket:LOCALES,key:path,kind:'json' };
  if (validAssetQuery(url) && path === '/static-seo.css') return { bucket: SHELL, key: path, kind: 'style' };
  if (!url.search && publicImage(path)) return { bucket: MEDIA, key: path, kind: 'image' };
  return null;
}
function canStore(response, kind, path) {
  if (!response.ok || response.redirected || response.type !== 'basic') return false;
  const actual = new URL(response.url);
  if (actual.origin !== ORIGIN || actual.pathname !== path) return false;
  if (/\b(?:private|no-store)\b/i.test(response.headers.get('Cache-Control') || '') ||
      /(?:authorization|cookie|\*)/i.test(response.headers.get('Vary') || '')) return false;
  const type = response.headers.get('Content-Type') || '';
  if (kind === 'html') return /^text\/html\b/i.test(type);
  if (kind === 'script') return /(?:javascript|ecmascript)/i.test(type);
  if (kind === 'style') return /^text\/css\b/i.test(type);
  if (kind === 'json') return /(?:application\/(?:json|manifest\+json)|text\/json)/i.test(type);
  if (kind === 'image') return /^image\//i.test(type);
  return false;
}
function kindFor(path) {
  return path.endsWith('.html') ? 'html' : path.endsWith('.js') ? 'script'
    : path.endsWith('.css') ? 'style' : path.endsWith('.json') || path.endsWith('.webmanifest') ? 'json' : 'image';
}
async function fetchPublic(request, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    // A static public file must never be fetched using the user's cookies.
    const url = typeof request === 'string' ? new URL(request, ORIGIN) : new URL(request.url);
    // Retain normal HTTP asset caching online; refresh HTML and the public catalog.
    const refresh = typeof request === 'string' || request.mode === 'navigate' || ['/data.json','/data.compact.json'].includes(url.pathname);
    return await fetch(url.href, {
      credentials: 'omit', cache: refresh ? 'no-cache' : request.cache, redirect: 'follow', signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
}
async function trimCache(cache, limit) {
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - limit))) await cache.delete(key);
}
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL);
    // Do not activate a partial shell. Keep the previous worker controlling existing clients.
    await Promise.all(CORE.map(async path => {
      const response = await fetchPublic(path, 16000);
      if (!canStore(response, kindFor(path), path)) throw Error('Public precache failed for ' + path);
      await cache.put(path, response);
    }));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = new Set([SHELL, PAGES, MEDIA, LOCALES]);
    await Promise.all((await caches.keys()).filter(key => key.startsWith(PREFIX) && !keep.has(key))
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'VETATLAS_ACTIVATE_UPDATE') self.skipWaiting();
});

async function cachedResponse(info) {
  const cache = await caches.open(info.bucket);
  return cache.match(info.key);
}
async function remember(info, response) {
  const cache = await caches.open(info.bucket);
  // Runtime storage is capped; the bundled shell has a fixed allowlist.
  await cache.put(info.key, response);
  if (info.bucket === PAGES) await trimCache(cache, PAGE_LIMIT);
  else if (info.bucket === MEDIA) await trimCache(cache, MEDIA_LIMIT);
  else if (info.bucket === LOCALES) await trimCache(cache, LOCALE_LIMIT);
}
async function servePublic(request, info) {
  const requestedPath = new URL(request.url).pathname;
  try {
    const response = await fetchPublic(request);
    if (canStore(response, info.kind, requestedPath)) {
      // Await the cache write before returning; otherwise the worker may be suspended.
      // Quota/cache failures must never prevent a valid network response from being served.
      try { await remember(info, response.clone()); } catch { /* quota or private browsing */ }
    }
    // Network 404/403 is authoritative. Never silently resurrect an intentionally removed page.
    if (!response.ok && response.status >= 500) {
      const cached = await cachedResponse(info);
      if (cached) return cached;
    }
    if (response.status === 404 || response.status === 410) {
      const cache = await caches.open(info.bucket);
      await cache.delete(info.key).catch(() => {});
    }
    return response;
  } catch {
    const cached = await cachedResponse(info);
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const offline = await (await caches.open(SHELL)).match('/offline.html');
      if (offline) return new Response(await offline.text(), {
        status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
      });
    }
    return Response.error();
  }
}
self.addEventListener('fetch', event => {
  const info = classify(event.request);
  if (!info) return; // including all third-party/auth/API/non-GET requests
  event.respondWith(servePublic(event.request, info));
});
