// Protection de toutes les adresses /api/ contre les accès abusifs. Aucun pays n'est bloqué.
//   - trop d'appels par minute depuis une même connexion : pause d'une minute ;
//   - trop d'essais de la clé fondateur : pause d'un quart d'heure ;
//   - formulaires envoyés par un script : refusés (les robots ne remplissent pas nos formulaires).
// Les compteurs restent en mémoire sur chaque serveur Cloudflare. Seules les mauvaises clés sont aussi comptées dans la base, sous une empreinte.
// Les limites sont larges, car un campus ou un opérateur mobile partage souvent une seule adresse.

import {json, same, limite, sha} from './_base.js';
import {estScript} from './_robots.js';

const PAR_MINUTE = 300, ESSAIS_CLE = 20, PAUSE_CLE = 15 * 60e3;
const appels = new Map(), essais = new Map();
const compter = (map, ip, duree) => {
  const t = Date.now(); let x = map.get(ip);
  if (!x || t > x.fin) { if (map.size > 5000) map.clear(); x = {n: 0, fin: t + duree}; map.set(ip, x); }
  return ++x.n;
};
const attendre = (etat, x) => json({etat, erreur: 'trop', error: 'rate_limited'}, 429, {'retry-after': String(Math.max(1, Math.ceil((x.fin - Date.now()) / 1000)))});

const cleBloquee = async (env, ip) => {
  if (!env.DB) return false;
  try {
    const r = await env.DB.prepare('SELECT n, fin FROM limites WHERE cle = ?').bind('cle|' + (await sha([ip, env.ADMIN_KEY || ''].join('|'))).slice(0, 32)).first();
    return !!r && r.n > 60 && r.fin > Date.now();
  } catch (e) { return false; } // table pas encore créée
};

export async function onRequest({request, env, next}) {
  const ip = request.headers.get('cf-connecting-ip') || '', cle = request.headers.get('x-cle-admin');
  if (compter(appels, ip, 60e3) > PAR_MINUTE) return attendre('trop', appels.get(ip));

  if (cle !== null) {
    const x = essais.get(ip);
    if (x && x.n >= ESSAIS_CLE && Date.now() < x.fin) return attendre('bloque', x);
    if (env.ADMIN_KEY && !same(cle, env.ADMIN_KEY)) {
      compter(essais, ip, PAUSE_CLE);
      // Même compte sur tous les serveurs de Cloudflare : 60 mauvaises clés par jour et par connexion, puis plus rien n'est comparé
      await limite(env, 'cle', ip, 60, 864e5);
    }
    if (await cleBloquee(env, ip)) return attendre('bloque', {fin: Date.now() + PAUSE_CLE});
  } else if (request.method === 'POST' && new URL(request.url).pathname !== '/api/stats' && estScript(request.headers.get('user-agent') || '')) {
    return json({erreur: 'robot', error: 'robot'}, 403); // /api/stats, lui, range ces visites parmi les robots
  }
  return next();
}
