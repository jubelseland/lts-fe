const CACHE_NAME = "bbfc-pwa-v11";
const MEDIA_CACHE = "bbfc-media-v11";
const PRECACHE_URLS = [
  "/offline",
  "/manifest.webmanifest",
  "/favicon.png",
  "/favicon-32x32.png",
  "/icon-192x192.png",
  "/icon-512x512.png",
  "/apple-touch-icon.png",
  "/pdf.worker.min.mjs",
  "/sounds/notifikasi.wav",
];

function isStaticAsset(url) {
  return /\.(png|jpe?g|webp|gif|svg|ico|avif|pdf|docx?|mjs|woff2?|wav|mp3|ogg)$/i.test(url.pathname);
}

function stableMediaKey(requestUrl) {
  const url = new URL(requestUrl);
  const remote = url.searchParams.get("url") || "";
  const path = url.searchParams.get("path") || "";

  try {
    if (remote) {
      const inner = new URL(remote);
      const objectPath = `${inner.origin}${inner.pathname}`;
      return `${url.origin}/api/pwa-media?key=${encodeURIComponent(objectPath)}`;
    }
  } catch {
    // fall through
  }

  if (path) {
    return `${url.origin}/api/pwa-media?path=${encodeURIComponent(path.replace(/^\/+/, ""))}`;
  }

  return requestUrl;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(async (cache) => {
        const core = PRECACHE_URLS.filter((item) => item !== "/pdf.worker.min.mjs");
        await cache.addAll(core);
        await cache.add("/pdf.worker.min.mjs").catch(() => undefined);
      })
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME && key !== MEDIA_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/_next/")) return;
  if (url.pathname.includes("__nextjs")) return;

  if (url.pathname === "/pdf.worker.min.mjs") {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  if (url.pathname === "/api/pwa-media") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(MEDIA_CACHE);
        const key = stableMediaKey(request.url);
        const cached = await cache.match(key);
        const refresh = fetch(request)
          .then(async (response) => {
            if (response.ok) await cache.put(key, response.clone());
            return response;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(refresh);
          return cached;
        }

        const fresh = await refresh;
        if (fresh) return fresh;
        return new Response(null, { status: 503 });
      })()
    );
    return;
  }

  if (url.pathname.startsWith("/api/")) return;
  if (request.destination === "image" || isStaticAsset(url)) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const offlineCached = await caches.match("/offline");
        if (offlineCached) return offlineCached;
        const rootCached = await caches.match("/");
        if (rootCached) return rootCached;
        return new Response("Koneksi terputus. Buka kembali saat online.", {
          status: 503,
          statusText: "Service Unavailable",
          headers: { "Content-Type": "text/html; charset=utf-8" },
        });
      })
    );
    return;
  }

  event.respondWith(
    (async () => {
      try {
        return await fetch(request);
      } catch {
        const cached = await caches.match(request);
        if (cached) return cached;
        return new Response("Offline", {
          status: 503,
          statusText: "Service Unavailable",
        });
      }
    })()
  );
});
