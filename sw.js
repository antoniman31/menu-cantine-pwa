// Réseau d'abord, cache en secours. On ne garde que la coque (SHELL) et la dernière réponse des menus, sous une clé fixe :
// avant, chaque GET (jeux plats et denrées compris) s'empilait sans limite.
const CLE_MENUS = 'dernier-menu';
const CACHE = 'cantine-v8';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png',
  'logo/am31-masque-contour.png', 'logo/am31-masque-remplissage.png', 'logo/am31-masque-reflets.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const coque = url.origin === self.location.origin;
  const menus = url.pathname.endsWith('/datasets/menus/records');
  if (!coque && !menus) return; // le reste passe par le réseau seul
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(menus ? CLE_MENUS : e.request, copy));
      }
      return r;
    }).catch(() => caches.match(menus ? CLE_MENUS : e.request))
  );
});
