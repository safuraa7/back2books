// Offline lesson caching service worker. Caches app shell + seeded content for
// low-bandwidth / offline use. Never caches API mutations or private data.
const CACHE = "ssc-v1";
const SHELL = ["/", "/learn", "/foundation-school", "/revision", "/teacher", "/my-60-day"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  // Only handle same-origin GET; never cache API writes or private API data.
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  e.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request).then((res) => {
        if (res && res.status === 200) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {}); }
        return res;
      }).catch(() => cached || caches.match("/"));
      return cached || network;
    })
  );
});
