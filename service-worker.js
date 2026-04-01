/* ============================================================
   SmartBell Pro — Service Worker
   Caches all app files for offline use
   ============================================================ */

const CACHE_NAME = "smartbell-v1";
const ASSETS = [
  "./index.html",
  "./manifest.json",
  "./icons/icon-72.png",
  "./icons/icon-96.png",
  "./icons/icon-128.png",
  "./icons/icon-144.png",
  "./icons/icon-152.png",
  "./icons/icon-192.png",
  "./icons/icon-384.png",
  "./icons/icon-512.png"
];

/* Install — cache all assets */
self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
});

/* Activate — delete old caches */
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

/* Fetch — serve from cache, fallback to network */
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);

  /* Always go to network for ESP32 local calls (192.168.x.x) */
  if (url.hostname.startsWith("192.168.") || url.hostname === "localhost") {
    event.respondWith(fetch(event.request).catch(() =>
      new Response(JSON.stringify({ error: "ESP32 unreachable" }), {
        headers: { "Content-Type": "application/json" }
      })
    ));
    return;
  }

  /* Cache-first for app assets */
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        if (response && response.status === 200 && response.type === "basic") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
