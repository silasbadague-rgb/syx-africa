// Connexion et inscription, étape 2 : vérification du code, puis ouverture de la session.
// À la première connexion, le compte est créé avec le prénom, le pays et la catégorie,
// et rattaché à l'ambassadeur dont le lien a été utilisé.

import {json, ensure, readBody, sha, now, today, clean, randToken, cookieFor, SESSION_DAYS, CATEGORIES, notify, logJ} from '../_base.js';

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  const email = clean(b.email, 254).toLowerCase(), code = String(b.code || '').replace(/\D/g, '');
  if (!email || code.length !== 6) return json({erreur: 'code'}, 400);
  await ensure(env.DB);

  const row = await env.DB.prepare('SELECT * FROM codes WHERE email = ?').bind(email).first();
  if (!row || row.expire < now()) return json({erreur: 'expire'}, 400);
  if (row.essais >= 5) return json({erreur: 'trop'}, 429);
  if (await sha(code + '|' + email + '|' + (env.ADMIN_KEY || '')) !== row.hash) {
    await env.DB.prepare('UPDATE codes SET essais = essais + 1 WHERE email = ?').bind(email).run();
    return json({erreur: 'code'}, 400);
  }
  let compte = await env.DB.prepare('SELECT * FROM comptes WHERE email = ?').bind(email).first();
  const prenom = clean(b.prenom, 60);
  // Première connexion sans prénom : le site demande le profil, puis renvoie le même code (encore valable)
  if (!compte && !prenom) return json({erreur: 'profil'}, 400);
  await env.DB.prepare('UPDATE codes SET expire = 0 WHERE email = ?').bind(email).run(); // un code ne sert qu'une fois

  let nouveau = false;
  if (!compte) {
    const categorie = CATEGORIES[b.categorie] ? b.categorie : 'autre';
    // Le parrainage ne compte que si le code appartient à un ambassadeur accepté, et jamais pour soi-même
    let ref = row.ref || (/^[A-Z0-9-]{3,32}$/.test(String(b.ref || '').toUpperCase()) ? String(b.ref).toUpperCase() : null);
    if (ref) { const a = await env.DB.prepare("SELECT a.code FROM ambassadeurs a JOIN comptes c ON c.id = a.compte_id WHERE a.code = ? AND a.statut = 'accepte' AND c.email <> ?").bind(ref, email).first(); if (!a) ref = null; }
    const t = now();
    await env.DB.prepare('INSERT INTO comptes (email, prenom, nom, pays, ville, categorie, ref, langue, cree_le, jour_inscription, derniere_visite) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(email, prenom, clean(b.nom, 60) || null, clean(b.pays, 2).toUpperCase() || null, clean(b.ville, 60) || null, categorie, ref, b.langue === 'en' ? 'en' : 'fr', t, today(t), t).run();
    compte = await env.DB.prepare('SELECT * FROM comptes WHERE email = ?').bind(email).first();
    nouveau = true;
    await logJ(env, `${prenom} (${email})`, 'Compte créé', ref ? `invité par ${ref}` : '');
    await notify(env, 'inscriptions', 'Nouveau compte SYX Africa', `${prenom} (${email}) vient de créer un compte${ref ? `, avec le lien de l'ambassadeur ${ref}` : ''}.`);
  }
  const token = randToken(), t = now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO sessions (hash, compte_id, expire) VALUES (?, ?, ?)').bind(await sha(token), compte.id, t + SESSION_DAYS * 864e5),
    env.DB.prepare('INSERT OR IGNORE INTO visites (compte_id, jour) VALUES (?, ?)').bind(compte.id, today(t)),
    env.DB.prepare('UPDATE comptes SET derniere_visite = ? WHERE id = ?').bind(t, compte.id),
    env.DB.prepare('DELETE FROM sessions WHERE expire < ?').bind(t)
  ]);
  return json({ok: true, nouveau}, 200, {'set-cookie': cookieFor(token, SESSION_DAYS * 86400)});
}
