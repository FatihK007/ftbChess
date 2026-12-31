const CACHE_NAME = "ftbchess-offline-v3";
const CORE_FILES = [
  "./",
  "./index.html",
  "./site.webmanifest",
  "./favicon.svg",
  "./stockfish/stockfish-19-lite-single.js",
  "./stockfish/stockfish-19-lite-single.wasm"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(CORE_FILES.map(async path => {
      try {
        const url = new URL(path, self.registration.scope);
        const response = await fetch(url, { cache: "reload" });
        if (response.ok && response.type !== "opaque") await cache.put(url, response);
      } catch {
        // A missing optional asset must not prevent the app shell from installing.
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("ftbchess-offline-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes("/api/") || url.pathname.includes("/socket.io/")) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(new URL("./index.html", self.registration.scope), response.clone());
        }
        return response;
      } catch {
        return (await caches.match(new URL("./index.html", self.registration.scope))) ||
          (await caches.match(new URL("./", self.registration.scope)));
      }
    })());
    return;
  }

  const isAppAsset = /\.(?:js|css|wasm|svg|webmanifest|woff2?)$/i.test(url.pathname) ||
    url.pathname.includes("/stockfish/");
  if (!isAppAsset) return;

  event.respondWith((async () => {
    const cached = await caches.match(request);
    if (cached) {
      event.waitUntil(fetch(request).then(async response => {
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
      }).catch(() => {}));
      return cached;
    }
    try {
      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    } catch {
      return new Response("Bu içerik çevrimdışıyken önbellekte bulunamadı.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }
  })());
});
