/* Service Worker — صيدلية السلطان */
const CACHE = 'sultan-mobile-v3';
const SHELL = ['./', './index.html', './app.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isIcon = /\.(png|webmanifest)$/.test(url.pathname);
  // الأيقونات والمانيفست: المحفوظ أولاً (ثابتة). كل ما عداها (html/js/data.json): الشبكة أولاً ليصل التحديث دائماً
  if (isIcon) {
    e.respondWith(caches.match(req).then(c => c || fetch(req).then(r => { const cc = r.clone(); if (r.ok) caches.open(CACHE).then(ca => ca.put(req, cc)); return r; })));
    return;
  }
  e.respondWith(
    fetch(req).then(r => { const c = r.clone(); if (r.ok) caches.open(CACHE).then(ca => ca.put(req, c)); return r; })
      .catch(() => caches.match(req).then(c => c || caches.match('./index.html')))
  );
});
