// Minimal offline-capable service worker for NewsDigest.
// - Build files: cache-first. Their names change whenever their content does.
// - Everything else: network-first, falling back to cache so a previously-read
//   list still opens on a flaky connection. That includes the page data Next.js
//   fetches when a link is tapped: serving it cache-first froze the lists.
const CACHE = "newsdigest-v3";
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

  const save = (res) => {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
    return res;
  };

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(caches.match(req).then((cached) => cached || fetch(req).then(save)));
    return;
  }

  event.respondWith(
    fetch(req)
      .then(save)
      .catch(async () => {
        const cached = await caches.match(req);
        if (cached) return cached;
        // Only a full page load may be answered with another page. Anything else
        // fails, and Next.js then retries it as a full page load.
        const page =
          req.mode === "navigate" &&
          (await caches.match(url.pathname.startsWith("/today") ? "/today" : "/"));
        return page || Response.error();
      }),
  );
});
