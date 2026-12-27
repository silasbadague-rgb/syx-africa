// Création du compte, dernière étape : le code reçu par e-mail, le profil, le numéro et le mot de passe choisi.
// Le compte est rattaché à l'ambassadeur dont le lien a été utilisé, puis la session s'ouvre.

import {json, ensure, readBody, now, today, clean, validEmail, CATEGORIES, notify, logJ, civilite, nomSansLien} from '../_base.js';
import {lireTel, hacher, mdpRefuse, verifierCode, userCode, ouvrirSession} from './_identifiants.js';

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  const email = clean(b.email, 254).toLowerCase(), prenom = nomSansLien(b.prenom, 60);
  if (!validEmail(email)) return json({erreur: 'email'}, 400);
  if (!prenom) return json({erreur: 'champs'}, 400);
  // Sans numéro seulement si la personne l'a choisi (numéro familial déjà utilisé par un autre compte)
  const tel = b.sans_numero === true ? null : lireTel(b.indicatif, b.numero);
  if (!tel && b.sans_numero !== true) return json({erreur: 'numero'}, 400);
  const faible = mdpRefuse(b.mdp, email, tel && tel.telephone);
  if (faible) return json({erreur: faible}, 400);

  await ensure(env.DB);
  const DB = env.DB;
  const refus = await verifierCode(env, email, b.code, 'inscription'); if (refus) return refus;
  if (await DB.prepare('SELECT 1 FROM comptes WHERE email = ?').bind(email).first()) return json({erreur: 'compte-existe'}, 409);
  if (tel && await DB.prepare('SELECT 1 FROM identifiants WHERE tel_cle = ?').bind(tel.cle).first()) return json({erreur: 'numero-pris'}, 409);
  const mdp = await hacher(b.mdp);
  if (!await userCode(env, email)) return json({erreur: 'expire'}, 400);

  // Le parrainage ne compte que si le code appartient à un ambassadeur accepté, et jamais pour soi-même
  const garde = await DB.prepare('SELECT ref FROM codes WHERE email = ?').bind(email).first();
  let ref = (garde && garde.ref) || (/^[A-Z0-9-]{3,32}$/.test(String(b.ref || '').toUpperCase()) ? String(b.ref).toUpperCase() : null);
  if (ref && !await DB.prepare("SELECT 1 FROM ambassadeurs WHERE code = ? AND statut = 'accepte'").bind(ref).first()) ref = null;

  const t = now();
  await DB.batch([
    DB.prepare('INSERT INTO comptes (email, prenom, nom, pays, ville, categorie, ref, langue, cree_le, jour_inscription, derniere_visite, civilite) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(email, prenom, nomSansLien(b.nom, 60) || null, clean(b.pays, 2).toUpperCase() || null, clean(b.ville, 60) || null, CATEGORIES[b.categorie] ? b.categorie : 'autre', ref, b.langue === 'en' ? 'en' : 'fr', t, today(t), t, civilite(b.civilite)),
    DB.prepare('INSERT INTO identifiants (compte_id, telephone, tel_cle, mdp, mdp_le) SELECT id, ?, ?, ?, ? FROM comptes WHERE email = ?')
      .bind(tel && tel.telephone, tel && tel.cle, mdp, t, email)
  ]);
  const compte = await DB.prepare('SELECT id FROM comptes WHERE email = ?').bind(email).first();
  await logJ(env, `${prenom} (${email})`, 'Compte créé', ref ? `invité par ${ref}` : '');
  await notify(env, 'inscriptions', 'Nouveau compte SYX Africa', `${prenom} (${email}) vient de créer un compte${ref ? `, avec le lien de l'ambassadeur ${ref}` : ''}.`);
  return ouvrirSession(env, compte.id, {nouveau: true});
}
