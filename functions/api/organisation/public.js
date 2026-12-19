// Ce que le site public montre de l'espace des organisations :
//  GET  les organisations validées par le fondateur, et les encarts « À la une » en cours (validés et pas encore terminés)
//  POST {id, t: 'vue' | 'clic'} compte une vue ou un clic sur un encart, pour le bilan montré à l'organisation
// Sans base liée, GET répond une liste vide et le site fonctionne normalement.

import {json, now} from '../_base.js';
import {ensureOrg, TYPES_ORG, safeUrl} from './_org.js';

const hits = new Map();

export async function onRequestGet({env}) {
  if (!env.DB) return json({organisations: [], une: []});
  await ensureOrg(env.DB);
  const DB = env.DB, t = now();
  const [orgs, une] = await DB.batch([
    DB.prepare(`SELECT o.nom, o.type, o.pays, o.ville, o.site, o.description, o.logo, p.decide_le FROM organisations o
      JOIN propositions p ON p.id = o.prop_id WHERE p.statut = 'publiee' ORDER BY p.decide_le DESC LIMIT 200`),
    DB.prepare(`SELECT u.id, u.rubrique, u.titre, u.lien, u.texte, u.date_limite, u.jours, p.decide_le, o.nom AS org, o.logo, o.type
      FROM une u JOIN propositions p ON p.id = u.prop_id JOIN organisations o ON o.compte_id = u.compte_id
      WHERE p.statut = 'publiee' AND p.decide_le + u.jours * 86400000 > ? ORDER BY p.decide_le DESC LIMIT 30`).bind(t)
  ]);
  return json({
    organisations: orgs.results.map(o => ({nom: o.nom, type: o.type, type_fr: (TYPES_ORG[o.type] || TYPES_ORG.autre)[0], type_en: (TYPES_ORG[o.type] || TYPES_ORG.autre)[1], pays: o.pays, ville: o.ville, site: safeUrl(o.site), description: o.description, logo: safeUrl(o.logo), depuis: o.decide_le})),
    une: une.results.map(u => ({id: u.id, rubrique: u.rubrique, titre: u.titre, lien: /^https?:\/\//.test(u.lien) ? u.lien : '', texte: u.texte, date_limite: u.date_limite, organisation: u.org, logo: safeUrl(u.logo), fin: u.decide_le + u.jours * 864e5}))
  }, 200, {'cache-control': 'public, max-age=120'});
}

export async function onRequestPost({request, env}) {
  if (!env.DB) return new Response(null, {status: 204});
  const url = new URL(request.url), origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return new Response(null, {status: 403});
  const ip = request.headers.get('cf-connecting-ip') || '', t = now();
  const h = (hits.get(ip) || []).filter(x => t - x < 60e3); if (h.length >= 40) return new Response(null, {status: 204}); h.push(t); hits.set(ip, h); if (hits.size > 5000) hits.clear();
  let b; try { b = await request.json(); } catch (e) { return new Response(null, {status: 400}); }
  const id = Number(b.id), col = b.t === 'clic' ? 'clics' : b.t === 'vue' ? 'vues' : null;
  if (!Number.isInteger(id) || !col) return new Response(null, {status: 400});
  await ensureOrg(env.DB);
  await env.DB.prepare(`UPDATE une SET ${col} = ${col} + 1 WHERE id = ?`).bind(id).run();
  return new Response(null, {status: 204});
}
