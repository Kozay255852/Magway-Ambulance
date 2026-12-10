const CACHE = 'rmk-v2';
const SHELL = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const CACHE = 'rmk-v3';
const SHELL = ['./', './index.html', './staff.html', './manifest.webmanifest', './manifest-staff.webmanifest', './icon-192.png', './icon-512.png'];
const LIBS = [
  'https://cdn.tailwindcss.com',
  'https://fonts.googleapis.com/css2?family=Noto+Sans+Myanmar:wght@400;500;600;700;800&display=swap',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await Promise.all(SHELL.map(u => c.add(u).catch(() => {})));
    await Promise.all(LIBS.map(async u => { try { await c.put(u, await fetch(u, {mode:'no-cors'})); } catch (_) {} }));
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const NO_CACHE = /api\.telegram\.org|identitytoolkit|firebaseio\.com|firebasedatabase\.app|script\.google\.com|tile\.openstreetmap\.org/;
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || NO_CACHE.test(req.url)) return;
  const url = new URL(req.url);
  // App page: network first (so updates arrive), fall back to cache offline
  if (req.mode === 'navigate' || (url.origin === location.origin && /\/(index\.html|staff\.html)?$/.test(url.pathname))) {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(ch => ch.put(req, c)); return r; })
      .catch(() => caches.match(req).then(r => r || caches.match('./'))));
    return;
  }
  // Everything else (fonts, icons, libraries): cache first, refresh in background
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) { const c = r.clone(); caches.open(CACHE).then(ch => ch.put(req, c)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
