// Ambassadeurs : ce que partagent l'espace du fondateur (/api/admin/action) et l'espace membre (/api/compte/moi).
// Une candidature envoyée depuis la page publique, sans compte, attend dans « participations » (type 'ambassadeur').
// Elle rejoint le compte de la personne dès qu'un compte existe avec la même adresse, confirmée par code.

import {now, randCode, siteUrl, logJ, sendMail, salut, nomComplet} from '../_base.js';
import {lettre} from '../_mail.js';

// Accès donné automatiquement à chaque ambassadeur accepté : les fiches de son pays, en mode validation
export const AMB_RUBRIQUES = ['evenements', 'ecoles'];

const ecrire = (env, c, fr, en) => { const e = c.langue === 'en', x = e ? en : fr; const m = lettre(env, {...x, en: e, salut: salut(nomComplet(c), e, c.civilite), blocs: x.blocs.filter(Boolean)}); return sendMail(env, c.email, x.sujet, m.text, m.html); };

/* Accepte la candidature du compte c : code de la carte, accès aux fiches de son pays, e-mail de bienvenue */
export const accepterAmbassadeur = async (env, c, msg, qui = 'Fondateur') => {
  const DB = env.DB, t = now(), site = siteUrl(env), pays = /^[A-Z]{2}$/.test(c.pays || '');
  let code; for (let i = 0; i < 8; i++) { code = `SYX-${pays ? c.pays : 'AF'}-${randCode(4)}`; if (!await DB.prepare('SELECT 1 FROM ambassadeurs WHERE code = ?').bind(code).first()) break; }
  // Une seule acceptation à la fois : si deux pages s'ouvrent ensemble, la seconde ne change rien
  const r = await DB.prepare("UPDATE ambassadeurs SET statut = 'accepte', code = ?, decide_le = ?, accepte_le = ?, message = ? WHERE compte_id = ? AND statut = 'candidature'").bind(code, t, t, msg || null, c.id).run();
  if (!r.meta.changes) return null;
  // Accès automatique aux événements et aux écoles de son pays, chaque proposition passant par le fondateur
  const acces = pays && !await DB.prepare('SELECT 1 FROM equipe WHERE compte_id = ?').bind(c.id).first();
  if (acces) await DB.prepare("INSERT INTO equipe (compte_id, role, rubriques, mode, ajoute_le, note, poste, pays) VALUES (?, 'contributeur', ?, 'validation', ?, ?, NULL, ?)")
    .bind(c.id, JSON.stringify(AMB_RUBRIQUES), t, 'Accès automatique d\'ambassadeur', c.pays).run();
  await ecrire(env, c,
    {sujet: 'Bienvenue parmi les ambassadeurs SYX Africa', titre: 'Bienvenue parmi les ambassadeurs', apercu: 'Votre candidature est acceptée. Voici votre code d’ambassadeur.', blocs: [
      'Merci pour votre candidature. Nous avons le plaisir de vous annoncer qu’elle est acceptée : vous faites désormais partie des ambassadeurs SYX Africa.', msg,
      {recap: [['Votre code', code], ['Votre lien de parrainage', `${site}/?ref=${code}`]], titre: 'Vos informations d’ambassadeur'},
      'Votre carte, vos filleuls et vos points vous attendent dans votre espace.', {bouton: ['Ouvrir mon espace', `${site}/espace/`]},
      acces ? 'Vous pouvez aussi mettre à jour les événements, les portes ouvertes et les écoles de votre pays depuis la rubrique « Contribuer » de votre espace. Chaque mise à jour publiée après validation vous rapporte les points d’une contribution.' : '',
      {avis: 'Pour rappel, un ambassadeur ne demande jamais d’argent, à personne.'}]},
    {sujet: 'Welcome to the SYX Africa ambassadors', titre: 'Welcome to the ambassadors', apercu: 'Your application has been accepted. Here is your ambassador code.', blocs: [
      'Thank you for your application. We are pleased to tell you that it has been accepted: you are now a SYX Africa ambassador.', msg,
      {recap: [['Your code', code], ['Your referral link', `${site}/?ref=${code}`]], titre: 'Your ambassador details'},
      'Your card, your referrals and your points are waiting for you in your space.', {bouton: ['Open my space', `${site}/espace/`]},
      acces ? 'You can also update the events, open days and schools of your country from the "Contribute" section of your space. Each update published after review earns you the points of a contribution.' : '',
      {avis: 'As a reminder, an ambassador never asks anyone for money.'}]});
  await logJ(env, qui, 'Ambassadeur accepté', `${c.prenom} ${c.nom || ''} · ${code}`);
  return code;
};

