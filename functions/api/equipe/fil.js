// Discussions, calendrier, documents, annuaire et engagement, pour les membres de l'équipe et les ambassadeurs (voir _fil.js).
//   POST /api/equipe/fil {op, …}

import {json, ensure, readBody, readSession, notify, limite, JOUR, siteUrl} from '../_base.js';
import {groupesDe, actionFil} from './_fil.js';

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request, 1e5); if (err) return err;
  await ensure(env.DB);
  const me = await readSession(request, env); if (!me) return json({connecte: false}, 401);
  // Relu à chaque demande : une personne retirée par le fondateur n'a plus accès tout de suite
  const droits = await groupesDe(env.DB, me.id);
  if (droits.equipe) droits.consultant = !!await env.DB.prepare("SELECT 1 FROM equipe WHERE compte_id = ? AND poste = 'consultant'").bind(me.id).first();
  if (!droits.equipe && !Object.keys(droits.groupes).length) return json({erreur: 'acces'}, 403);
  if (await limite(env, 'fil', String(me.id), 4000, JOUR)) return json({erreur: 'trop'}, 429);
  // Au plus 12 e-mails par jour au fondateur pour les discussions : le reste l'attend dans son espace
  const prevenir = async (sujet, texte, h) => { if (!await limite(env, 'fil-mail', 'fondateur', 12, JOUR)) await notify(env, 'propositions', sujet, `${texte}\n\nOuvrir : ${siteUrl(env)}/admin/#discussions/${h}`); };
  return actionFil({env, moi: me, droits, b, prevenir});
}
