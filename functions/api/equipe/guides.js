// Les guides partagés avec le membre de l'équipe connecté, et seulement ceux-là (voir _guides.js).
//   GET /api/equipe/guides → {guides: [{cle, titre, texte}]}

import {json, ensure, readSession} from '../_base.js';
import {guidesPour, lireGuides} from './_guides.js';

export async function onRequestGet({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  await ensure(env.DB);
  const me = await readSession(request, env); if (!me) return json({connecte: false}, 401);
  // Relu à chaque demande : un guide retiré par le fondateur disparaît tout de suite
  const L = await lireGuides(env.DB, await guidesPour(env.DB, me.id));
  return json({guides: L.map(({cle, titre, texte}) => ({cle, titre, texte}))});
}
