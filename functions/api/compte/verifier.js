// Vérifie le code reçu par e-mail avant de demander le mot de passe. Le code reste valable
// jusqu'à l'étape suivante (inscription.js ou mdp.js), qui le reçoit de nouveau et le consomme.

import {json, ensure, readBody} from '../_base.js';
import {trouver, verifierCode, lireTel} from './_identifiants.js';

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  await ensure(env.DB);
  const inscription = b.usage === 'inscription';
  const q = await trouver(env, inscription ? {email: b.email} : b);
  if (q.erreur) return json({erreur: q.erreur}, 400);
  const refus = await verifierCode(env, inscription ? q.email : q.compte && q.compte.email, b.code, b.usage);
  if (refus) return refus;
  // Numéro déjà pris : on ne le dit qu'à une personne qui vient de confirmer son adresse
  if (inscription && b.numero) {
    const tel = lireTel(b.indicatif, b.numero);
    if (!tel) return json({erreur: 'numero'}, 400);
    if (await env.DB.prepare('SELECT 1 FROM identifiants WHERE tel_cle = ?').bind(tel.cle).first()) return json({erreur: 'numero-pris'}, 409);
  }
  return json({ok: true});
}
