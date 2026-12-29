// Confirmation par e-mail d'une inscription aux alertes : personne ne peut inscrire l'adresse de quelqu'un d'autre.
// La demande est gardée 7 jours, puis effacée si la personne n'a pas touché le bouton de l'e-mail.
// Ce fichier n'exporte aucun gestionnaire de requête : il ne crée donc aucune adresse.
import {sendMail, siteUrl, canMail, limite, JOUR} from '../_base.js';
import {lettre} from '../_mail.js';

export const DUREE = 7 * JOUR;

/* Envoie l'e-mail de confirmation. Rend false s'il n'a pas pu partir : l'envoi du matin réessaie. */
export const demander = async (env, s, rattrapage = false) => {
  if (!canMail(env)) return false;
  // Au plus 5 par semaine vers une même adresse : le formulaire ne peut pas servir à inonder quelqu'un
  if (!rattrapage && await limite(env, 'confirmer', s.contact, 5, DUREE)) {
    await env.DB.prepare('UPDATE alertes SET confirmation_le = COALESCE(confirmation_le, ?) WHERE id = ?').bind(Date.now(), s.id).run(); // pas de nouvel essai le matin
    return true;
  }
  const en = s.langue === 'en', lien = `${siteUrl(env)}/api/alertes?ok=${s.jeton_ok}`;
  // Le nom écrit dans le formulaire n'est pas repris ici : il a pu être choisi par un inconnu
  const m = lettre(env, en ? {en, titre: 'Confirm your alerts', apercu: 'One tap to receive the opportunities that match you.', salut: 'Hello,', blocs: [
    'This address has just been signed up for SYX Africa alerts: scholarships, internships, jobs and courses chosen for you, at most twice a week.',
    'To receive them, please confirm that this is your address.', {bouton: ['Confirm my alerts', lien]},
    {petit: 'This link is valid for 7 days. If you did not ask for anything, simply ignore this message: you will not receive any alerts.'}]}
    : {en, titre: 'Confirmez vos alertes', apercu: 'Un seul geste pour recevoir les opportunités qui vous correspondent.', salut: 'Bonjour,', blocs: [
    'Cette adresse vient d’être inscrite aux alertes SYX Africa : des bourses, des stages, des emplois et des formations choisis pour vous, deux fois par semaine au plus.',
    'Pour les recevoir, confirmez que cette adresse est bien la vôtre.', {bouton: ['Confirmer mes alertes', lien]},
    {petit: 'Ce lien est valable 7 jours. Si vous n’avez rien demandé, ignorez simplement ce message : vous ne recevrez aucune alerte.'}]});
  const ok = await sendMail(env, s.contact, en ? 'Confirm your SYX Africa alerts' : 'Confirmez vos alertes SYX Africa', m.text, m.html).catch(() => false);
  if (ok) await env.DB.prepare('UPDATE alertes SET confirmation_le = ? WHERE id = ?').bind(Date.now(), s.id).run();
  return ok;
};

/* Demandes jamais confirmées : l'inscription est effacée, ou le changement oublié si la personne était déjà inscrite */
export const menage = env => {
  const t = Date.now() - DUREE;
  return env.DB.batch([
    env.DB.prepare('DELETE FROM alertes WHERE confirme = 0 AND demande_le < ?').bind(t),
    env.DB.prepare('UPDATE alertes SET attente = NULL, jeton_ok = NULL, demandeur = NULL, demande_le = NULL, confirmation_le = NULL WHERE confirme = 1 AND demande_le < ?').bind(t)
  ]);
};
