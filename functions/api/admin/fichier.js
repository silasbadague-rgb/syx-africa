// Un document joint, côté fondateur : GET ou POST /api/admin/fichier?id=&n=, clé ADMIN_KEY dans l'en-tête x-cle-admin.
import {ensure, adminCheck} from '../_base.js';
import {routeFichier} from '../equipe/_fichiers.js';
import {peutLire, FONDATEUR} from '../equipe/_fil.js';
const route = async ({request, env}) => {
  const deny = adminCheck(request, env); if (deny) return deny; await ensure(env.DB);
  return routeFichier({request, env, moiId: 0, acces: f => peutLire(env.DB, FONDATEUR, null, f)});
};
export const onRequestGet = route, onRequestPost = route;
