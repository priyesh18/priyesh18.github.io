// Cache-first so the game works fully offline. Bump CACHE whenever any file changes, or installed copies keep the old version.
const CACHE = "betterrun-v12";
const FILES = ["./", "index.html", "app.js", "sim.js", "draw.js", "fx.js", "net.js", "audio.js", "tracks.js", "manifest.json", "icon-180.png", "icon-512.png"];

self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) =>
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("betterrun-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
);
self.addEventListener("fetch", (e) => e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request))));