/* Candidature déposée sans compte, puis acceptée : il reste à créer le compte, qui porte la carte, le lien et les points */
export const inviterAmbassadeur = (env, c, msg) => { const b = `${siteUrl(env)}/espace/?creer=1`; return ecrire(env, c,
  {sujet: 'Votre candidature est acceptée, une dernière étape', titre: 'Bienvenue parmi les ambassadeurs', apercu: 'Créez votre compte pour recevoir votre carte d’ambassadeur.', blocs: [
    'Merci pour votre candidature. Nous avons le plaisir de vous annoncer qu’elle est acceptée.', msg,
    `Il reste une étape : créez votre compte avec cette même adresse e-mail (${c.email}). Votre carte, votre lien personnel et vos points y apparaîtront aussitôt.`,
    {bouton: ['Créer mon compte', b]}, {avis: 'Pour rappel, un ambassadeur ne demande jamais d’argent, à personne.'}]},
  {sujet: 'Your application is accepted, one last step', titre: 'Welcome to the ambassadors', apercu: 'Create your account to receive your ambassador card.', blocs: [
    'Thank you for your application. We are pleased to tell you that it has been accepted.', msg,
    `One step remains: create your account with this same email address (${c.email}). Your card, your personal link and your points will appear there straight away.`,
    {bouton: ['Create my account', b]}, {avis: 'As a reminder, an ambassador never asks anyone for money.'}]}); };

export const refuserAmbassadeur = (env, c, msg) => { const b = `${siteUrl(env)}/espace/`; return ecrire(env, c,
  {sujet: 'Votre candidature au programme Ambassadeurs', titre: 'Merci pour votre candidature', blocs: [
    'Merci sincèrement pour votre candidature et pour l’intérêt que vous portez à SYX Africa. Après examen, nous ne pouvons pas la retenir pour le moment.', msg,
    'Cette décision n’enlève rien à votre engagement. Vous pourrez déposer une nouvelle candidature plus tard depuis votre espace, et nous la lirons avec la même attention.', {bouton: ['Ouvrir mon espace', b]}]},
  {sujet: 'Your application to the Ambassadors programme', titre: 'Thank you for your application', blocs: [
    'Thank you sincerely for your application and for your interest in SYX Africa. After careful review, we are unable to accept it at this time.', msg,
    'This decision takes nothing away from your commitment. You may apply again later from your space, and we will read your application with the same care.', {bouton: ['Open my space', b]}]}); };

/* Rattache au compte la candidature déposée sans compte avec la même adresse. Rend true si quelque chose a changé. */
export const rattacherCandidature = async (env, c) => {
  const DB = env.DB, p = await DB.prepare("SELECT * FROM participations WHERE type = 'ambassadeur' AND email = ? AND statut IN ('nouveau', 'accepte') ORDER BY (statut = 'accepte') DESC, cree_le DESC LIMIT 1").bind(c.email).first();
  if (!p) return false;
  const r = await DB.prepare(`INSERT INTO ambassadeurs (compte_id, statut, formulaire, candidate_le) VALUES (?, 'candidature', ?, ?)
    ON CONFLICT(compte_id) DO UPDATE SET statut = 'candidature', formulaire = excluded.formulaire, candidate_le = excluded.candidate_le, decide_le = NULL, message = NULL WHERE ambassadeurs.statut = 'refuse'`)
    .bind(c.id, p.donnees, p.cree_le).run();
  await DB.prepare("DELETE FROM participations WHERE type = 'ambassadeur' AND email = ? AND statut IN ('nouveau', 'accepte')").bind(c.email).run();
  if (!r.meta.changes) return false;
  if (p.statut === 'accepte') await accepterAmbassadeur(env, c, p.message);
  return true;
};
