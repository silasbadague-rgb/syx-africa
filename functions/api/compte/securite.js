// Réglages de connexion d'une personne déjà connectée (Mon espace, Paramètres) :
//   {action: 'telephone', indicatif, numero}   ajouter ou changer son numéro
//   {action: 'mdp', actuel, mdp}               changer son mot de passe (« actuel » n'est pas demandé s'il n'y en a pas encore)

import {json, ensure, readBody, readSession} from '../_base.js';
import {lireTel, mdpRefuse, verifierMdp, compterEssai, poserMdp, prevenir, ouvrirSession} from './_identifiants.js';

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  await ensure(env.DB);
  const me = await readSession(request, env);
  if (!me) return json({connecte: false}, 401);
  const DB = env.DB, acces = await DB.prepare('SELECT telephone, mdp FROM identifiants WHERE compte_id = ?').bind(me.id).first() || {};

  if (b.action === 'telephone') {
    const tel = lireTel(b.indicatif, b.numero);
    if (!tel) return json({erreur: 'numero'}, 400);
    if (await DB.prepare('SELECT 1 FROM identifiants WHERE tel_cle = ? AND compte_id <> ?').bind(tel.cle, me.id).first()) return json({erreur: 'numero-pris'}, 409);
    await DB.prepare('INSERT INTO identifiants (compte_id, telephone, tel_cle) VALUES (?, ?, ?) ON CONFLICT (compte_id) DO UPDATE SET telephone = excluded.telephone, tel_cle = excluded.tel_cle')
      .bind(me.id, tel.telephone, tel.cle).run();
    return json({ok: true, telephone: tel.telephone});
  }
  if (b.action === 'mdp') {
    const faible = mdpRefuse(b.mdp, me.email, acces.telephone);
    if (faible) return json({erreur: faible}, 400);
    if (acces.mdp) {
      if (!await compterEssai(env, me.id)) return json({erreur: 'trop-mdp'}, 429);
      if (!await verifierMdp(b.actuel, acces.mdp)) return json({erreur: 'actuel'}, 400);
    }
    await poserMdp(env, me.id, b.mdp);
    await DB.prepare('DELETE FROM sessions WHERE compte_id = ?').bind(me.id).run();
    if (acces.mdp) await prevenir(env, me, b.langue === 'en');
    return ouvrirSession(env, me.id);
  }
  return json({erreur: 'champs'}, 400);
}
