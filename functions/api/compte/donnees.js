// Les données de « Mon espace » liées au compte : favoris, candidatures suivies, étapes cochées et profil d'alertes.
// Le site les garde aussi sur le téléphone ; les garder sur le compte permet de les retrouver sur tous ses appareils.
//   GET  /api/compte/donnees   {donnees, maj_le}
//   POST /api/compte/donnees   {donnees}   remplace les données gardées (au plus 200 Ko)

import {json, readBody, ensure, readSession, now} from '../_base.js';

const TABLE = 'CREATE TABLE IF NOT EXISTS espace_donnees (compte_id INTEGER PRIMARY KEY, donnees TEXT NOT NULL, maj_le INTEGER NOT NULL)';
const MAX = 200 * 1024;
const KEYS = ['fav', 'apps', 'steps', 'alerte'];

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
  const text = JSON.stringify(keep);
  if (text.length > MAX) return json({erreur: 'trop-gros'}, 413);
  const t = now();
  await env.DB.prepare(TABLE).run();
  await env.DB.prepare('INSERT INTO espace_donnees (compte_id, donnees, maj_le) VALUES (?, ?, ?) ON CONFLICT (compte_id) DO UPDATE SET donnees = excluded.donnees, maj_le = excluded.maj_le')
    .bind(me.id, text, t).run();
  return json({ok: true, maj_le: t});
}
