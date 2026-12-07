/*
 * Pawprint service worker: makes the installed app open and keep working offline.
 *
 * - Build assets (/_next/static, hashed), the Python runtime and the cats' voice clips are
 *   cached on first use.
 * - Pages are fetched from the network first; the last copy of each page you opened
 *   is kept, so it still loads offline. Pages never opened show /offline.html.
 * - Nothing under /api is cached. Progress lives in the browser's own storage, not here.
 */
const VERSION = "pawprint-v1";
const PRECACHE = ["/", "/path", "/offline.html", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) =>
      Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => undefined))),
    ),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const cacheable = (res) => res && res.ok && res.type === "basic";

async function cacheFirst(request) {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (cacheable(res)) cache.put(request, res.clone());
  return res;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(request);
  const fresh = fetch(request)
    .then((res) => { if (cacheable(res)) cache.put(request, res.clone()); return res; })
    .catch(() => hit);
  return hit || fresh;
}

async function page(request) {
  const cache = await caches.open(VERSION);
  try {
    const res = await fetch(request);
    if (cacheable(res)) cache.put(request, res.clone());
    return res;
  } catch {
    return (await cache.match(request)) || (await cache.match("/offline.html")) || Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (url.pathname.endsWith(".apk") || url.pathname.startsWith("/.well-known/")) return; // downloads are never cached
  if (request.mode === "navigate") return event.respondWith(page(request));
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/pyodide/") || url.pathname.startsWith("/voices/")) return event.respondWith(cacheFirst(request));
  if (url.pathname.startsWith("/workers/") || url.pathname.startsWith("/icons/") || url.pathname === "/manifest.webmanifest" || url.pathname === "/favicon.ico") {
    return event.respondWith(staleWhileRevalidate(request));
  }
  // Everything else (including the app's own data requests) goes to the network as usual.
});
