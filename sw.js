/* SYX Africa : lecture hors connexion et ouverture rapide, même avec une connexion lente.
   Fonctionne une fois le site hébergé sur son propre domaine, en HTTPS.
   - La page s'affiche depuis le téléphone si le réseau ne répond pas vite (4 secondes), puis se met à jour.
   - Les contenus (data/) sont relus sur Internet en priorité ; la copie gardée sert si la connexion manque ou traîne.
   - Photos, logo, icônes : gardés sur le téléphone, donc plus jamais retéléchargés. */
const CACHE = 'syx-africa-v133';
const CORE = ['./', 'index.html', 'jeunes.js', 'entreprises.js', 'vert.js', 'manifest.webmanifest', 'logo-syx-africa.png', 'logo-syx-africa.svg', 'icons/icon-192.png', 'img/hero-afrique-720.webp'];
// Pages lues par Google (functions/_pages.js) : elles ne passent pas par la copie de l'accueil gardée sur le téléphone.
const PAGES = /^\/(en|bourses|concours|emplois|formations|ecoles|filieres|agriculture|agenda|actualites|plan-du-site|a-propos)(\/|$)|^\/sitemap\.xml$/;
const WAIT_PAGE = 4000, WAIT_DATA = 5000;

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });

const keep = (key, res) => { if (res && res.ok && res.type === 'basic') { const c = res.clone(); caches.open(CACHE).then(x => x.put(key, c)); } return res; };
// Réseau d'abord, mais pas plus de `ms` millisecondes s'il existe une copie : la copie s'affiche, le réseau la met à jour en arrière-plan.
const fresh = (e, key, ms) => {
  const net = fetch(e.request).then(res => keep(key, res));
  e.waitUntil(net.catch(() => {}));
  return caches.match(key).then(hit => {
    if (!hit) return net;
    const late = new Promise(r => setTimeout(() => r(hit), ms));
    return Promise.race([net.catch(() => hit), late]);
  });
};

self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const url = new URL(r.url); if (url.origin !== location.origin) return;
  const path = url.pathname;
  if (PAGES.test(path) || path.includes('/admin') || path.includes('/api/') || path.startsWith('/o/') || path.startsWith('/espace') || path.startsWith('/enquete') || path === '/entreprises' || path.startsWith('/entreprises/')) return;
  if (r.mode === 'navigate') { e.respondWith(fresh(e, 'index.html', WAIT_PAGE)); return; }
  if (path.includes('/data/') || path.endsWith('/jeunes.js') || path.endsWith('/compteurs.js') || path.endsWith('/entreprises.js') || path.endsWith('/manifest.webmanifest')) { e.respondWith(fresh(e, r, WAIT_DATA)); return; }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => keep(r, res))));
});
