// Les trouvailles du robot (admin/nouveautes.json, écrit par outils/nouveautes.py) : le fondateur publie ou écarte. Réservé : clé ADMIN_KEY.
//   GET                                                   {decisions: {id: 'publie' | 'ecarte' | 'revoir'}, dates: {id: quand}, publication, cherche_le}
//   POST {quoi: 'publier', id, rubrique, fiche, verifie}  ajoute la fiche relue dans data/ (GITHUB_TOKEN)
//   POST {quoi: 'ecarter' | 'remettre' | 'revoir', id, titre}   « revoir » : une fiche de l'historique revient dans « À valider ». Les décisions sont gardées pour l'historique.
//   POST {quoi: 'chercher'}                               lance le robot tout de suite, une fois toutes les 15 minutes au plus

import {json, ensure, adminCheck, readBody, now, clean, rubriques, cleanItem, missingFields, canPublish, publishChange, logJ} from '../_base.js';

const RUB = ['actualites', 'offres', 'bourses', 'concours', 'formations', 'evenements', 'agriculture'];
const PAUSE = 15 * 60e3, CLE = 'nouveautes_cherche';
const TABLE = 'CREATE TABLE IF NOT EXISTS nouveautes (id TEXT PRIMARY KEY, decision TEXT NOT NULL, le INTEGER NOT NULL)';
const idSur = v => /^[a-f0-9]{12}$/.test(String(v || '')) ? String(v) : null;
const cle = u => String(u || '').trim().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '').toLowerCase();

async function base(env) { await ensure(env.DB); await env.DB.prepare(TABLE).run(); return env.DB; }

export async function onRequestGet({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  const DB = await base(env);
  const [d, c] = await DB.batch([DB.prepare('SELECT id, decision, le FROM nouveautes'), DB.prepare('SELECT valeur FROM reglages WHERE cle = ?').bind(CLE)]);
  return json({etat: 'ok', decisions: Object.fromEntries(d.results.map(x => [x.id, x.decision])), dates: Object.fromEntries(d.results.map(x => [x.id, x.le])), publication: canPublish(env), cherche_le: c.results[0] ? Number(c.results[0].valeur) || null : null});
}

export async function onRequestPost({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  const [b, err] = await readBody(request); if (err) return err;
  const DB = await base(env), t = now(), id = idSur(b.id);
  const decide = decision => DB.prepare('INSERT INTO nouveautes (id, decision, le) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET decision = excluded.decision, le = excluded.le').bind(id, decision, t).run();

  if (b.quoi === 'chercher') {
    if (!canPublish(env)) return json({erreur: 'sans-github', detail: 'GITHUB_TOKEN manque dans Cloudflare'}, 503);
    const c = await DB.prepare('SELECT valeur FROM reglages WHERE cle = ?').bind(CLE).first(), reste = c ? Number(c.valeur) + PAUSE - t : 0;
    if (reste > 0) return json({erreur: 'trop-tot', detail: `le robot vient d'être lancé, réessayez dans ${Math.ceil(reste / 60e3)} min`}, 429);
    const r = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO || 'silasbadague-rgb/syx-africa'}/dispatches`, {method: 'POST', body: JSON.stringify({event_type: 'nouveautes'}),
      headers: {authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'content-type': 'application/json', 'user-agent': 'syx-africa-espace', 'x-github-api-version': '2022-11-28'}});
    if (!r.ok) return json({erreur: 'github', detail: 'GitHub a refusé de lancer le robot (réponse ' + r.status + ')'}, 502);
    await DB.prepare('INSERT INTO reglages (cle, valeur) VALUES (?, ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur').bind(CLE, String(t)).run();
    return json({ok: true, cherche_le: t});
  }
  if (!id) return json({erreur: 'id'}, 400);
  if (b.quoi === 'ecarter') { await decide('ecarte'); return json({ok: true}); }
  if (b.quoi === 'revoir') { await decide('revoir'); return json({ok: true}); }
  if (b.quoi === 'remettre') { await DB.prepare("DELETE FROM nouveautes WHERE id = ? AND decision = 'ecarte'").bind(id).run(); return json({ok: true}); }
  if (b.quoi === 'publier') {
    if (b.verifie !== true) return json({erreur: 'a-verifier', detail: 'cochez d\'abord la vérification'}, 400);
    const R = RUB.includes(b.rubrique) ? (await rubriques(env, request))[b.rubrique] : null;
    if (!R) return json({erreur: 'rubrique', detail: 'choisissez une rubrique'}, 400);
    const fiche = cleanItem(R.fields, b.fiche), manque = missingFields(R.fields, fiche);
    if (manque.length) return json({erreur: 'champs', detail: 'à remplir : ' + manque.join(', ')}, 400);
    if (!/^https?:\/\/[^\s"'<>]+$/i.test(fiche.lien || '')) return json({erreur: 'lien', detail: 'le lien doit commencer par https://'}, 400);
    if (!canPublish(env)) return json({erreur: 'sans-github', detail: 'GITHUB_TOKEN manque dans Cloudflare'}, 503);
    try {
      await publishChange(env, R.file, x => { if (!Array.isArray(x.liste)) throw new Error('liste absente'); if (x.liste.some(y => cle(y.lien) === cle(fiche.lien))) throw new Error('une fiche avec ce lien existe déjà dans cette rubrique'); x.liste.unshift(fiche); }, `${R.label} : trouvé par le robot, validé par le fondateur`);
    } catch (e) { return json({erreur: 'publication', detail: e.message}, 502); }
    await decide('publie'); await logJ(env, 'Fondateur', 'Nouveauté publiée', `${R.label} · ${clean(b.titre, 160)}`);
    return json({ok: true});
  }
  return json({erreur: 'action'}, 400);
}
