// Espace fondateur : toutes les réponses à l'enquête étudiants, avec les questions pour les lire.
// L'export Excel est fabriqué dans /admin à partir de cette lecture.
// GET /api/admin/enquete (clé ADMIN_KEY dans l'en-tête x-cle-admin)

import {json, adminCheck} from '../_base.js';
import {ensureEnquete, questions} from '../enquete.js';

export async function onRequestGet({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  await ensureEnquete(env.DB);
  const rows = await env.DB.prepare('SELECT id, cree_le, jour, langue, pays, reponses, contact FROM enquete ORDER BY cree_le DESC LIMIT 20000').all();
  return json({etat: 'ok', questions: await questions(env, request),
    reponses: rows.results.map(r => ({id: r.id, cree_le: r.cree_le, jour: r.jour, langue: r.langue, pays: r.pays, contact: r.contact, r: JSON.parse(r.reponses || '{}')}))});
}
