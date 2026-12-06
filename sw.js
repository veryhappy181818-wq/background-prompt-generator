// GK Nightmare Studio service worker
// v3: always asks the server for the newest file (no stale index.html), old caches deleted
const CACHE = "ns-v3";
const FILES = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(FILES)).catch(() => {})
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Firebase, CDN, Cloudflare Worker etc. go straight to the network
  if (url.origin !== self.location.origin) return;
  // Big video files: do not cache
  if (/\.mp4$/i.test(url.pathname)) return;

  e.respondWith(
    // cache: "no-cache" = always check with the server first (cheap 304 when unchanged)
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
