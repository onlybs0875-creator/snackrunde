// Erst das Netz, sonst die letzte gespeicherte Fassung. So startet die App auch ohne Internet.
const LAGER = 'snackrunde', DATEIEN = ['./', 'uebersicht.html', 'stil.css', 'gemeinsam.js', 'sortiment.js', 'freunde.js', 'uebersicht.js', 'freunde.webmanifest', 'uebersicht.webmanifest', 'edeka.json', 'penny.json', 'aldi.json', 'icon-180.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(LAGER).then(c => c.addAll(DATEIEN))); });
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const lager = await caches.open(LAGER);
    try { const r = await fetch(e.request); if (r.ok) await lager.put(e.request, r.clone()); return r; }
    catch (f) { return await lager.match(e.request, { ignoreSearch: true, ignoreVary: true }) || Response.error(); }
  })());
});
