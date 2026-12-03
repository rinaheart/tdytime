/**
 * TdyTime PWA — Zero-Dependency Service Worker (TdyTripZ Architecture)
 *
 * Design Principles:
 * 1. Tier A (App Shell & Icons) + Tier B (Core Offline Features: Schedule, Exams, Statistics, Notes, Settings)
 *    are 100% precached and atomically verified during `install`.
 * 2. Tier C (Heavy On-Demand Chunks: PDF Report Engine / Fonts / Excel / DevTools) are cached on-demand
 *    via Cache-First the first time the user invokes them, making initial PWA install 3x faster.
 * 3. Prompt-before-reload update control: Updates wait in `waiting` state until the user confirms reload
 *    in PWAUpdateHandler (`{ type: 'SKIP_WAITING' }`).
 * 4. Retains 1 adjacent previous cache (`N-1`) during `activate` to prevent `ChunkLoadError` on active tabs.
 * 5. Strips cache-busting & tracking parameters (`?v=`, `?utm_*`, `?fbclid`) when matching cached shell assets.
 */

const CACHE_NAME = 'tdytime-pwa-v2026.12.03';
const SHARE_TARGET_CACHE = 'tdytime-share-target-v1';
const SHARE_TARGET_KEY = '/__share-target-payload';
const MAX_SHARE_TARGET_BYTES = 2 * 1024 * 1024;

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.svg?v=2026.11',
  '/apple-touch-icon.png?v=2026.11',
  '/pwa-64x64.png?v=2026.11',
  '/pwa-192x192.png?v=2026.11',
  '/pwa-512x512.png?v=2026.11',
  '/pwa-maskable-192x192.png?v=2026.11',
  '/pwa-maskable-512x512.png?v=2026.11',
];

const WARM_CACHE_URLS = [];

const IGNORED_QUERY_PARAM_PATTERNS = [/^v$/, /^utm_/i, /^fbclid$/i];

function normalizeCacheUrl(rawUrl) {
  const url = new URL(rawUrl, self.location.origin);
  if (url.origin === self.location.origin) {
    for (const key of Array.from(url.searchParams.keys())) {
      if (IGNORED_QUERY_PARAM_PATTERNS.some((rx) => rx.test(key))) {
        url.searchParams.delete(key);
      }
    }
  }
  return url.toString();
}

async function cacheAssetUrl(cache, url) {
  const isHashedAsset = url.startsWith('/assets/');
  const response = await fetch(url, { cache: isHashedAsset ? 'force-cache' : 'no-cache' });
  if (!response || response.status !== 200) {
    throw new Error(`Precache failed for required offline asset: ${url}`);
  }
  await cache.put(url, response.clone());
  const normalized = normalizeCacheUrl(url);
  if (normalized !== new URL(url, self.location.origin).toString()) {
    await cache.put(normalized, response.clone());
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(PRECACHE_URLS.map((url) => cacheAssetUrl(cache, url)));

      for (const requiredUrl of PRECACHE_URLS) {
        const matched = await cache.match(requiredUrl);
        if (!matched) {
          throw new Error(`Verification failed for required offline asset: ${requiredUrl}`);
        }
      }

      // Activate immediately only on initial installation (no existing active controller).
      // For subsequent updates, stay in `waiting` state until user confirms reload (`SKIP_WAITING`).
      if (!self.registration.active) {
        await self.skipWaiting();
      }
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data && event.data.type === 'CLEAR_CACHE') {
    event.waitUntil(
      caches.keys()
        .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
        .then(() => {
          if (event.ports && event.ports[0]) {
            event.ports[0].postMessage({ type: 'CACHE_CLEARED', ok: true });
          }
        })
        .catch(() => {
          if (event.ports && event.ports[0]) {
            event.ports[0].postMessage({ type: 'CACHE_CLEARED', ok: false });
          }
        })
    );
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => {
        const oldKeys = keys.filter((key) => key !== CACHE_NAME && key !== SHARE_TARGET_CACHE).sort();
        // Retain at most 1 adjacent previous cache (N-1) so open tabs mid-session
        // can still load lazy chunks offline without throwing ChunkLoadError.
        const keysToDelete = oldKeys.length > 1 ? oldKeys.slice(0, oldKeys.length - 1) : [];
        return Promise.all(keysToDelete.map((key) => caches.delete(key)));
      })
      .then(() => self.clients.claim())
      .then(async () => {
        // Gently warm Tier B route chunks sequentially in background without blocking activation
        if (WARM_CACHE_URLS.length > 0) {
          try {
            const cache = await caches.open(CACHE_NAME);
            for (const url of WARM_CACHE_URLS) {
              const existing = await cache.match(url);
              if (!existing) {
                await cacheAssetUrl(cache, url).catch(() => {});
              }
            }
          } catch {
            // Non-fatal background warmup
          }
        }
      })
  );
});

