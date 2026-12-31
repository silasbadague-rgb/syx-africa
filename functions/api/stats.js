// Statistiques anonymes de SYX Africa, côté serveur (Cloudflare Pages Functions).
// Le site envoie ici : une page vue, une recherche (avec son nombre de résultats), une question
// posée à l'assistant, une question à laquelle il n'a pas su répondre (« manque »), et « humain » au premier vrai geste (toucher, souris, clavier).
// Rien ne permet de retrouver une personne : ni adresse IP, ni cookie, ni e-mail. L'appareil tire
// un code au hasard, remplacé chaque jour, pour qu'une personne ne compte qu'une fois par jour.
// Une visite n'est comptée que si un geste l'a confirmée et que rien n'indique un robot
// (voir _robots.js, et la vue visites_confirmees dans _base.js).
// Sur l'appareil du fondateur (marque m), seules ses questions à l'assistant sont envoyées : gardées sous le type
// « question_moi », elles s'affichent dans son espace mais n'entrent dans aucun chiffre.
// Sans base liée (variable DB), l'appel ne fait rien et le site fonctionne normalement.

import {json, ensure, sha} from './_base.js';
import {nomRobot, nomServeur} from './_robots.js';
import {CANAUX} from '../_provenance.js';

const TYPES = ['vue', 'recherche', 'question', 'manque', 'humain'];
const PAGES_MAX = 300;  // au-delà, en un seul jour, ce n'est plus une lecture humaine
const CODES_MAX = 100;  // codes différents acceptés par heure depuis une même connexion
const hits = new Map(), codes = new Map(); // limites simples par adresse, gardées en mémoire par chaque serveur

/* Au-delà de CODES_MAX, la connexion entière ne compte plus que pour un visiteur : inutile d'inventer des codes. */
const codeAccepte = (ip, code, t) => {
  let x = codes.get(ip);
  if (!x || t > x.fin) { if (codes.size > 5000) codes.clear(); x = {fin: t + 3600e3, vus: new Set()}; codes.set(ip, x); }
  if (!x.vus.has(code) && x.vus.size >= CODES_MAX) return false;
  x.vus.add(code); return true;
};

export async function onRequestPost({request, env}) {
  if (!env.DB) return new Response(null, {status: 204});
  const url = new URL(request.url), origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return json({error: 'origine refusée'}, 403);

  const ip = request.headers.get('cf-connecting-ip') || '';
  const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 60e3);
  if (list.length >= 120) return new Response(null, {status: 204});
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();

  let b; try { b = await request.json(); } catch (e) { b = null; }
  if (!b || typeof b !== 'object') return json({error: 'format'}, 400);
  const type = String(b.t || '');
  if (!TYPES.includes(type)) return json({error: 'type'}, 400);
  const page = String(b.p || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40) || null;
  const avecTexte = type === 'recherche' || type === 'question' || type === 'manque';
  const texte = avecTexte ? String(b.q || '').replace(/\s+/g, ' ').trim().slice(0, 200) || null : null;
  if (avecTexte && !texte) return json({error: 'texte'}, 400);
  const nb = Number.isInteger(b.n) && b.n >= 0 && b.n < 1e5 ? b.n : null;
  const langue = b.l === 'en' ? 'en' : 'fr';
  const cf = request.cf || {}, pays = cf.country || null, ua = request.headers.get('user-agent') || '';
  const jour = new Date(now).toISOString().slice(0, 10);

  // Un navigateur indique toujours l'origine d'un envoi : son absence trahit un script.
  const robot = nomRobot(ua, b.w === 1) || (origin ? null : 'Script automatique');
  const serveur = nomServeur(cf.asOrganization);
  const humain = !robot && (type === 'humain' || b.h === 1) ? 1 : 0;
  const code = /^[a-f0-9]{32}$/.test(b.v || '') && codeAccepte(ip, b.v, now) ? b.v : ip + '|' + ua;
  const visiteur = (await sha(code + '|' + jour + '|' + (env.STATS_SEL || 'syx'))).slice(0, 16);

  await ensure(env.DB);
  if (b.m === 1) {
    if (type === 'question' && !robot) await env.DB.prepare("INSERT INTO evenements (ts, jour, type, page, texte, langue, pays) VALUES (?, ?, 'question_moi', ?, ?, ?, ?)")
      .bind(now, jour, page, texte, langue, pays).run();
    return new Response(null, {status: 204});
  }
  const ecrire = [env.DB.prepare(`INSERT INTO visiteurs (jour, visiteur, pays, humain, robot, serveur, vues, derniere_vue, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (jour, visiteur) DO UPDATE SET humain = MAX(humain, excluded.humain), vues = vues + excluded.vues, derniere_vue = COALESCE(excluded.derniere_vue, derniere_vue), source = COALESCE(source, excluded.source),
      robot = COALESCE(robot, excluded.robot, CASE WHEN vues + excluded.vues > ${PAGES_MAX} THEN 'Rythme anormal' END)`)
    .bind(jour, visiteur, pays, humain, robot, serveur, type === 'vue' ? 1 : 0, type === 'vue' ? now : null, type === 'vue' && CANAUX.includes(b.s) ? b.s : null)];
  if (type !== 'humain' && !robot) ecrire.push(env.DB.prepare('INSERT INTO evenements (ts, jour, type, page, texte, nb, langue, pays, visiteur) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(now, jour, type, page, texte, nb, langue, pays, visiteur));
  // Ménage de temps en temps : on ne garde que 13 mois.
  if (Math.random() < 0.002) {
    const vieux = now - 400 * 864e5;
    ecrire.push(env.DB.prepare('DELETE FROM evenements WHERE ts < ?').bind(vieux), env.DB.prepare('DELETE FROM visiteurs WHERE jour < ?').bind(new Date(vieux).toISOString().slice(0, 10)));
  }
  await env.DB.batch(ecrire);
  return new Response(null, {status: 204});
}
