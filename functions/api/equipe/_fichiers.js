// Documents joints aux discussions et aux messages, et photos de profil.
// Un document est découpé en morceaux de texte (base64) dans la base : il n'est jamais ouvert ni exécuté ici, seulement gardé et rendu tel quel
// aux personnes qui ont le droit de le lire. L'appareil le recompose, avec un type choisi dans une courte liste.
//   fichiers        nom, taille, à quoi il est joint : cible = attente | fil | rep | courrier
//   fichiers_bouts  le contenu, par morceaux (hors sauvegarde : trop lourd)
//   photos          une petite image par compte (0 = le fondateur), lue à une adresse impossible à deviner

import {json, now, clean, randToken, limite, JOUR} from '../_base.js';

export const EXT = ['pdf', 'docx', 'xlsx', 'pptx', 'jpg', 'jpeg', 'png', 'webp', 'txt', 'csv'];
export const MAX_FICHIER = 5 * 1024 * 1024, BOUT = 1e6, MAX_JOINTS = 4;
const MAX_PERSONNE = 60 * 1024 * 1024, MAX_TOTAL = 250 * 1024 * 1024, PAR_JOUR = 25;

export const fichiersDe = async (DB, cible, ids) => { const out = {}; if (!ids.length) return out;
  (await DB.prepare(`SELECT id, cible_id, nom, taille FROM fichiers WHERE cible = ? AND cible_id IN (${ids.map(Number).join(',')}) ORDER BY id`).bind(cible).all()).results.forEach(f => (out[f.cible_id] = out[f.cible_id] || []).push({id: f.id, nom: f.nom, taille: f.taille})); return out; };
/* Vérifie les documents que la personne vient d'envoyer ; rend leurs numéros, ou null si l'un d'eux n'est pas à elle ou n'est pas complet */
export const aJoindre = async (DB, moiId, liste) => { const ids = [...new Set((Array.isArray(liste) ? liste : []).filter(Number.isInteger))].slice(0, MAX_JOINTS); if (!ids.length) return [];
  const r = (await DB.prepare(`SELECT f.id FROM fichiers f WHERE f.compte_id = ? AND f.cible = 'attente' AND f.id IN (${ids.join(',')}) AND f.bouts = (SELECT COUNT(*) FROM fichiers_bouts b WHERE b.fichier_id = f.id)`).bind(moiId).all()).results; return r.length === ids.length ? ids : null; };
export const joindre = async (DB, ids, cible, id) => { if (ids.length) await DB.prepare(`UPDATE fichiers SET cible = ?, cible_id = ? WHERE id IN (${ids.join(',')})`).bind(cible, id).run(); };
/* Efface les documents que désigne une condition écrite ici même (jamais par la personne) */
export const effaceFichiers = (DB, ou, ...v) => [DB.prepare(`DELETE FROM fichiers_bouts WHERE fichier_id IN (SELECT id FROM fichiers WHERE ${ou})`).bind(...v), DB.prepare(`DELETE FROM fichiers WHERE ${ou}`).bind(...v)];

