// Copie complète de la base, pour la garder ailleurs que chez Cloudflare. Réservé : clé ADMIN_KEY dans l'en-tête x-cle-admin.
//   GET  /api/admin/sauvegarde                    {tables: [{nom, lignes}], derniere}
//   GET  /api/admin/sauvegarde?table=X&apres=N    2 000 lignes au plus, à partir de la ligne N ; suite : où reprendre, ou null
//   POST /api/admin/sauvegarde {lignes}           note la date dans le journal, une fois le fichier enregistré
// Le fichier ne contient ni mot de passe (même sous forme d'empreinte), ni session ouverte, ni code : volé, il n'ouvre aucun compte.
// Après une restauration, chaque membre choisit simplement un nouveau mot de passe avec un code reçu par e-mail.
// Remise en place : outils/restaurer-sauvegarde.py.

import {json, ensure, adminCheck, readBody, logJ} from '../_base.js';

const SANS = ['sessions', 'codes', 'limites', 'fichiers_bouts']; // le contenu des documents joints est trop lourd ; leur liste (fichiers) est gardée
const COLONNES_SANS = {identifiants: ['mdp', 'mdp_le', 'essais', 'fenetre'], alertes: ['jeton_ok']};
const PAR_PAGE = 2000, CLE = 'derniere_sauvegarde';

// La liste vient de la base elle-même : une table ajoutée plus tard est sauvegardée sans rien changer ici
const tables = async DB => (await DB.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all()).results
  .map(x => x.name).filter(n => /^[a-z][a-z0-9_]*$/.test(n) && !/^(sqlite|_cf|d1)_/.test(n) && !SANS.includes(n));

export async function onRequestGet({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  const DB = env.DB; await ensure(DB);
  const q = new URL(request.url).searchParams, L = await tables(DB);
  if (!q.has('table')) {
    const n = await DB.batch(L.map(x => DB.prepare(`SELECT COUNT(*) AS n FROM "${x}"`)));
    const d = await DB.prepare('SELECT valeur FROM reglages WHERE cle = ?').bind(CLE).first();
    return json({etat: 'ok', tables: L.map((nom, i) => ({nom, lignes: n[i].results[0].n})), derniere: d ? Number(d.valeur) || null : null});
  }
  // Le nom vient de la liste de la base, jamais directement de l'adresse
  const nom = L.find(x => x === q.get('table')); if (!nom) return json({erreur: 'table'}, 404);
  const r = (await DB.prepare(`SELECT rowid AS rang__, * FROM "${nom}" WHERE rowid > ? ORDER BY rowid LIMIT ${PAR_PAGE}`).bind(Number(q.get('apres')) || 0).all()).results;
  const sans = ['rang__', ...(COLONNES_SANS[nom] || [])], suite = r.length === PAR_PAGE ? r[r.length - 1].rang__ : null;
  r.forEach(x => sans.forEach(k => delete x[k]));
  return json({etat: 'ok', lignes: r, suite});
}

export async function onRequestPost({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  const [b, err] = await readBody(request); if (err) return err;
  await ensure(env.DB);
  const t = Date.now();
  await env.DB.prepare('INSERT INTO reglages (cle, valeur) VALUES (?, ?) ON CONFLICT (cle) DO UPDATE SET valeur = excluded.valeur').bind(CLE, String(t)).run();
  await logJ(env, 'Fondateur', 'Sauvegarde téléchargée', `${Number(b.lignes) || 0} lignes`);
  return json({ok: true, derniere: t});
}
