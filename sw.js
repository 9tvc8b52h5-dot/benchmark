const CACHE = 'benchmark-v14';
const CHART = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js';
const LOCAL = ['./', 'index.html', 'manifest.json', 'icon.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // 'reload' salta la cache HTTP del browser: GitHub Pages la tiene valida 10 minuti e darebbe file vecchi
    await cache.addAll(LOCAL.map(url => new Request(url, { cache: 'reload' })));
    try { const r = await fetch(CHART); if (r.ok) await cache.put(CHART, r); } catch (err) {}
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Risponde subito dalla copia salvata e intanto aggiorna la copia in background
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const sameOrigin = new URL(e.request.url).origin === location.origin;
  // 'no-cache': chiede sempre al server se il file è cambiato
  const net = (sameOrigin ? fetch(e.request.url, { cache: 'no-cache' }) : fetch(e.request)).then(async r => {
    if (r.ok && sameOrigin) {
      try { await (await caches.open(CACHE)).put(e.request, r.clone()); } catch (err) {}
    }
    return r;
  }).catch(() => null);
  e.waitUntil(net);
  e.respondWith((async () => {
    const hit = await (await caches.open(CACHE)).match(e.request, { ignoreSearch: true });
    return hit || (await net) || Response.error();
  })());
});
