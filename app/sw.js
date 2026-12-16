/* EdgeCare offline cache.
 * First visit: saves the whole app on the phone.
 * After that the app opens and reloads with Wi-Fi and mobile data off.
 * Online, it still shows the saved copy at once and quietly fetches the newest one for next time.
 * The Lyzr call (/api/) is never cached: offline, the app falls back to its own on-device explanation. */
var CACHE = "edgecare-v2026-12-16b";
var FILES = [
  "./",
  "index.html",
  "styles.css",
  "data.js",
  "logic.js",
  "learn.js",
  "agent.js",
  "recordings.js",
  "i18n.js",
  "i18n-extra.js",
  "i18n-live.js",
  "i18n-rupee.js",
  "live.js",
  "assist.js",
  "app.js",
  "live-ui.js"
];

self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) { return cache.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.indexOf("/api/") === 0) return;
  var key = req.mode === "navigate" ? "index.html" : req;
  event.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(key, { ignoreSearch: true }).then(function (hit) {
      var fresh = fetch(req).then(function (res) {
        if (res && res.ok) cache.put(key, res.clone());
        return res;
      }).catch(function () { return hit; });
      if (hit) { event.waitUntil(fresh.catch(function () {})); return hit; }
      return fresh;
    });
  }));
});
