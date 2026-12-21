/* Offline support for the hosted version.
   App files: network first, so updates arrive. Database engine and fonts: cache first. */
const CACHE = 'sql-ascent-9';
const FILES = ['./', 'index.html', 'style.css', 'theme.css', 'mobile.css', 'content.js', 'tsql.js', 'engine.js', 'art.js', 'viz.js', 'hairline.js', 'figures.js', 'screens.js', 'app.js', 'mobile.js', 'touch.png', 'icon.png', 'iconsmall.png', 'icon.svg', 'manifest.json'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const own = new URL(e.request.url).origin === location.origin;
  const load = () => fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  });
  e.respondWith(own ? load().catch(() => caches.match(e.request)) : caches.match(e.request).then(hit => hit || load()));
});
