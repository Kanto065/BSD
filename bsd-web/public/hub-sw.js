// BayConnect hub worker (bayconnect.uk only, registered by components/hub/HubOffline.tsx). Separate from the Pass
// worker public/sw.js: that one is registered on card.bsd.wales, and a worker belongs to its own origin, so the two
// never see each other's pages or caches.
// Client doc 6 / 7.3: Emergency SOS, the 30-Day Guide, the travel cheat-sheet and timetables open offline. Pages are
// network first (always current when online) and fall back to the saved copy, then to /offline. Personal pages are
// never stored. Queued submits are sent by outbox-sw.js (Background Sync).
self.HUB_SW = true;
importScripts("/outbox-sw.js");

const CACHE = "bc-hub-v2";
const PRECACHE = ["/offline", "/", "/portal/newcomers", "/portal/checklist", "/travel/cheat-sheet", "/travel", "/care", "/care/wellbeing", "/care/warm-hubs", "/care/request"];
const PRIVATE = ["/me", "/verify", "/search", "/care/status", "/events/manage", "/housing/sublet-consent"];
const isPrivate = (p) => PRIVATE.some((x) => p === x || p.startsWith(x + "/"));

// Caches a page and the build files it loads, so it renders (and the SOS dialog opens) without signal.
async function savePage(cache, path) {
  const res = await fetch(path, { credentials: "same-origin" });
  if (!res.ok) throw new Error(path);
  const html = await res.clone().text();
  await cache.put(path, res);
  const assets = [...new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) || [])];
  await Promise.all(assets.map((a) => cache.match(a).then((hit) => hit || cache.add(a).catch(() => undefined))));
}

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
      await savePage(c, "/offline"); // must work, or the worker does not install
      await Promise.all(PRECACHE.slice(1).map((p) => savePage(c, p).catch(() => undefined)));
      await self.skipWaiting();
    })
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("bc-hub-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/pwa-icon/")) {
    // Build files never change under the same name: cache first.
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          })
      )
    );
  } else if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && !isPrivate(url.pathname) && !url.search) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(url.pathname, copy));
          }
          return res;
        })
        .catch(() => caches.match(url.pathname).then((hit) => hit || caches.match("/offline")))
    );
  }
});
