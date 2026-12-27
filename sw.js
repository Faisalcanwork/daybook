/* Daybook offline helper. Put this file next to index.html (same folder on GitHub).
   Network first: when you are online you always get the newest page, and a copy is kept. With no signal (or a very slow one) the kept copy opens. */
const CACHE = 'daybook-offline';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/sw.js')) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), r.mode === 'navigate' ? 4000 : 8000);
      const res = await fetch(r, { signal: ctl.signal, cache: 'no-cache' }); clearTimeout(timer);
      if (res.ok) cache.put(r.mode === 'navigate' ? u.pathname : r, res.clone());
      return res;
    } catch {
      return (await cache.match(r.mode === 'navigate' ? u.pathname : r, { ignoreSearch: true })) || (r.mode === 'navigate' && (await cache.match(u.pathname.replace(/[^/]*$/, '')))) || Response.error();
    }
  })());
});
