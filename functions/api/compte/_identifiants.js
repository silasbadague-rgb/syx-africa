// Outils des comptes : numéro de téléphone, mot de passe, codes de confirmation et ouverture de session.
// Trois parcours distincts s'en servent :
//   - créer un compte      : code (usage « inscription »), verifier, puis inscription ;
//   - se connecter         : connexion (e-mail ou numéro, avec le mot de passe), sans aucun code ;
//   - mot de passe oublié  : code (usage « mdp »), verifier, puis mdp.
// Ce fichier n'exporte aucun gestionnaire de requête : il ne crée donc aucune adresse.

import {json, sha, now, today, clean, validEmail, same, randToken, cookieFor, SESSION_DAYS, sendMail, salut, nomComplet, siteUrl} from '../_base.js';
import {lettre} from '../_mail.js';

/* ----- Numéro de téléphone : indicatif du pays + numéro national -----
   `telephone` est le numéro à afficher et à appeler (+237699…). `cle` sert à retrouver le compte :
   elle ignore les zéros de tête, pour que « 0612… » et « 612… » désignent la même personne. */
const GARDE_ZERO = ['225', '229', '241', '242', '39']; // pays où le zéro de tête fait partie du numéro international
export const lireTel = (indicatif, numero) => {
  const ind = String(indicatif ?? '').replace(/\D/g, ''), nat = String(numero ?? '').replace(/\D/g, ''), court = nat.replace(/^0+/, '');
  if (!/^[1-9]\d{0,2}$/.test(ind) || court.length < 6 || nat.length > 13 || (ind + court).length > 15) return null;
  return {telephone: '+' + ind + (GARDE_ZERO.includes(ind) ? nat : court), cle: ind + court};
};

/* ----- Compte désigné par une adresse e-mail ou par un numéro ----- */
const COMPTE_SQL = 'SELECT c.*, i.telephone, i.mdp FROM comptes c LEFT JOIN identifiants i ON i.compte_id = c.id WHERE ';
export const trouver = async (env, b) => {
  if (b.numero) {
    const tel = lireTel(b.indicatif, b.numero);
    if (!tel) return {erreur: 'numero'};
    return {compte: await env.DB.prepare(COMPTE_SQL + 'i.tel_cle = ?').bind(tel.cle).first()};
  }
  const email = clean(b.email, 254).toLowerCase();
  if (!validEmail(email)) return {erreur: 'email'};
  return {email, compte: await env.DB.prepare(COMPTE_SQL + 'c.email = ?').bind(email).first()};
};

/* ----- Mot de passe : jamais gardé en clair, seulement une empreinte salée (PBKDF2) -----
   100 000 tours est le maximum accepté par Cloudflare. Le nombre est noté dans l'empreinte :
   on pourra le changer plus tard sans invalider les mots de passe existants. */
const TOURS = 100000;
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const deriver = async (mdp, sel, tours) => {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(mdp.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(sel), iterations: tours}, k, 256));
};
export const hacher = async mdp => { const sel = hex(crypto.getRandomValues(new Uint8Array(16))); return `pbkdf2$${TOURS}$${sel}$${await deriver(mdp, sel, TOURS)}`; };
export const verifierMdp = async (mdp, garde) => {
  // Compte inconnu : même calcul quand même, pour que le temps de réponse ne dise pas si le compte existe
  const [, tours, sel, h] = (garde || `pbkdf2$${TOURS}$00$00`).split('$');
  return same(await deriver(String(mdp ?? '').slice(0, 128), sel, Number(tours)), h);
};
const FAIBLES = ['12345678', '123456789', '1234567890', '87654321', 'password', 'password1', 'motdepasse', 'azertyui', 'azertyuiop', 'qwertyui', 'qwertyuiop', 'syxafrica'];
export const mdpRefuse = (mdp, email, telephone) => {
  if (typeof mdp !== 'string' || mdp.length < 8) return 'mdp-court';
  if (mdp.length > 128) return 'mdp-long';
  const m = mdp.toLowerCase(), chiffres = mdp.replace(/\D/g, '');
  if (FAIBLES.includes(m) || /^(.)\1+$/.test(m) || (email && (m === email || m === email.split('@')[0]))) return 'mdp-faible';
  if (telephone && /^[\d\s+]+$/.test(mdp) && telephone.endsWith(chiffres.replace(/^0+/, ''))) return 'mdp-faible';
  return null;
};

/* Dix essais de mot de passe par quart d'heure et par compte. Rend false quand la limite est atteinte. */
const ESSAIS = 10, FENETRE = 15 * 60e3;
export const compterEssai = async (env, id) => {
  const t = now(), debut = t - FENETRE;
  const r = await env.DB.prepare(`UPDATE identifiants SET essais = CASE WHEN fenetre < ? THEN 1 ELSE essais + 1 END, fenetre = CASE WHEN fenetre < ? THEN ? ELSE fenetre END
    WHERE compte_id = ? AND (essais < ? OR fenetre < ?)`).bind(debut, debut, t, id, ESSAIS, debut).run();
  return r.meta.changes > 0;
};
/* Garde la trace d'un mauvais mot de passe (quoi : 'mdp') ou d'un code demandé ('codes'), pour l'alerte de l'espace fondateur */
export const noterEssai = async (env, id, quoi) => {
  const c = quoi === 'codes' ? 'codes' : 'mdp', t = now();
  try {
    await env.DB.prepare(`INSERT INTO essais_mdp (compte_id, jour, ${c}, dernier) VALUES (?, ?, 1, ?) ON CONFLICT (compte_id, jour) DO UPDATE SET ${c} = ${c} + 1, dernier = excluded.dernier`).bind(id, today(t), t).run();
    if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM essais_mdp WHERE jour < ?').bind(today(t - 60 * 864e5)).run();
  } catch (e) {}
};
export const oublierEssais = (env, id) => env.DB.prepare('UPDATE identifiants SET essais = 0 WHERE compte_id = ?').bind(id).run();
export const poserMdp = async (env, id, mdp) => env.DB.prepare(`INSERT INTO identifiants (compte_id, mdp, mdp_le) VALUES (?, ?, ?)
  ON CONFLICT (compte_id) DO UPDATE SET mdp = excluded.mdp, mdp_le = excluded.mdp_le, essais = 0`).bind(id, await hacher(mdp), now()).run();

