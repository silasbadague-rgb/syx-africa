// Envoi d'un code à six chiffres par e-mail, pour deux usages seulement :
//   {usage: 'inscription', email}                      confirmer son adresse, une seule fois, à la création du compte
//   {usage: 'mdp', email} ou {usage: 'mdp', indicatif, numero}   choisir un nouveau mot de passe
// La connexion de tous les jours ne passe pas par ici : voir connexion.js.

import {json, ensure, readBody, now, canMail, sendMail, limite, adresseIp, HEURE, JOUR} from '../_base.js';
import {lettre} from '../_mail.js';
import {trouver, noterEssai, tropDepuisIp, empreinteCode, USAGES} from './_identifiants.js';

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  if (!canMail(env)) return json({erreur: 'sans-email'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  if (!USAGES.includes(b.usage)) return json({erreur: 'champs'}, 400);
  const inscription = b.usage === 'inscription';
  if (tropDepuisIp(request, 'code', 60) || await limite(env, 'code-h', adresseIp(request), 60, HEURE) || await limite(env, 'code-j', adresseIp(request), 400, JOUR)) return json({erreur: 'trop'}, 429);

  await ensure(env.DB);
  const q = await trouver(env, inscription ? {email: b.email} : b);
  if (q.erreur) return json({erreur: q.erreur}, 400);
  if (inscription && q.compte) return json({erreur: q.compte.mdp ? 'compte-existe' : 'sans-mdp'}, 409);
  // Mot de passe oublié : la réponse est la même que le compte existe ou non
  if (!inscription && !q.compte) return json({ok: true});
  const email = inscription ? q.email : q.compte.email;
  if (!inscription) await noterEssai(env, q.compte.id, 'codes');

  const ref = inscription && /^[A-Z0-9-]{3,32}$/.test(String(b.ref || '').toUpperCase()) ? String(b.ref).toUpperCase() : null;
  const en = b.langue === 'en', t = now();
  const prev = await env.DB.prepare('SELECT envois, fenetre FROM codes WHERE email = ?').bind(email).first();
  const fresh = !prev || t - prev.fenetre > 3600e3;
  if (!fresh && prev.envois >= 5) return json({erreur: 'trop'}, 429);

  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0');
  await env.DB.prepare(`INSERT INTO codes (email, hash, expire, essais, envois, fenetre, ref, cree_le) VALUES (?, ?, ?, 0, 1, ?, ?, ?)
    ON CONFLICT(email) DO UPDATE SET hash = excluded.hash, expire = excluded.expire, essais = 0,
      envois = CASE WHEN ? THEN 1 ELSE codes.envois + 1 END, fenetre = CASE WHEN ? THEN excluded.fenetre ELSE codes.fenetre END,
      ref = COALESCE(codes.ref, excluded.ref)`)
    .bind(email, await empreinteCode(env, code, email, b.usage), t + 15 * 60e3, t, ref, t, fresh ? 1 : 0, fresh ? 1 : 0).run();

  // Volontairement sobre : le code en grand, sans bouton ni image à cliquer
  const m = lettre(env, inscription
    ? (en ? {en, banniere: false, titre: 'Confirm your email address', apercu: `${code} is your code. It is valid for 15 minutes.`, salut: 'Hello,', blocs: ['Thank you for joining SYX Africa. Here is the code to confirm your email address and create your account.', {code}, 'It is valid for 15 minutes. You will then choose your password, which you will use to sign in from now on.', {petit: 'If you did not request this code, you can simply ignore this email.'}]}
      : {en, banniere: false, titre: 'Confirmez votre adresse e-mail', apercu: `${code} est votre code. Il est valable 15 minutes.`, salut: 'Bonjour,', blocs: ['Merci de rejoindre SYX Africa. Voici le code qui confirme votre adresse e-mail et crée votre compte.', {code}, 'Il est valable 15 minutes. Vous choisirez ensuite votre mot de passe, qui vous servira à vous connecter.', {petit: 'Si vous n’avez pas demandé ce code, ignorez simplement cet e-mail.'}]})
    : (en ? {en, banniere: false, titre: 'Choose a new password', apercu: `${code} is your code. It is valid for 15 minutes.`, salut: 'Hello,', blocs: ['You asked to choose a new password for your SYX Africa account. Here is your code.', {code}, 'It is valid for 15 minutes.', {avis: 'For your security, never share this code with anyone, not even someone who says they are from SYX Africa.', ton: 'alerte'}, {petit: 'If you did not make this request, ignore this email: nothing changes on your account.'}]}
      : {en, banniere: false, titre: 'Choisissez un nouveau mot de passe', apercu: `${code} est votre code. Il est valable 15 minutes.`, salut: 'Bonjour,', blocs: ['Vous avez demandé à choisir un nouveau mot de passe pour votre compte SYX Africa. Voici votre code.', {code}, 'Il est valable 15 minutes.', {avis: 'Pour votre sécurité, ne communiquez ce code à personne, même à quelqu’un qui dit venir de SYX Africa.', ton: 'alerte'}, {petit: 'Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail : rien ne change sur votre compte.'}]}));
  const ok = await sendMail(env, email, en ? `${code} is your SYX Africa code` : `${code} est votre code SYX Africa`, m.text, m.html);
  if (!ok) return json({erreur: 'envoi'}, 502);
  // Ménage : codes de plus de 7 jours jamais confirmés
  if (Math.random() < 0.05) await env.DB.prepare('DELETE FROM codes WHERE cree_le < ? AND email NOT IN (SELECT email FROM comptes)').bind(t - 7 * 864e5).run();
  return json({ok: true});
}
