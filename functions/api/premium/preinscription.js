// Préinscription à SYX Premium, depuis la page Premium du site.
// Enregistrée dans la base, puis le fondateur la passe en « actif » depuis /admin › Revenus une fois le paiement reçu.

import {json, ensure, readBody, now, clean, cleanLong, validEmail, notify, logJ} from '../_base.js';

const hits = new Map();

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  const ip = request.headers.get('cf-connecting-ip') || '', t = now();
  const h = (hits.get(ip) || []).filter(x => t - x < 3600e3); if (h.length >= 10) return json({erreur: 'trop'}, 429); h.push(t); hits.set(ip, h);
  const nom = clean(b.nom, 120), email = clean(b.email, 254).toLowerCase(), telephone = clean(b.telephone, 40);
  if (!nom || (!validEmail(email) && telephone.replace(/\D/g, '').length < 8)) return json({erreur: 'champs'}, 400);
  await ensure(env.DB);
  const formule = clean(b.formule, 40) || null;
  await env.DB.prepare('INSERT INTO premium (nom, email, telephone, pays, formule, message, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(nom, validEmail(email) ? email : null, telephone || null, clean(b.pays, 60) || null, formule, cleanLong(b.message, 1000) || null, t).run();
  await logJ(env, nom, 'Préinscription Premium', formule || '');
  await notify(env, 'premium', `Préinscription Premium : ${nom}`, `${nom} se préinscrit à SYX Premium${formule ? ' (' + formule + ')' : ''}.\n${email ? 'E-mail : ' + email + '\n' : ''}${telephone ? 'Téléphone : ' + telephone + '\n' : ''}\nSuivi : ${new URL(request.url).origin}/admin/#revenus`);
  return json({ok: true});
}
