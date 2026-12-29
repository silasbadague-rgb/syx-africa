// Inscription aux alertes personnalisées (pays, niveau, rubriques, domaines ; par e-mail ou par WhatsApp).
//   GET  /api/alertes             dit au site si les alertes sont branchées (base DB liée)
//   GET  /api/alertes?stop=JETON  désinscription en un clic, depuis le lien de chaque alerte
//   GET  /api/alertes?ok=JETON    confirmation de l'adresse, depuis l'e-mail envoyé à l'inscription (voir _confirmer.js)
//   POST /api/alertes             {canal, contact, nom, pays, niveau, interets[], domaines[], langue}
//   POST /api/alertes             {action: 'desinscrire' | 'etat', canal, contact}   personne connectée, pour ses propres alertes
// Une inscription ne compte qu'une fois l'adresse confirmée. Celle d'un compte l'est déjà : pas de second e-mail.
import {readSession, readBody, nomSansLien, limite, adresseIp, HEURE, JOUR, ensure as ensureComptes} from '../_base.js';
import {json, ensure, clean, validEmail, phone, randToken} from './_commun.js';
import {demander, menage, DUREE} from './_confirmer.js';
import {SECURITE} from '../../_securite.js';

const INTS = ['bourses', 'emplois', 'formations', 'concours', 'entreprendre', 'actualites'];
const DOMS = ['sci', 'eco', 'sante', 'agri', 'dev'];
const hits = new Map(); // limite simple par adresse IP, gardée en mémoire par chaque serveur

