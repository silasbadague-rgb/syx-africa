// Un visiteur donne son avis sur le site (page Participer, « Donner votre avis »).
// L'avis arrive chez le fondateur (/admin › Membres et équipe › Avis sur le site). Rien n'est publié sans l'accord du visiteur et sa validation.
// POST /api/avis {prenom, pays, avis, accord, langue}

import {json, ensure, readBody, now, today, sha, clean, cleanLong, notify, logJ} from './_base.js';

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  await ensure(env.DB);
  if (b.site) return json({ok: true}); // champ piège invisible : rempli seulement par les robots
  const prenom = clean(b.prenom, 60), texte = cleanLong(b.avis, 600), pays = /^[A-Z]{2}$/.test(String(b.pays || '')) ? b.pays : null;
  if (!prenom || !pays || texte.length < 5) return json({erreur: 'champs'}, 400);
  const visiteur = await sha((request.headers.get('cf-connecting-ip') || '') + '|' + today());
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM avis_site WHERE visiteur = ?').bind(visiteur).first();
  if ((n && n.n) >= 10) return json({erreur: 'trop'}, 429);
  const accord = b.accord === true ? 1 : 0;
  await env.DB.prepare('INSERT INTO avis_site (prenom, pays, texte, langue, accord, visiteur, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(prenom, pays, texte, b.langue === 'en' ? 'en' : 'fr', accord, visiteur, now()).run();
  await logJ(env, 'Visiteur', 'Avis sur le site', `${prenom} (${pays})`);
  await notify(env, 'propositions', `Nouvel avis sur le site : ${prenom}`, `${prenom} (${pays}) a écrit :\n${texte}\n\nAccord pour publication : ${accord ? 'oui' : 'non'}\n\n${new URL(request.url).origin}/admin/#membres/avis`);
  return json({ok: true});
}
