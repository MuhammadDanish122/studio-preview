/* Relay service worker: caches ONLY the static app shell (the app's own files) so it can open as an installed app.
   It never caches drafts, user text or keys: drafts live in page memory and are never sent through the network,
   and this worker ignores everything that is not on the fixed list below. No localStorage / IndexedDB is used. */
var CACHE = 'relay-shell-v7';
var SHELL = [
  './', 'index.html', 'styles.css', 'data.js', 'secure.js', 'app.js', 'work-data.js', 'work-engine.js', 'work.js', 'work-screens.js', 'work.css', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'
];
var ALLOWED = SHELL.map(function (p) { return new URL(p, self.registration.scope).href; });

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var url = new URL(r.url);
  var key = url.origin + url.pathname;           /* ignore query strings and anything else */
  if (ALLOWED.indexOf(key) < 0) return;          /* not part of the shell: leave it to the network, never cache */
  e.respondWith(
    fetch(r).then(function (res) {                /* network first so updates arrive; cache is the offline fallback */
      if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(key, copy); }); }
      return res;
    }).catch(function () { return caches.match(key).then(function (m) { return m || (r.mode === 'navigate' ? caches.match(new URL('index.html', self.registration.scope).href) : undefined); }); })
  );
});
