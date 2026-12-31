const CACHE_NAME = "ftbchess-offline-v6";
const CACHE_PREFIX = "ftbchess-offline-";
const ENGINE_FILES = [
  "./stockfish/stockfish-19-lite-single.js",
  "./stockfish/stockfish-19-lite-single.wasm"
];
const CORE_FILES = [
  "./",
  "./index.html",
  "./site.webmanifest",
  "./favicon.svg",
  ...ENGINE_FILES
];

async function cacheUrl(cache, url) {
  try {
    const response = await fetch(url, { cache: "reload" });
    if (response.ok && response.type !== "opaque") {
      await cache.put(url, response.clone());
      return response;
    }
  } catch {
    // If offline, the resource may still be available in a previous cache.
  }
  return null;
}

async function copyPreviousCache(cache, url, previousNames) {
  for (const name of previousNames) {
    try {
      const previous = await caches.open(name);
      const response = await previous.match(url);
      if (response) {
        await cache.put(url, response.clone());
        return response;
      }
    } catch {
      // Continue checking older caches.
    }
  }
  return null;
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const previousNames = (await caches.keys()).filter(name =>
      name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME
    );
    const shellUrl = new URL("./", self.registration.scope);
    const shell = await cacheUrl(cache, shellUrl) ||
      await copyPreviousCache(cache, shellUrl, previousNames);
    const html = shell ? await shell.clone().text().catch(() => "") : "";

    // Cache the exact fingerprinted JS/CSS files referenced by the deployed HTML.
    const bundlePaths = [...html.matchAll(/(?:src|href)=["']([^"']+\\.(?:js|css))(?:\\?[^"']*)?["']/gi)]
      .map(match => new URL(match[1], shellUrl));

    const urls = [...new Set([
      ...CORE_FILES.map(path => new URL(path, self.registration.scope).href),
      ...bundlePaths.map(url => url.href)
    ])];

    await Promise.all(urls.map(async value => {
      const url = new URL(value);
      const downloaded = await cacheUrl(cache, url);
      if (!downloaded) await copyPreviousCache(cache, url, previousNames);
    }));

    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const engineReady = (await Promise.all(
      ENGINE_FILES.map(path => cache.match(new URL(path, self.registration.scope)))
    )).every(Boolean);

    // Never delete a previously working offline engine until the replacement
    // cache contains both Stockfish files.
    if (engineReady) {
      const keys = await caches.keys();
      await Promise.all(keys
        .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
        .map(key => caches.delete(key)));
    }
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

  const isAppAsset = /\\.(?:js|css|wasm|svg|webmanifest|woff2?)$/i.test(url.pathname) ||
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