/* Envoi en deux temps : op 'debut' {nom, taille}, puis chaque morceau. acces(fichier) dit qui peut lire. */
export const debutFichier = async (env, moiId, b) => {
  const DB = env.DB, t = now(), nom = clean(b.nom, 160).replace(/[\/\\:*?"<>|]/g, '-'), taille = Number(b.taille), ext = (nom.split('.').pop() || '').toLowerCase();
  if (!EXT.includes(ext) || !nom.includes('.')) return json({erreur: 'format-fichier'}, 400);
  if (!Number.isInteger(taille) || taille < 1 || taille > MAX_FICHIER) return json({erreur: 'taille'}, 400);
  if (moiId && await limite(env, 'fichier', String(moiId), PAR_JOUR, JOUR)) return json({erreur: 'trop-fichiers'}, 429);
  await DB.batch(effaceFichiers(DB, "cible = 'attente' AND cree_le < ?", t - JOUR)); // envois abandonnés
  const s = await DB.prepare('SELECT COALESCE(SUM(taille), 0) AS tout, COALESCE(SUM(CASE WHEN compte_id = ? THEN taille END), 0) AS moi FROM fichiers').bind(moiId).first();
  if (s.tout + taille > MAX_TOTAL || (moiId && s.moi + taille > MAX_PERSONNE)) return json({erreur: 'plein'}, 413);
  const bouts = Math.ceil(Math.ceil(taille / 3) * 4 / BOUT);
  const r = await DB.prepare("INSERT INTO fichiers (compte_id, nom, taille, bouts, cible, cible_id, cree_le) VALUES (?, ?, ?, ?, 'attente', 0, ?) RETURNING id").bind(moiId, nom, taille, bouts, t).first();
  return json({ok: true, id: r.id, bouts});
};
export const routeFichier = async ({request, env, moiId, acces}) => {
  const DB = env.DB, q = new URL(request.url).searchParams, id = Number(q.get('id')), n = Number(q.get('n'));
  const f = Number.isInteger(id) ? await DB.prepare('SELECT * FROM fichiers WHERE id = ?').bind(id).first() : null;
  if (!f || !Number.isInteger(n) || n < 0 || n >= f.bouts) return json({erreur: 'introuvable'}, 404);
  if (request.method === 'POST') {
    const o = request.headers.get('origin'); if (o && o !== new URL(request.url).origin) return json({erreur: 'origine'}, 403);
    if (f.compte_id !== moiId || f.cible !== 'attente') return json({erreur: 'introuvable'}, 404);
    const longueur = Math.ceil(f.taille / 3) * 4, attendu = n < f.bouts - 1 ? BOUT : longueur - BOUT * (f.bouts - 1);
    if (Number(request.headers.get('content-length') || 0) > BOUT) return json({erreur: 'taille'}, 413);
    const s = await request.text(); if (s.length !== attendu || !/^[A-Za-z0-9+/]*={0,2}$/.test(s)) return json({erreur: 'format'}, 400);
    await DB.prepare('INSERT OR REPLACE INTO fichiers_bouts (fichier_id, n, donnees) VALUES (?, ?, ?)').bind(f.id, n, s).run(); return json({ok: true});
  }
  if (!await acces(f)) return json({erreur: 'introuvable'}, 404);
  const x = await DB.prepare('SELECT donnees FROM fichiers_bouts WHERE fichier_id = ? AND n = ?').bind(f.id, n).first();
  return x ? new Response(x.donnees, {headers: {'content-type': 'text/plain; charset=us-ascii', 'x-content-type-options': 'nosniff', 'cache-control': 'private, max-age=3600'}}) : json({erreur: 'introuvable'}, 404);
};

/* Photo : une image déjà réduite par l'appareil. Seuls JPEG, PNG et WebP passent, reconnus à leurs premiers octets. */
export const enregistrePhoto = async (DB, compteId, image) => {
  if (!image) { await DB.prepare('DELETE FROM photos WHERE compte_id = ?').bind(compteId).run(); return json({ok: true, photo: null}); }
  const m = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(image)); if (!m || m[1].length > 200000) return json({erreur: 'photo'}, 400);
  const type = m[1].startsWith('/9j/') ? 'image/jpeg' : m[1].startsWith('iVBORw0KGgo') ? 'image/png' : m[1].startsWith('UklGR') ? 'image/webp' : null; if (!type) return json({erreur: 'photo'}, 400);
  const jeton = randToken().slice(0, 32);
  await DB.prepare('INSERT INTO photos (compte_id, jeton, type, donnees, maj) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT (compte_id) DO UPDATE SET jeton = ?2, type = ?3, donnees = ?4, maj = ?5').bind(compteId, jeton, type, m[1], now()).run();
  return json({ok: true, photo: jeton});
};