// Prévient la personne par e-mail que son mot de passe a changé
export const prevenir = (env, c, en) => {
  const m = lettre(env, en ? {en, titre: 'Your password has been changed', apercu: 'A security notice about your SYX Africa account.', salut: salut(nomComplet(c), true, c.civilite), blocs: [
    'For your security, we are letting you know that the password of your SYX Africa account has just been changed.', 'If it was you, there is nothing more to do.',
    {avis: 'If it was not you, open the sign-in page and tap "Forgot password?" to choose a new one straight away.', ton: 'alerte'}, {bouton: ['Open the sign-in page', `${siteUrl(env)}/espace/`], ton: 'nuit'}]}
    : {en, titre: 'Votre mot de passe a été changé', apercu: 'Une information de sécurité sur votre compte SYX Africa.', salut: salut(nomComplet(c), false, c.civilite), blocs: [
    'Pour votre sécurité, nous vous informons que le mot de passe de votre compte SYX Africa vient d’être changé.', 'Si c’est bien vous, vous n’avez rien à faire.',
    {avis: 'Si ce n’est pas vous, ouvrez la page de connexion et touchez « Mot de passe oublié ? » pour en choisir un nouveau sans attendre.', ton: 'alerte'}, {bouton: ['Ouvrir la page de connexion', `${siteUrl(env)}/espace/`], ton: 'nuit'}]});
  return sendMail(env, c.email, en ? 'Your SYX Africa password has been changed' : 'Le mot de passe de votre compte SYX Africa a été changé', m.text, m.html).catch(() => false);
};

/* Limite par adresse IP (large : beaucoup de téléphones partagent la même chez les opérateurs) */
const vues = new Map();
export const tropDepuisIp = (request, quoi, max) => {
  const k = quoi + '|' + (request.headers.get('cf-connecting-ip') || ''), t = now(), L = (vues.get(k) || []).filter(x => t - x < 3600e3);
  if (L.length >= max) return true;
  L.push(t); if (vues.size > 5000) vues.clear(); vues.set(k, L);
  return false;
};

/* ----- Codes à six chiffres : un code demandé pour un usage ne sert pas pour l'autre ----- */
export const USAGES = ['inscription', 'mdp'];
export const empreinteCode = (env, code, email, usage) => sha([code, email, usage, env.ADMIN_KEY || ''].join('|'));
// Rend null si le code est bon, sinon l'erreur à renvoyer. Cinq essais par code, comptés avant la comparaison.
export const verifierCode = async (env, email, code, usage) => {
  code = String(code ?? '').replace(/\D/g, '');
  if (!email || code.length !== 6 || !USAGES.includes(usage)) return json({erreur: 'code'}, 400);
  const row = await env.DB.prepare('SELECT hash, expire FROM codes WHERE email = ?').bind(email).first();
  if (!row) return json({erreur: 'code'}, 400);
  if (row.expire < now()) return json({erreur: 'expire'}, 400);
  const r = await env.DB.prepare('UPDATE codes SET essais = essais + 1 WHERE email = ? AND essais < 5').bind(email).run();
  if (!r.meta.changes) return json({erreur: 'trop-code'}, 429);
  if (!same(await empreinteCode(env, code, email, usage), row.hash)) return json({erreur: 'code'}, 400);
  await env.DB.prepare('UPDATE codes SET essais = 0 WHERE email = ? AND hash = ?').bind(email, row.hash).run();
  return null;
};
// Un code ne sert qu'une fois : rend false s'il vient d'être utilisé par une autre demande
export const userCode = async (env, email) => (await env.DB.prepare('UPDATE codes SET expire = 0 WHERE email = ? AND expire > ?').bind(email, now()).run()).meta.changes > 0;

/* ----- Ouverture de la session, à la fin de chacun des trois parcours ----- */
export const ouvrirSession = async (env, id, corps = {}) => {
  const token = randToken(), t = now();
  // Dit seulement ici, une fois le mot de passe ou le code vérifié : personne d'autre n'apprend qu'un compte est suspendu
  const s = await env.DB.prepare('SELECT jusqu, motif FROM suspensions WHERE compte_id = ? AND jusqu > ?').bind(id, t).first();
  if (s) return json({erreur: 'suspendu', jusqu: s.jusqu, motif: s.motif}, 403);
  await env.DB.batch([
    env.DB.prepare('INSERT INTO sessions (hash, compte_id, expire) VALUES (?, ?, ?)').bind(await sha(token), id, t + SESSION_DAYS * 864e5),
    env.DB.prepare('INSERT OR IGNORE INTO visites (compte_id, jour) VALUES (?, ?)').bind(id, today(t)),
    env.DB.prepare('UPDATE comptes SET derniere_visite = ? WHERE id = ?').bind(t, id),
    env.DB.prepare('DELETE FROM sessions WHERE expire < ?').bind(t)
  ]);
  return json({ok: true, ...corps}, 200, {'set-cookie': cookieFor(token, SESSION_DAYS * 86400)});
};