const page = (titre, texte, {en = false, lien = ['/', 'SYX Africa'], status = 200} = {}) => new Response(`<!DOCTYPE html><html lang="${en ? 'en' : 'fr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${titre} · SYX Africa</title></head>
<body style="margin:0;background:#f3f5f9;font-family:system-ui,sans-serif;color:#141a26"><div style="max-width:520px;margin:40px auto;padding:0 14px"><div style="background:#102653;border-radius:16px 16px 0 0;padding:16px 24px;color:#fff;font-weight:700;font-size:18px"><img src="/logo-syx-africa-blanc.png" width="36" height="36" alt="" style="vertical-align:middle;margin-right:10px">SYX Africa</div>
<div style="background:#fff;border-radius:0 0 16px 16px;padding:24px"><h1 style="font-size:22px;color:#102653;margin:0 0 12px">${titre}</h1><p style="line-height:1.55;margin:0 0 20px">${texte}</p><p style="margin:0"><a href="${lien[0]}" style="display:inline-block;background:#102653;color:#fff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:12px">${lien[1]}</a></p></div></div></body></html>`, {status, headers: {...SECURITE, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer'}});

/* Touché dans l'e-mail : l'adresse est confirmée, avec les choix de la dernière demande */
const confirmer = async (env, jeton) => {
  const vieux = () => page('Lien déjà utilisé ou expiré', 'Si vous avez déjà confirmé votre adresse, tout est en ordre : vous n’avez rien à faire. Sinon, inscrivez-vous de nouveau sur le site.<br><br><span lang="en">This link has already been used or has expired. If you have already confirmed your address, there is nothing more to do. Otherwise, please sign up again.</span>', {lien: ['/#alertes', 'Recevoir les alertes'], status: 410});
  if (!env.DB || !/^[a-f0-9]{32}$/.test(jeton)) return vieux();
  await ensure(env.DB);
  const s = await env.DB.prepare('SELECT * FROM alertes WHERE jeton_ok = ?').bind(jeton).first();
  if (!s || s.demande_le < Date.now() - DUREE) return vieux();
  let c = null; try { c = s.attente ? JSON.parse(s.attente) : null; } catch (e) {}
  const v = c || s, en = v.langue === 'en';
  await env.DB.prepare(`UPDATE alertes SET confirme = 1, compte_id = COALESCE(demandeur, compte_id), nom = ?, pays = ?, niveau = ?, interets = ?, domaines = ?, langue = ?, maj_le = ?,
    attente = NULL, jeton_ok = NULL, demandeur = NULL, demande_le = NULL, confirmation_le = NULL WHERE id = ?`).bind(v.nom, v.pays, v.niveau, v.interets, v.domaines, v.langue, Date.now(), s.id).run();
  // Un membre qui change d'adresse ne reçoit pas ses alertes deux fois
  if (s.demandeur) await env.DB.prepare("DELETE FROM alertes WHERE canal = 'email' AND id <> ?1 AND (compte_id = ?2 OR contact = (SELECT email FROM comptes WHERE id = ?2))").bind(s.id, s.demandeur).run().catch(() => {});
  return en ? page('Your alerts are on', 'Thank you, your address is confirmed. You will receive the opportunities that match you, at most once a week. Each email has a link to unsubscribe.', {en, lien: ['/?lang=en', 'See the opportunities']})
    : page('Vos alertes sont activées', 'Merci, votre adresse est confirmée. Vous recevrez les opportunités qui vous correspondent, deux fois par semaine au plus. Chaque e-mail contient un lien pour vous désinscrire.', {lien: ['/', 'Voir les opportunités']});
};

export const onRequestGet = async ({request, env}) => {
  const q = new URL(request.url).searchParams, stop = q.get('stop');
  if (q.has('ok')) return confirmer(env, q.get('ok') || '');
  if (!stop) return json({ok: !!env.DB});
  if (!env.DB || !/^[a-f0-9]{32}$/.test(stop)) return page('Lien non valable', 'Ce lien de désinscription n’est pas valable. This unsubscribe link is not valid.');
  await ensure(env.DB);
  const r = await env.DB.prepare('DELETE FROM alertes WHERE jeton = ?').bind(stop).run();
  return page('Désinscription faite · Unsubscribed', r.meta && r.meta.changes
    ? 'Vous ne recevrez plus d’alertes de SYX Africa. Vous pouvez vous réinscrire à tout moment sur le site.<br><br>You will no longer receive SYX Africa alerts. You can sign up again at any time on the site.'
    : 'Cette inscription n’existe plus. This sign-up no longer exists.');
};

export const onRequestPost = async ({request, env}) => {
  const url = new URL(request.url), origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return json({erreur: 'origine'}, 403);
  if (!env.DB) return json({erreur: 'non_branche'}, 503);
  const ip = request.headers.get('cf-connecting-ip') || '?', t = Date.now();
  const l = (hits.get(ip) || []).filter(x => t - x < 3600e3); l.push(t); hits.set(ip, l); if (hits.size > 5000) hits.clear();
  if (l.length > 60) return json({erreur: 'trop'}, 429);
  const [b, err] = await readBody(request); if (err) return err;
  if (await limite(env, 'alertes', ip, 60, HEURE)) return json({erreur: 'trop'}, 429);
  if (b.site) return json({ok: true}); // champ piège laissé vide par les vrais visiteurs
  const canal = b.canal === 'whatsapp' ? 'whatsapp' : 'email';
  const contact = canal === 'email' ? clean(b.contact, 254).toLowerCase() : phone(b.contact);
  if (canal === 'email' ? !validEmail(contact) : !contact) return json({erreur: 'contact'}, 400);
  await ensure(env.DB); await ensureComptes(env.DB);
  const DB = env.DB, me = await readSession(request, env);
  // Le numéro du compte n'est pas vérifié, mais il est unique : il ne donne accès qu'aux alertes WhatsApp de ce numéro
  const sien = async () => !!me && (canal === 'email' ? contact === String(me.email).toLowerCase()
    : contact === phone(((await DB.prepare('SELECT telephone FROM identifiants WHERE compte_id = ?').bind(me.id).first()) || {}).telephone));
  const prev = await DB.prepare('SELECT * FROM alertes WHERE canal = ? AND contact = ?').bind(canal, contact).first();
  // Alertes gérées par ce compte : son adresse, ou une adresse que ce compte a inscrite et qui a été confirmée
  const gere = !!me && (await sien() || !!(prev && (prev.compte_id === me.id || (!prev.confirme && prev.demandeur === me.id))));

  if (b.action === 'desinscrire' || b.action === 'etat') {
    // Réservé à la personne connectée, et à ses propres alertes. Sans compte, on se désinscrit avec le lien de chaque e-mail :
    // sinon n'importe qui pourrait couper les alertes d'un autre.
    if (!me) return json({erreur: 'connexion'}, 401);
    if (b.action === 'etat') return json({ok: true, confirme: !!(gere && prev && prev.confirme)});
    if (!gere) return json({erreur: 'pas-a-vous'}, 403);
    await DB.prepare('DELETE FROM alertes WHERE canal = ? AND contact = ?').bind(canal, contact).run();
    return json({ok: true, desinscrit: true});
  }

  // WhatsApp ne permet pas de confirmer un numéro par un lien : réservé au numéro de son propre compte
  if (canal === 'whatsapp' && !gere) return json({erreur: 'contact'}, 400);

  const list = (v, ok) => (Array.isArray(v) ? v : []).map(String).filter(x => ok.includes(x)).join(',');
  const c = {nom: nomSansLien(b.nom, 120), pays: clean(b.pays, 8), niveau: clean(b.niveau, 40), interets: list(b.interets, INTS), domaines: list(b.domaines, DOMS), langue: b.langue === 'en' ? 'en' : 'fr'};
  const row = [c.nom, c.pays, c.niveau, c.interets, c.domaines, c.langue];

  // Adresse du compte connecté (ou déjà confirmée pour lui) : rien à confirmer
  if (gere && (!prev || prev.confirme || await sien())) {
    await DB.prepare(`INSERT INTO alertes (canal, contact, nom, pays, niveau, interets, domaines, langue, jeton, cree_le, maj_le, confirme, compte_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
      ON CONFLICT (canal, contact) DO UPDATE SET nom = excluded.nom, pays = excluded.pays, niveau = excluded.niveau, interets = excluded.interets, domaines = excluded.domaines,
        langue = excluded.langue, maj_le = excluded.maj_le, confirme = 1, compte_id = excluded.compte_id, attente = NULL, jeton_ok = NULL, demandeur = NULL, demande_le = NULL, confirmation_le = NULL`)
      .bind(canal, contact, ...row, randToken(), t, t, me.id).run();
    return json({ok: true});
  }

  // Tous les autres cas : un e-mail à confirmer. La réponse est la même que l'adresse soit déjà inscrite ou non.
  if (await limite(env, 'confirmer-ip', ip, 100, JOUR)) return json({erreur: 'trop'}, 429);
  // Le jeton déjà envoyé reste bon tant qu'il n'a pas expiré : le premier e-mail marche encore après une deuxième demande
  const garde = prev && prev.jeton_ok && prev.demande_le > t - DUREE, jeton_ok = garde ? prev.jeton_ok : randToken();
  // L'adresse n'est liée au compte qu'après le clic : inscrire l'adresse d'un autre ne donne aucun droit dessus
  await DB.prepare(`INSERT INTO alertes (canal, contact, nom, pays, niveau, interets, domaines, langue, jeton, cree_le, maj_le, confirme, attente, jeton_ok, demandeur, demande_le)
    VALUES ('email', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)
    ON CONFLICT (canal, contact) DO UPDATE SET attente = excluded.attente, jeton_ok = excluded.jeton_ok, demandeur = excluded.demandeur, demande_le = excluded.demande_le,
      confirmation_le = CASE WHEN jeton_ok = excluded.jeton_ok THEN confirmation_le ELSE NULL END`)
    .bind(contact, ...row, randToken(), t, t, JSON.stringify(c), jeton_ok, me ? me.id : null, t).run();
  const s = await DB.prepare("SELECT id, contact, jeton_ok, confirmation_le FROM alertes WHERE canal = 'email' AND contact = ?").bind(contact).first();
  const parti = await demander(env, {...s, langue: c.langue});
  if (Math.random() < 0.05) await menage(env);
  return json({ok: true, confirmer: true, ...(parti || s.confirmation_le ? {} : {retard: true})});
};
