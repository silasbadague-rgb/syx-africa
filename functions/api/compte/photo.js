// Sa photo de profil : POST /api/compte/photo {image: 'data:image/jpeg;base64,…'}, ou {image: null} pour la retirer.
import {json, ensure, readBody, readSession, limite, JOUR} from '../_base.js';
import {enregistrePhoto} from '../equipe/_fichiers.js';
export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request, 250000); if (err) return err;
  await ensure(env.DB);
  const me = await readSession(request, env); if (!me) return json({connecte: false}, 401);
  if (await limite(env, 'photo', String(me.id), 15, JOUR)) return json({erreur: 'trop'}, 429);
  return enregistrePhoto(env.DB, me.id, b.image);
}
