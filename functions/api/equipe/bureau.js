// Le bureau d'un membre de l'équipe dans /espace : ses tâches, notes, rapports et cahiers des charges (voir _bureau.js).
//   GET  /api/equipe/bureau                       tout ce qui lui appartient
//   POST /api/equipe/bureau {genre, op, …}        enregistrer, envoyer, supprimer

import {json, ensure, readBody, readSession, notify, limite, JOUR, siteUrl, POSTES} from '../_base.js';
import {duMembre, actionMembre, aLeBureau} from './_bureau.js';

const entree = async (request, env) => {
  if (!env.DB) return [null, null, json({erreur: 'sans-base'}, 503)];
  await ensure(env.DB);
  const me = await readSession(request, env); if (!me) return [null, null, json({connecte: false}, 401)];
  // Relu à chaque demande : un accès retiré par le fondateur s'arrête tout de suite
  const eq = await env.DB.prepare('SELECT * FROM equipe WHERE compte_id = ?').bind(me.id).first();
  return aLeBureau(eq) ? [me, eq, null] : [null, null, json({erreur: 'acces'}, 403)];
};

export async function onRequestGet({request, env}) {
  const [me, , non] = await entree(request, env); if (non) return non;
  return json({elements: await duMembre(env.DB, me.id)});
}

export async function onRequestPost({request, env}) {
  const [b, err] = await readBody(request, 6e5); if (err) return err;
  const [me, eq, non] = await entree(request, env); if (non) return non;
  if (await limite(env, 'bureau', String(me.id), 3000, JOUR) || (b.op === 'envoyer' && await limite(env, 'bureau-envoi', String(me.id), 20, JOUR))) return json({erreur: 'trop'}, 429);
  return actionMembre({env, me, b, poste: (POSTES[eq.poste] || {label: 'Équipe'}).label, prevenir: (sujet, texte) => notify(env, 'propositions', sujet, `${texte}\n\nOuvrir : ${siteUrl(env)}/admin/#discussions/bureau`)});
}
