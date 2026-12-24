# VetAtlas public offline mode

GitHub Pages serves the root application with HTTPS and a custom domain. This release adds a self-hosted web app manifest, 192/512 px app icons, iOS touch icon, and a root service worker. No paid service, framework, build step, database migration, or API key is needed.

The worker only stores successful public static GET responses from a small exact-path shell allowlist, and a bounded cache of visited same-origin public canonical article pages (/disease/{species}/{id}/) and public static image files. Public HTML and the bundled catalog refresh from the network whenever available. The runtime page cache is capped at 45 entries and the media cache at 65. Auth/authorization headers, API routes, range requests, no-store requests, arbitrary query arguments, third-party URLs, and non-GET requests are not cached. Responses containing private/no-store Cache-Control or sensitive Vary values, redirected responses, and unexpected content types are not stored. Supabase config, cloud/API responses, feedback/AI data, sessions and credentials are not precached.

When offline, the last successful public bundled catalog can open; cloud-only records not included there are **not** guaranteed available through the interactive hash route. Previously visited static article pages may remain available if cached. External images are not cached. The app clearly indicates offline/limited mode. Account, publishing, AI and live synchronization require a connection. Static unknown online URLs use the site's 404 page; an uncached canonical article while disconnected shows the explicit offline 503 fallback rather than fabricating content or claiming the article is missing.

## Updating and rollback

Bump the `RELEASE` string at the top of sw.js for each release that changes app shell/precache assets. A new worker installs a complete separate cache; the existing worker remains active while the new worker waits. The application shows a localized update notice and only offers explicit update-and-reload on home or species browsing routes (not in account, editor, AI, feedback or case forms). Activation cleans only old `vetatlas-public-` caches, not unrelated browser data. The app does not auto-reload unsaved tabs. A first installation claims existing clients after installing the complete shell.

If the service worker must be rolled back, do not merely remove sw.js: deploy a replacement worker at the same URL which deletes only `vetatlas-public-` caches and unregisters itself. Keep the rollback worker available until older clients have received it.

## Verified scope

`CHROMIUM_PATH=/path/to/chromium python tests/vetatlas-pwa-browser.py` uses a local HTTP fixture, a clean Playwright Chromium context and a real service worker. It checks installation and cache isolation, offline shell/catalog, previously visited canonical page, uncached page fallback, directory, 404, explicit update approval and old worker cache cleanup. No production requests or writes are performed. Browser installation eligibility and iOS Add to Home Screen require an HTTPS deployment and physical device for final verification. iOS may evict website storage; offline content is not a permanent local backup.
