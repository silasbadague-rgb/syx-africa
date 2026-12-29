// Un document joint, morceau par morceau : GET ou POST /api/equipe/fichier?id=&n= (voir _fichiers.js).
import {json, ensure, readSession} from '../_base.js';
import {routeFichier} from './_fichiers.js';
import {groupesDe, peutLire} from './_fil.js';
const route = async ({request, env}) => {
  if (!env.DB) return json({erreur: 'sans-base'}, 503); await ensure(env.DB);
  const me = await readSession(request, env); if (!me) return json({connecte: false}, 401);
  const droits = await groupesDe(env.DB, me.id);
  return routeFichier({request, env, moiId: me.id, acces: f => peutLire(env.DB, me, droits, f)});
};
export const onRequestGet = route, onRequestPost = route;
