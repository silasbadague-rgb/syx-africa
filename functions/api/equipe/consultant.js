// Ce que le consultant enregistre depuis son espace (rubrique « Mon poste » de /espace). La lecture passe par equipe/poste.js.
//   POST /api/equipe/consultant {genre, op, …}   voir _consultant.js

import {json, ensure, readBody, readSession, tachesDe, notify, limite, JOUR, siteUrl} from '../_base.js';
import {actionConsultant} from './_consultant.js';

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request, 1e5); if (err) return err;
  await ensure(env.DB);
  const me = await readSession(request, env);
  if (!me) return json({connecte: false}, 401);
  // Relu à chaque demande : un accès retiré par le fondateur s'arrête tout de suite
  const eq = await env.DB.prepare('SELECT * FROM equipe WHERE compte_id = ?').bind(me.id).first();
  if (!tachesDe(eq).includes('consultant')) return json({erreur: 'acces'}, 403);
  if (await limite(env, 'consultant', String(me.id), 400, JOUR)) return json({erreur: 'trop'}, 429);
  return actionConsultant({env, me, b, prevenir: (sujet, texte) => notify(env, 'propositions', sujet, `${texte}\n\nRépondre : ${siteUrl(env)}/admin/#membres/consultants`)});
}
