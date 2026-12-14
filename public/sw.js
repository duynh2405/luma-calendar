// Luma Calendar service worker: the app shell opens offline.
// Data lives in IndexedDB, not here. Supabase/API requests are never cached.
// scripts/finish-web.mjs fills in BUILD and ASSETS after `expo export`.
const BUILD = 'dev';
const ASSETS = [];
const PREFIX = 'luma-shell-';
const CACHE = PREFIX + BUILD;
const NAV_TIMEOUT_MS = 4000;

// No skipWaiting: an open page keeps its own version's files until it is closed.
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', '/manifest.webmanifest', '/icon-192.png', ...ASSETS])));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/** Every route is the same page. It is stored under '/' so a sign-in code in the URL is never kept. */
async function page(req) {
  const cache = await caches.open(CACHE);
  const online = fetch(req).then(async (res) => {
    if (res.ok) await cache.put('/', res.clone());
    return res;
  });
  const slow = new Promise((resolve) => setTimeout(resolve, NAV_TIMEOUT_MS)).then(() => cache.match('/'));
  try {
    return (await Promise.race([online, slow])) || (await online);
  } catch {
    return (await cache.match('/')) || Response.error();
  }
}

/** Built files have a content hash in their name, so a cached copy never goes stale. */
async function asset(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  // A host may answer a missing file with index.html; do not store that as a script or font.
  if (res.ok && !(res.headers.get('content-type') || '').includes('text/html')) await cache.put(req, res.clone());
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    if (!url.pathname.endsWith('.html')) e.respondWith(page(req)); // privacy.html etc. go straight to the network
  } else if (url.pathname.startsWith('/_expo/static/') || url.pathname.startsWith('/assets/')) {
    e.respondWith(asset(req));
  } else {
    e.respondWith(fetch(req).catch(async () => (await caches.match(req)) || Response.error()));
  }
});

// Web Push: the server sends { title, body, tag }. Browsers require every push to show a notification.
self.addEventListener('push', (e) => {
  let d = {};
  try {
    d = e.data.json();
  } catch {
    // fall through to the generic text
  }
  e.waitUntil(
    self.registration.showNotification(d.title || 'Luma Calendar', { body: d.body || '', tag: d.tag || 'luma', icon: '/icon-192.png' }),
  );
});

// Reminders are shown through the worker (iOS has no `new Notification()`); a tap opens the app.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((open) => (open[0] ? open[0].focus() : self.clients.openWindow('/'))),
  );
});
