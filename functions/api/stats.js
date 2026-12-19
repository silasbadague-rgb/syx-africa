// Statistiques anonymes de SYX Africa, côté serveur (Cloudflare Pages Functions).
// Le site envoie ici trois sortes d'événements : une page vue, une recherche (avec son
// nombre de résultats) et une question posée à l'assistant.
// Rien ne permet de retrouver une personne : ni adresse IP, ni cookie, ni e-mail. Chaque
// visiteur reçoit seulement un code qui change chaque jour, pour compter les visiteurs uniques.
// Sans base liée (variable DB), l'appel ne fait rien et le site fonctionne normalement.

import {json, ensure} from './_base.js';

const TYPES = ['vue', 'recherche', 'question'];
const hits = new Map(); // limite simple par adresse, gardée en mémoire par chaque serveur

const hash = async s => {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
};

export async function onRequestPost({request, env}) {
  if (!env.DB) return new Response(null, {status: 204});
  const url = new URL(request.url), origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return json({error: 'origine refusée'}, 403);

  const ip = request.headers.get('cf-connecting-ip') || '';
  const now = Date.now(), list = (hits.get(ip) || []).filter(t => now - t < 60e3);
  if (list.length >= 60) return new Response(null, {status: 204});
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();

  let b; try { b = await request.json(); } catch (e) { return json({error: 'format'}, 400); }
  const type = String(b.t || '');
  if (!TYPES.includes(type)) return json({error: 'type'}, 400);
  const page = String(b.p || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40) || null;
  const texte = type === 'vue' ? null : String(b.q || '').replace(/\s+/g, ' ').trim().slice(0, 200) || null;
  if (type !== 'vue' && !texte) return json({error: 'texte'}, 400);
  const nb = Number.isInteger(b.n) && b.n >= 0 && b.n < 1e5 ? b.n : null;
  const langue = b.l === 'en' ? 'en' : 'fr';
  const pays = (request.cf && request.cf.country) || null;
  const jour = new Date(now).toISOString().slice(0, 10);
  const visiteur = await hash(ip + '|' + (request.headers.get('user-agent') || '') + '|' + jour + '|' + (env.STATS_SEL || 'syx'));

  await ensure(env.DB);
  await env.DB.prepare('INSERT INTO evenements (ts, jour, type, page, texte, nb, langue, pays, visiteur) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(now, jour, type, page, texte, nb, langue, pays, visiteur).run();
  // Ménage de temps en temps : on ne garde que 13 mois.
  if (Math.random() < 0.002) await env.DB.prepare('DELETE FROM evenements WHERE ts < ?').bind(now - 400 * 864e5).run();
  return new Response(null, {status: 204});
}
