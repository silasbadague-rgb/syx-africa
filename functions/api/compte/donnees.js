// Les données de « Mon espace » liées au compte : favoris, candidatures suivies, étapes cochées, profil d'alertes,
// réponses au questionnaire « À quoi ai-je droit ? », date du plan d'action, profil de l'assistant et brouillon de candidature ambassadeur.
// Le site les garde aussi sur le téléphone ; les garder sur le compte permet de les retrouver sur tous ses appareils.
//   GET  /api/compte/donnees   {donnees, maj_le}
//   POST /api/compte/donnees   {donnees}   remplace les rubriques envoyées (au plus 200 Ko) ; une rubrique absente est conservée, null l'efface

import {json, readBody, ensure, readSession, now} from '../_base.js';

const TABLE = 'CREATE TABLE IF NOT EXISTS espace_donnees (compte_id INTEGER PRIMARY KEY, donnees TEXT NOT NULL, maj_le INTEGER NOT NULL)';
const MAX = 200 * 1024;
const KEYS = ['fav', 'apps', 'steps', 'alerte'];
/* Réponses personnelles, souvent de mineurs : seuls les champs utiles sont gardés, tout le reste est ignoré.
   Un nombre donne la longueur maximale d'un texte, 'n' un nombre. */
const FICHES = {
  elig: {pays: 3, niv: 12, dom: 40, age: 'n', exp: 'n', t: 'n'},
  plan: {t: 'n'},
  aiprof: {pays: 3, niv: 12, dom: 40, bud: 6, lg: 6, obj: 160, t: 'n'},
  amb: {nom: 200, pays: 200, communaute: 200, reseaux: 200, telephone: 200, motivation: 1500, promotion: 1500, disponibilite: 40, langue_documents: 20, t: 'n'}
};
const fiche = (x, champs) => {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const o = {};
  for (const [k, m] of Object.entries(champs)) { if (m === 'n') { if (Number.isFinite(x[k])) o[k] = x[k]; } else if (typeof x[k] === 'string') o[k] = x[k].slice(0, m); }
  return Object.keys(o).length ? o : null;
};

export async function onRequestGet({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  await ensure(env.DB);
  const me = await readSession(request, env);
  if (!me) return json({connecte: false}, 401);
  await env.DB.prepare(TABLE).run();
  const r = await env.DB.prepare('SELECT donnees, maj_le FROM espace_donnees WHERE compte_id = ?').bind(me.id).first();
  let donnees = null; try { donnees = r ? JSON.parse(r.donnees) : null; } catch (e) {}
  return json({donnees, maj_le: r ? r.maj_le : null});
}

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  await ensure(env.DB);
  const me = await readSession(request, env);
  if (!me) return json({connecte: false}, 401);
  const d = b && typeof b.donnees === 'object' && b.donnees ? b.donnees : null;
  if (!d) return json({erreur: 'champs'}, 400);
  const keep = {};
  KEYS.forEach(k => { if (d[k] !== undefined) keep[k] = d[k]; });
  if (keep.fav && !Array.isArray(keep.fav)) delete keep.fav;
  if (keep.apps && !Array.isArray(keep.apps)) delete keep.apps;
  if (keep.steps && (typeof keep.steps !== 'object' || Array.isArray(keep.steps))) delete keep.steps;
  await env.DB.prepare(TABLE).run();
  // Une page restée ouverte dans une ancienne version n'envoie pas toutes les rubriques : ce qu'elle ignore est conservé
  const prev = await env.DB.prepare('SELECT donnees FROM espace_donnees WHERE compte_id = ?').bind(me.id).first();
  let avant = {}; try { avant = (prev && JSON.parse(prev.donnees)) || {}; } catch (e) {}
  for (const [k, champs] of Object.entries(FICHES)) { const v = fiche(d[k] === undefined ? avant[k] : d[k], champs); if (v) keep[k] = v; }
  const text = JSON.stringify(keep);
  if (text.length > MAX) return json({erreur: 'trop-gros'}, 413);
  const t = now();
  await env.DB.prepare('INSERT INTO espace_donnees (compte_id, donnees, maj_le) VALUES (?, ?, ?) ON CONFLICT (compte_id) DO UPDATE SET donnees = excluded.donnees, maj_le = excluded.maj_le')
    .bind(me.id, text, t).run();
  return json({ok: true, maj_le: t});
}
