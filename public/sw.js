/* OpenCard PWA Service Worker
 * - Dedicated caches:
 *   - SHELL_CACHE: HTML shell, manifest, PWA icons
 *   - IMMUTABLE_CACHE: content-hashed JS/CSS under /assets/pkg/ and self-hosted /fonts/
 *   - ASSET_CACHE: artwork under /assets/ (excluding /assets/pkg/), /assets-m/, /icons/, /favicon.ico
 * - Navigation HTML: network-first with 3.5s timeout fallback to cached shell so stalled
 *   cross-border links still boot promptly while updating the shell in the background.
 * - Immutable bundles & artwork: pure cache-first (zero wasted background requests).
 * - Manifest: stale-while-revalidate.
 * - Never intercepts /api/* (auth, leaderboard, co-op rooms & WebSocket), non-GET, or cross-origin.
 */
const CACHE_VERSION = 'v4';
const SHELL_CACHE = `opencard-shell-${CACHE_VERSION}`;
const IMMUTABLE_CACHE = `opencard-immutable-${CACHE_VERSION}`;
const ASSET_CACHE = `opencard-assets-${CACHE_VERSION}`;
const KNOWN_CACHES = [SHELL_CACHE, IMMUTABLE_CACHE, ASSET_CACHE];
const MAX_IMMUTABLE_ENTRIES = 60;
const MAX_ASSET_ENTRIES = 800;
const NAV_NETWORK_TIMEOUT_MS = 3500;

const EXTRA_SHELL_URLS = [
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
];

function extractBundleUrls(html) {
  const urls = new Set();
  const re = /(?:src|href)="(\/assets\/[^"]+\.(?:js|css|mjs))"/g;
  let m = re.exec(html);
  while (m) {
    urls.add(m[1]);
    m = re.exec(html);
  }
  return Array.from(urls);
}

async function trimCache(cache, maxEntries) {
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  const toDelete = keys.slice(0, keys.length - maxEntries);
  await Promise.all(toDelete.map((req) => cache.delete(req)));
}

async function precacheBundlesFromHtml(html) {
  const bundleUrls = extractBundleUrls(html);
  if (bundleUrls.length === 0) return;
  const cache = await caches.open(IMMUTABLE_CACHE);
  await Promise.allSettled(
    bundleUrls.map(async (u) => {
      const existing = await cache.match(u);
      if (!existing) {
        await cache.add(u);
      }
    })
  );
  await trimCache(cache, MAX_IMMUTABLE_ENTRIES);
}

async function precacheShell() {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const res = await fetch('/', { cache: 'no-cache' });
    if (res && res.ok) {
      const html = await res.clone().text();
      await cache.put('/index.html', res.clone());
      await cache.put('/', res);
      await precacheBundlesFromHtml(html);
    }
  } catch {
    // Offline during update: keep existing cached shell
  }
  await Promise.allSettled(EXTRA_SHELL_URLS.map((u) => cache.add(u)));
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheShell().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith('opencard-') && !KNOWN_CACHES.includes(key))
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

let immutablePutCounter = 0;
let assetPutCounter = 0;

function isImmutableAsset(pathname) {
  return pathname.startsWith('/assets/pkg/') || pathname.startsWith('/fonts/');
}

function isArtworkAsset(pathname) {
  return (
    (pathname.startsWith('/assets/') && !pathname.startsWith('/assets/pkg/')) ||
    pathname.startsWith('/assets-m/') ||
    pathname.startsWith('/icons/') ||
    pathname === '/favicon.ico'
  );
}

async function cacheFirst(request, cacheName, maxEntries, onPut) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (response && response.ok && response.type === 'basic') {
      const cache = await caches.open(cacheName);
      await cache.put(request, response.clone());
      if (onPut(cache, maxEntries)) {
        await trimCache(cache, maxEntries);
      }
    }
    return response;
  } catch {
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if ((request.headers.get('upgrade') || '').toLowerCase() === 'websocket') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const shellCache = await caches.open(SHELL_CACHE);
        const cachedShell =
          (await shellCache.match('/index.html')) || (await shellCache.match('/'));

        const networkPromise = fetch(request).then(async (response) => {
          if (response && response.ok) {
            const html = await response.clone().text();
            await shellCache.put('/index.html', response.clone());
            await shellCache.put('/', response.clone());
            event.waitUntil(precacheBundlesFromHtml(html));
          }
          return response;
        });

        if (cachedShell) {
          // Keep updating shell cache in the background even if the timeout wins.
          event.waitUntil(networkPromise.catch(() => {}));
          let timeoutId;
          const timeoutPromise = new Promise((resolve) => {
            timeoutId = setTimeout(() => resolve(null), NAV_NETWORK_TIMEOUT_MS);
          });
          try {
            const winner = await Promise.race([
              networkPromise.catch(() => null),
              timeoutPromise,
            ]);
            return winner || cachedShell;
          } finally {
            clearTimeout(timeoutId);
          }
        }

        try {
          return await networkPromise;
        } catch {
          return new Response('Offline', { status: 503, statusText: 'Offline' });
        }
      })()
    );
    return;
  }

  if (url.pathname === '/manifest.webmanifest') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(SHELL_CACHE);
        const cached = await cache.match(request);
        const networkPromise = fetch(request)
          .then(async (response) => {
            if (response && response.ok && response.type === 'basic') {
              await cache.put(request, response.clone());
            }
            return response;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        return (await networkPromise) || new Response('', { status: 504, statusText: 'Offline' });
      })()
    );
    return;
  }

  if (isImmutableAsset(url.pathname)) {
    event.respondWith(
      cacheFirst(request, IMMUTABLE_CACHE, MAX_IMMUTABLE_ENTRIES, () => {
        immutablePutCounter += 1;
        return immutablePutCounter % 15 === 0;
      })
    );
    return;
  }

  if (isArtworkAsset(url.pathname)) {
    event.respondWith(
      cacheFirst(request, ASSET_CACHE, MAX_ASSET_ENTRIES, () => {
        assetPutCounter += 1;
        return assetPutCounter % 40 === 0;
      })
    );
  }
});
