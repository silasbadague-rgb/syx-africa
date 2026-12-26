// Un ambassadeur déclare une contribution, une organisation inscrite ou un partenariat.
// Les points ne comptent qu'après la validation du fondateur.

import {json, ensure, readBody, readSession, now, cleanLong, clean, notify, logJ} from '../_base.js';

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  await ensure(env.DB);
  const me = await readSession(request, env);
  if (!me) return json({connecte: false}, 401);
  const amb = await env.DB.prepare("SELECT statut FROM ambassadeurs WHERE compte_id = ?").bind(me.id).first();
  if (!amb || amb.statut !== 'accepte') return json({erreur: 'pas-ambassadeur'}, 403);
  const type = ['contribution', 'organisation', 'partenariat'].includes(b.type) ? b.type : null;
  const description = cleanLong(b.description, 1000), lien = clean(b.lien, 300);
  if (!type || description.length < 5) return json({erreur: 'champs'}, 400);
  if (lien && !/^https?:\/\//i.test(lien)) return json({erreur: 'lien'}, 400);
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM contributions WHERE compte_id = ? AND statut = 'en_attente'").bind(me.id).first();
  if ((n && n.n) >= 30) return json({erreur: 'trop'}, 429);
  await env.DB.prepare('INSERT INTO contributions (compte_id, type, description, lien, cree_le) VALUES (?, ?, ?, ?, ?)').bind(me.id, type, description, lien || null, now()).run();
  await logJ(env, `${me.prenom} (${me.email})`, 'Action déclarée', `${type} : ${description}`);
  await notify(env, 'contributions', `Action à valider : ${me.prenom}`, `${me.prenom} (${me.email}) déclare : ${type}.\n\n${description}${lien ? '\n' + lien : ''}\n\nPour valider : ${new URL(request.url).origin}/admin/#membres/contributions`);
  return json({ok: true});
}
