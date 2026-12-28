// Always tries the newest version first. The saved copy is only used offline.
const VERSION = '1.20.2', PREFIX = 'green-thumb-butler', CACHE = PREFIX + '-' + VERSION, FONTS = PREFIX + '-fonts';
const FILES = ['manifest.webmanifest?v=' + VERSION, 'icon-180.png?v=' + VERSION, 'icon-512.png?v=' + VERSION];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
    await c.put('./', await fetch('./?v=' + VERSION, { cache: 'reload' }));
  }));
});
self.addEventListener('activate', e => e.waitUntil((async () => {
  // Remove this app's older copies only. Other apps can share this web address.
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE && k !== FONTS) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request, url = r.url;
  if (r.method !== 'GET') return;
  if (/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url)) { // keep the fonts for offline use
    e.respondWith(caches.open(FONTS).then(c => c.match(r).then(hit => hit || fetch(r).then(x => { if (x.ok) c.put(r, x.clone()); return x; }))));
    return;
  }
  if (!url.startsWith(self.registration.scope) || url.includes('version.json')) return;
  const key = r.mode === 'navigate' ? './' : r;
  e.respondWith(fetch(url, { cache: 'no-cache' }).then(x => {
    if (x.ok) { const copy = x.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); }
    return x;
  }).catch(() => caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true })).then(x => x || Response.error())));
});
