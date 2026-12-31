// Connexion : {email, mdp} ou {indicatif, numero, mdp}. Aucun code n'est envoyé.
// Un compte créé avant l'arrivée des mots de passe reçoit « sans-mdp » : la page lui propose alors d'en choisir un.

import {json, ensure, readBody, limite, adresseIp, HEURE} from '../_base.js';
import {trouver, verifierMdp, compterEssai, noterEssai, oublierEssais, tropDepuisIp, ouvrirSession} from './_identifiants.js';

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  if (tropDepuisIp(request, 'connexion', 150) || await limite(env, 'connexion', adresseIp(request), 150, HEURE)) return json({erreur: 'trop'}, 429);
  await ensure(env.DB);
  const q = await trouver(env, b);
  if (q.erreur) return json({erreur: q.erreur}, 400);
  const c = q.compte;
  if (c && !c.mdp) return json({erreur: 'sans-mdp'}, 409);
  if (c && !await compterEssai(env, c.id)) { await noterEssai(env, c.id, 'mdp'); return json({erreur: 'trop-mdp'}, 429); }
  if (!await verifierMdp(b.mdp, c && c.mdp) || !c) { if (c) await noterEssai(env, c.id, 'mdp'); return json({erreur: 'identifiants'}, 401); }
  await oublierEssais(env, c.id);
  return ouvrirSession(env, c.id);
}
