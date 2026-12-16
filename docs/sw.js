// עובד ברקע: שומר את קבצי האפליקציה כדי שתעבוד גם בלי אינטרנט
const CACHE = 'yedaonim-v1';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'manifest.json', 'data/gen.js', 'data/q_israel.js', 'data/q_arts.js', 'data/q_world.js', 'data/q_misc.js', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// קודם מהרשת (כדי לקבל עדכונים), ואם אין רשת — מהמטמון
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && new URL(e.request.url).origin === location.origin) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
