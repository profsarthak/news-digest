// Minimal offline-capable service worker for NewsDigest.
// - App shell + static assets: cache-first.
// - Navigations & digest data: network-first, falling back to cache so a
//   previously-read list still opens on a flaky connection.
const CACHE = "newsdigest-v2";
const APP_SHELL = ["/", "/today"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(APP_SHELL)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // don't touch cross-origin

  const isNavigation =
    req.mode === "navigate" || url.pathname.startsWith("/api/digest");

  if (isNavigation) {
    // Network-first: fresh when online, cached when not.
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches
            .match(req)
            .then((r) => r || caches.match(url.pathname.startsWith("/today") ? "/today" : "/")),
        ),
    );
    return;
  }

  // Static assets: cache-first.
  event.respondWith(
    caches.match(req).then(
      (cached) =>
        cached ||
        fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        }),
    ),
  );
});
