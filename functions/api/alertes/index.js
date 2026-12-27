// Inscription aux alertes personnalisées (pays, niveau, rubriques, domaines ; par e-mail ou par WhatsApp).
//   GET  /api/alertes             dit au site si les alertes sont branchées (base DB liée)
//   GET  /api/alertes?stop=JETON  désinscription en un clic, depuis le lien de chaque alerte
//   POST /api/alertes             {canal, contact, nom, pays, niveau, interets[], domaines[], langue}
import {readSession, readBody, nomSansLien, limite, adresseIp, HEURE, JOUR, ensure as ensureComptes} from '../_base.js';
import {json, ensure, clean, validEmail, phone, randToken} from './_commun.js';

const INTS = ['bourses', 'emplois', 'formations', 'concours', 'entreprendre', 'actualites'];
const DOMS = ['sci', 'eco', 'sante', 'agri', 'dev'];
const hits = new Map(); // limite simple par adresse IP, gardée en mémoire par chaque serveur

const page = (titre, texte) => new Response(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${titre}</title></head>
<body style="margin:0;background:#f3f5f9;font-family:system-ui,sans-serif;color:#141a26"><div style="max-width:520px;margin:40px auto;padding:24px;background:#fff;border-radius:16px">
<h1 style="font-size:22px;color:#102653">${titre}</h1><p style="line-height:1.55">${texte}</p><p><a href="/" style="color:#0b4a8f">SYX Africa</a></p></div></body></html>`, {headers: {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store'}});

export const onRequestGet = async ({request, env}) => {
  const stop = new URL(request.url).searchParams.get('stop');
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
  await ensure(env.DB);
  if (b.action === 'desinscrire') {
    // Réservé à une personne connectée (Mon espace). Sans compte, on se désinscrit avec le lien de chaque e-mail :
    // sinon n'importe qui pourrait couper les alertes d'un autre.
    await ensureComptes(env.DB);
    const me = await readSession(request, env);
    if (!me) return json({erreur: 'connexion'}, 401);
    if (await limite(env, 'desinscrire', 'c' + me.id, 10, JOUR)) return json({erreur: 'trop'}, 429);
    await env.DB.prepare('DELETE FROM alertes WHERE canal = ? AND contact = ?').bind(canal, contact).run();
    return json({ok: true, desinscrit: true});
  }
  const list = (v, ok) => (Array.isArray(v) ? v : []).map(String).filter(x => ok.includes(x)).join(',');
  const row = [nomSansLien(b.nom, 120), clean(b.pays, 8), clean(b.niveau, 40), list(b.interets, INTS), list(b.domaines, DOMS), b.langue === 'en' ? 'en' : 'fr'];
  await env.DB.prepare(`INSERT INTO alertes (canal, contact, nom, pays, niveau, interets, domaines, langue, jeton, cree_le, maj_le)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT (canal, contact) DO UPDATE SET nom = excluded.nom, pays = excluded.pays, niveau = excluded.niveau,
      interets = excluded.interets, domaines = excluded.domaines, langue = excluded.langue, maj_le = excluded.maj_le`)
    .bind(canal, contact, ...row, randToken(), t, t).run();
  return json({ok: true});
};
