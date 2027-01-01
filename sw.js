/* Daybook offline helper. Put this file next to index.html (same folder on GitHub).
   Opens at once from the copy kept on the device, and checks for a newer version in the background. When a newer one arrives, the app says so and offers to reload. */
const CACHE = 'daybook-offline';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
const stamp = (r) => r.headers.get('etag') || r.headers.get('last-modified') || r.headers.get('content-length') || '';
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/sw.js')) return;
  const key = r.mode === 'navigate' ? u.pathname : r;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), kept = await cache.match(key, { ignoreSearch: true });
    const fresh = fetch(r, { cache: 'no-cache' }).then(async (res) => {
      if (res.ok) {
        const changed = kept && stamp(kept) !== stamp(res);
        await cache.put(key, res.clone());
        if (changed) (await self.clients.matchAll()).forEach((c) => c.postMessage('daybook-updated'));
      }
      return res;
    });
    if (kept) { e.waitUntil(fresh.catch(() => {})); return kept; }   // open now, update behind the scenes
    try { return await fresh; } catch { return (r.mode === 'navigate' && (await cache.match(u.pathname.replace(/[^/]*$/, '')))) || Response.error(); }
  })());
});
