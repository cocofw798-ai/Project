/*
 * Pawprint service worker: makes the installed app open and keep working offline.
 *
 * - Build assets (/_next/static, hashed), the Python runtime and the cats' voice clips are
 *   cached on first use.
 * - Pages are fetched from the network first; the last copy of each page you opened
 *   is kept, so it still loads offline. Pages never opened show /offline.html.
 * - "Save lessons for offline" in Settings sends the list of every lesson, trail
 *   stop and subject page; each is stored with the scripts and styles it needs.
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
    // ignoreVary: pages saved ahead of time were fetched without the browser's navigation headers.
    return (await cache.match(request, { ignoreVary: true })) || (await cache.match("/offline.html")) || Response.error();
  }
}

/* Saving pages ahead of time, for studying without a connection. */
const ASSET = /\/_next\/static\/[^"'\\\s)]+/g;

async function savePage(cache, url, seenAssets) {
  const res = await fetch(url, { credentials: "same-origin", cache: "no-cache" });
  if (!cacheable(res)) throw new Error(`${url}: ${res.status}`);
  const html = await res.clone().text();
  await cache.put(url, res);
  for (const asset of html.match(ASSET) ?? []) {
    if (seenAssets.has(asset)) continue;
    seenAssets.add(asset);
    if (await cache.match(asset)) continue;
    const a = await fetch(asset).catch(() => null);
    if (cacheable(a)) await cache.put(asset, a);
  }
}

async function saveForOffline(urls, reply) {
  const cache = await caches.open(VERSION);
  const seenAssets = new Set();
  let done = 0, failed = 0;
  const queue = [...urls];
  const worker = async () => {
    for (let url = queue.shift(); url; url = queue.shift()) {
      try { await savePage(cache, url, seenAssets); } catch { failed++; }
      done++;
      if (done % 5 === 0 || done === urls.length) reply({ type: "offline-progress", done, total: urls.length });
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  reply({ type: "offline-done", saved: done - failed, failed, total: urls.length });
}

self.addEventListener("message", (event) => {
  const msg = event.data;
  if (msg?.type !== "save-offline" || !Array.isArray(msg.urls)) return;
  const port = event.ports[0];
  const urls = msg.urls.filter((u) => typeof u === "string" && u.startsWith("/") && !u.startsWith("//")).slice(0, 1000);
  event.waitUntil(saveForOffline(urls, (m) => port?.postMessage(m)));
});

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

/* Cat notifications: the server sends { title, body, url }; tapping one opens Pawprint. */
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data && event.data.text() }; }
  const title = data.title || "Pawprint";
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || "Your cat is waiting for you.",
    icon: "/icons/icon-192.png",
    badge: "/icons/badge-96.png",
    tag: "pawprint-cat",
    renotify: true,
    data: { url: data.url || "/" },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).origin === self.location.origin) { await c.focus(); if ("navigate" in c) await c.navigate(url).catch(() => undefined); return; }
    }
    await self.clients.openWindow(url);
  })());
});
