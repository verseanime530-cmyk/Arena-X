const CACHE='arena-x-v4-9-2-inline-mode-visuals';
const FILES=['./','./index.html','./styles.css','./battle-royale-banner.png','./mode-full-map.jpg','./mode-cs.jpg','./mode-lone-wolf.jpg','./app.js','./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request))));
