// Réponses aux messages de la page Contact, pour le fondateur (/admin) et pour l'équipe (tâche « messages » de /espace).
// qui : {nom, adresse} — le nom gardé avec la réponse, et l'adresse d'envoi voulue (FONDATEUR ou CONTACT).
import {json, now, clean, cleanLong, sendMail, salut, nomComplet, expediteur, tachesDe, siteUrl, limite, JOUR} from './_base.js';
import {lettre} from './_mail.js';

const DEJA = {erreur: 'deja', detail: 'ce message a déjà été traité. Rechargez la page.'};
const fini = (env, id, qui, via, reponse) => env.DB.prepare("UPDATE participations SET statut = 'repondu', message = ?, decide_le = ?, repondu_par = ?, repondu_via = ? WHERE id = ?").bind(reponse, now(), qui, via, id).run();

export const repondre = async (env, p, texte, qui) => {
  if (p.statut !== 'nouveau') return json(DEJA, 409);
  const d = JSON.parse(p.donnees), reponse = cleanLong(texte, 5000), en = p.langue === 'en';
  if (!reponse) return json({erreur: 'champs', detail: 'écrivez d\'abord votre réponse'}, 400);
  if (!p.email) return json({erreur: 'contact', detail: 'cette personne n\'a pas laissé d\'e-mail'}, 400);
  // Le message est réservé une minute, pour que deux personnes ne répondent pas en même temps
  const t = now();
  const pris = await env.DB.prepare("UPDATE participations SET decide_le = ? WHERE id = ? AND statut = 'nouveau' AND (decide_le IS NULL OR decide_le < ?)").bind(t, p.id, t - 6e4).run();
  if (!pris.meta.changes) return json(DEJA, 409);
  const m = lettre(env, {en, titre: en ? 'Our reply to your message' : 'Notre réponse à votre message', salut: salut(d.nom, en), blocs: [reponse, {petit: `${en ? 'Your message:' : 'Votre message :'}\n${d.message}`}], banniere: false});
  // Le message n'est marqué « répondu » que si l'e-mail est vraiment parti
  const exp = await expediteur(env, qui.adresse);
  const parti = await sendMail(env, p.email, en ? 'Your message to SYX Africa' : 'Votre message à SYX Africa', m.text, m.html, exp.repondreA, exp.adresse).catch(() => false);
  if (!parti) {
    await env.DB.prepare("UPDATE participations SET decide_le = NULL WHERE id = ? AND statut = 'nouveau'").bind(p.id).run();
    return json({erreur: 'mail', detail: 'l\'e-mail n\'est pas parti. Votre texte est toujours là : réessayez dans un moment.'}, 502);
  }
  await fini(env, p.id, qui.nom, 'site', reponse);
  return json({ok: true, expediteur: exp.adresse});
};

// Réponse envoyée depuis une messagerie : le site ne peut pas la voir, on la note donc à la main
export const dejaRepondu = async (env, p, par) => {
  if (p.statut !== 'nouveau') return json(DEJA, 409);
  await fini(env, p.id, clean(par, 80), 'mail', null);
  return json({ok: true});
};

/* Un nouveau message : un e-mail à chaque personne de l'équipe qui a la tâche « messages ».
   Ni le nom ni le texte du visiteur n'y sont écrits : ils se lisent dans l'espace, tant que l'accès est ouvert.
   Vingt e-mails par jour et par personne au plus, pour garder l'envoi gratuit de Brevo aux codes de connexion. */
const AVIS_PAR_JOUR = 20;
export const prevenirEquipe = async env => {
  const r = await env.DB.prepare('SELECT e.poste, e.taches, c.id, c.prenom, c.nom, c.email, c.langue, c.civilite FROM equipe e JOIN comptes c ON c.id = e.compte_id').all();
  await Promise.all(r.results.filter(x => x.email && tachesDe(x).includes('messages')).map(async c => {
    if (await limite(env, 'avis-message', String(c.id), AVIS_PAR_JOUR, JOUR)) return;
    const en = c.langue === 'en', lien = siteUrl(env) + '/espace/#poste';
    const m = lettre(env, {en, banniere: false, titre: en ? 'A new message is waiting' : 'Un nouveau message vous attend', salut: salut(nomComplet(c), en, c.civilite), blocs: [
      en ? 'Someone has just written to SYX Africa from the Contact page. You can read the message and reply from your space, under "My role".' : 'Une personne vient d\u2019écrire à SYX Africa depuis la page Contact. Vous pouvez lire son message et lui répondre depuis votre espace, dans « Mon poste ».',
      {bouton: [en ? 'Read the message' : 'Lire le message', lien]}]});
    await sendMail(env, c.email, en ? 'New message on SYX Africa' : 'Nouveau message sur SYX Africa', m.text, m.html).catch(() => {});
  }));
};