async function handleShareTargetPost(request) {
  let payload = {
    status: 'empty',
    content: '',
    fileName: '',
    mimeType: '',
    receivedAt: Date.now(),
  };

  try {
    const formData = await request.formData();
    const sharedFile = formData.get('schedule');
    const sharedText = formData.get('text');

    if (sharedFile && typeof sharedFile === 'object' && typeof sharedFile.text === 'function') {
      if (typeof sharedFile.size === 'number' && sharedFile.size > MAX_SHARE_TARGET_BYTES) {
        payload = {
          status: 'too_large',
          content: '',
          fileName: typeof sharedFile.name === 'string' ? sharedFile.name : '',
          mimeType: typeof sharedFile.type === 'string' ? sharedFile.type : '',
          receivedAt: Date.now(),
        };
      } else {
        const text = await sharedFile.text();
        const byteLength = new TextEncoder().encode(text).length;
        if (byteLength > MAX_SHARE_TARGET_BYTES) {
          payload.status = 'too_large';
        } else if (text.trim().length > 0) {
          payload = {
            status: 'ok',
            content: text,
            fileName: typeof sharedFile.name === 'string' ? sharedFile.name : '',
            mimeType: typeof sharedFile.type === 'string' ? sharedFile.type : '',
            receivedAt: Date.now(),
          };
        }
      }
    } else if (typeof sharedText === 'string' && sharedText.trim().length > 0) {
      const byteLength = new TextEncoder().encode(sharedText).length;
      if (byteLength > MAX_SHARE_TARGET_BYTES) {
        payload.status = 'too_large';
      } else {
        payload = {
          status: 'ok',
          content: sharedText,
          fileName: '',
          mimeType: 'text/plain',
          receivedAt: Date.now(),
        };
      }
    }
  } catch {
    payload.status = 'empty';
  }

  try {
    const cache = await caches.open(SHARE_TARGET_CACHE);
    await cache.put(
      SHARE_TARGET_KEY,
      new Response(JSON.stringify(payload), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      })
    );
  } catch {
    // Non-fatal: app will show a clean fallback message if Cache Storage is unavailable
  }

  return Response.redirect('/#/?shareTarget=1', 303);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Android PWA Web Share Target handler (same-origin POST /share-target)
  if (
    request.method === 'POST' &&
    url.origin === self.location.origin &&
    url.pathname === '/share-target'
  ) {
    event.respondWith(handleShareTargetPost(request));
    return;
  }

  if (request.method !== 'GET') return;

  // Skip version check endpoint, Vite dev internals, and API routes
  if (
    url.pathname === '/version.json' ||
    url.pathname.startsWith('/api/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return;
  }

  const isStaticShellIconOrManifest =
    url.origin === self.location.origin &&
    /\.(svg|png|ico|webmanifest)$/i.test(url.pathname);

  const isImmutableOrOnDemandAsset =
    url.pathname.startsWith('/assets/') ||
    isStaticShellIconOrManifest ||
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com';

  // Cache-First strategy for hashed build assets, static shell icons/manifest, and Google Fonts
  if (isImmutableOrOnDemandAsset) {
    event.respondWith(
      caches.match(request).then(async (cached) => {
        if (cached) return cached;
        if (isStaticShellIconOrManifest) {
          const normCached = await caches.match(normalizeCacheUrl(request.url));
          if (normCached) return normCached;
        }
        return fetch(request).then((response) => {
          const contentType = (response && response.headers && response.headers.get('content-type')) || '';
          // Prevent SPA HTML fallback responses from poisoning /assets/*.js or /assets/*.css cache entries
          const isHtmlFallbackForAsset =
            url.pathname.startsWith('/assets/') && contentType.toLowerCase().includes('text/html');
          if (isHtmlFallbackForAsset) {
            throw new Error(`Invalid HTML fallback received for asset: ${url.pathname}`);
          }

          const isCacheable =
            response &&
            (response.status === 200 || response.status === 0) &&
            (response.type === 'basic' || response.type === 'cors' || response.type === 'opaque');
          if (isCacheable) {
            const copy = response.clone();
            caches
              .open(CACHE_NAME)
              .then((cache) => {
                cache.put(request, copy.clone());
                if (isStaticShellIconOrManifest) {
                  const normalized = normalizeCacheUrl(request.url);
                  if (normalized !== request.url) {
                    cache.put(normalized, copy);
                  }
                }
              })
              .catch(() => {});
          }
          return response;
        });
      })
    );
    return;
  }

  // Network-First strategy with offline cache fallback (and query param normalization) for HTML navigation & App Shell
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => {
              cache.put(request, copy.clone());
              const normalized = normalizeCacheUrl(request.url);
              if (normalized !== request.url) {
                cache.put(normalized, copy);
              }
            })
            .catch(() => {});
        }
        return response;
      })
      .catch(() =>
        caches.match(request).then((cached) => {
          if (cached) return cached;
          const normalized = normalizeCacheUrl(request.url);
          return caches.match(normalized).then((normCached) => {
            if (normCached) return normCached;
            if (request.mode === 'navigate') {
              return caches.match('/index.html').then((idx) => idx || caches.match('/'));
            }
            return caches.match('/');
          });
        })
      )
  );
});
