// Network first, so every load gets the newest game; the cache is only the offline copy, refreshed on each fetch.
// Regression: this used to be cache-first, and installed copies kept old files whenever CACHE wasn't bumped.
const CACHE = "zoomies-v13";
const FILES = ["./", "index.html", "privacy.html", "app.js", "sim.js", "draw.js", "fx.js", "net.js", "audio.js", "tracks.js", "paint.js", "rewards.js", "outfits.js", "icons.js", "loading.js", "maps/index.js", "maps/paris.js", "maps/mumbai.js", "maps/tokyo.js", "maps/newyork.js", "maps/london.js", "maps/cairo.js", "maps/rio.js", "maps/istanbul.js", "maps/sydney.js", "maps/sanfrancisco.js", "maps/venice.js", "maps/reykjavik.js", "maps/mexicocity.js", "maps/capetown.js", "maps/amsterdam.js", "maps/beijing.js", "manifest.json", "nap.png", "icon-96.png", "icon-180.png", "icon-512.png", "icon-maskable-512.png"];

self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) =>
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("zoomies-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
);
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || e.request.url.endsWith("/version.json")) return; // app.js asks the site itself for its version
  e.respondWith(
    fetch(e.request, { cache: "no-cache" }) // revalidate with the server, past the browser's own HTTP cache
      .then((res) => {
        if (res.ok && new URL(e.request.url).origin === location.origin) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || Response.error())),
  );
});
