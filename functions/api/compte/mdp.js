// Nouveau mot de passe après « Mot de passe oublié » : le code reçu par e-mail, puis le mot de passe choisi.
// Sert aussi aux comptes créés avant l'arrivée des mots de passe. Les autres appareils sont déconnectés.

import {json, ensure, readBody} from '../_base.js';
import {trouver, mdpRefuse, verifierCode, userCode, poserMdp, prevenir, ouvrirSession} from './_identifiants.js';

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  await ensure(env.DB);
  const q = await trouver(env, b);
  if (q.erreur) return json({erreur: q.erreur}, 400);
  const c = q.compte;
  const refus = await verifierCode(env, c && c.email, b.code, 'mdp'); if (refus) return refus;
  const faible = mdpRefuse(b.mdp, c.email, c.telephone);
  if (faible) return json({erreur: faible}, 400);
  if (!await userCode(env, c.email)) return json({erreur: 'expire'}, 400);
  await poserMdp(env, c.id, b.mdp);
  await env.DB.prepare('DELETE FROM sessions WHERE compte_id = ?').bind(c.id).run();
  if (c.mdp) await prevenir(env, c, b.langue === 'en');
  return ouvrirSession(env, c.id);
}
