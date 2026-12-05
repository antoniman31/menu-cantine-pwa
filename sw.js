// Réseau d'abord, cache en secours.
// Deux caches : la coque de l'appli (versionnée par CACHE) et les données de la mairie (menus, plats, denrées),
// gardées à part pour survivre aux mises à jour de l'appli et bornées à MAX_DONNEES réponses.
const CACHE = 'cantine-v44';
const DONNEES = 'cantine-donnees';
// Plafond de sécurité, jamais atteint avec les durées de Réglages (la page supprime par date) : il ne sert qu'à l'option « Illimité ».
// Une semaine consultée = 3 réponses (menus, plats, denrées) : 2000 réponses font environ 660 semaines pour un seul public (estimation).
// (Il valait 12 jusqu'ici : le cache ne gardait que ~4 semaines, quelle que soit la durée choisie.)
const MAX_DONNEES = 2000;
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png',
  'logo/am31-masque-contour.png', 'logo/am31-masque-remplissage.png', 'logo/am31-masque-reflets.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== DONNEES).map(k => caches.delete(k)))));
  self.clients.claim();
});

// Copie de la réponse avec l'heure d'enregistrement : servie hors ligne, elle permet à l'appli de dire de quand date le menu.
// r doit être une copie faite avant de rendre la réponse à la page (sinon son corps est déjà lu).
async function garder(req, r) {
  const c = await caches.open(DONNEES);
  const copie = new Response(await r.blob(), {
    status: r.status,
    headers: { 'content-type': r.headers.get('content-type') || 'application/json', 'x-sauve-le': new Date().toISOString() }
  });
  await c.delete(req);           // supprimer puis remettre : la réponse passe en fin de liste (la plus récente)
  await c.put(req, copie);
  const cles = await c.keys();   // dans l'ordre d'ajout : on retire les plus anciennes
  await Promise.all(cles.slice(0, Math.max(0, cles.length - MAX_DONNEES)).map(k => c.delete(k)));
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const coque = url.origin === self.location.origin;
  const donnees = url.hostname === 'data.toulouse-metropole.fr' && url.pathname.endsWith('/exports/json');
  if (!coque && !donnees) return; // le reste passe par le réseau seul
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) {
        if (donnees) e.waitUntil(garder(e.request, r.clone()));
        // coque : clé sans paramètres, pour ne pas empiler une copie par variante d'URL
        else { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(url.origin + url.pathname, copy))); }
      }
      return r;
    }).catch(async () => (await caches.match(e.request, { cacheName: donnees ? DONNEES : CACHE, ignoreSearch: !donnees })) || Response.error())
  );
});
