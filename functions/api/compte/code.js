// Connexion et inscription, étape 1 : envoi d'un code à six chiffres par e-mail.
// Le même code sert à créer le compte (la première fois) et à se connecter ensuite.

import {json, ensure, readBody, sha, now, validEmail, canMail, sendMail, mailHtml, clean} from '../_base.js';

const ipHits = new Map();

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  if (!canMail(env)) return json({erreur: 'sans-email'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  const email = clean(b.email, 254).toLowerCase();
  if (!validEmail(email)) return json({erreur: 'email'}, 400);
  const ref = /^[A-Z0-9-]{3,32}$/.test(String(b.ref || '').toUpperCase()) ? String(b.ref).toUpperCase() : null;
  const en = b.langue === 'en';

  const ip = request.headers.get('cf-connecting-ip') || '';
  const t = now(), hits = (ipHits.get(ip) || []).filter(x => t - x < 3600e3);
  if (hits.length >= 60) return json({erreur: 'trop'}, 429);
  hits.push(t); ipHits.set(ip, hits); if (ipHits.size > 5000) ipHits.clear();

  await ensure(env.DB);
  const prev = await env.DB.prepare('SELECT envois, fenetre, ref FROM codes WHERE email = ?').bind(email).first();
  const fresh = !prev || t - prev.fenetre > 3600e3;
  if (!fresh && prev.envois >= 5) return json({erreur: 'trop'}, 429);

  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0');
  const hash = await sha(code + '|' + email + '|' + (env.ADMIN_KEY || ''));
  await env.DB.prepare(`INSERT INTO codes (email, hash, expire, essais, envois, fenetre, ref, cree_le) VALUES (?, ?, ?, 0, 1, ?, ?, ?)
    ON CONFLICT(email) DO UPDATE SET hash = excluded.hash, expire = excluded.expire, essais = 0,
      envois = CASE WHEN ? THEN 1 ELSE codes.envois + 1 END, fenetre = CASE WHEN ? THEN excluded.fenetre ELSE codes.fenetre END,
      ref = COALESCE(codes.ref, excluded.ref)`)
    .bind(email, hash, t + 15 * 60e3, t, ref, t, fresh ? 1 : 0, fresh ? 1 : 0).run();

  const text = en
    ? `Here is your SYX Africa sign-in code. It is valid for 15 minutes and can be used only once.\n\nIf you did not ask for it, simply ignore this e-mail.`
    : `Voici votre code de connexion à SYX Africa. Il est valable 15 minutes et ne sert qu'une fois.\n\nSi vous ne l'avez pas demandé, ignorez simplement cet e-mail.`;
  const ok = await sendMail(env, email, en ? `${code} is your SYX Africa code` : `${code} est votre code SYX Africa`, code + '\n\n' + text, mailHtml(text, code));
  if (!ok) return json({erreur: 'envoi'}, 502);
  // Ménage : codes de plus de 7 jours jamais confirmés
  if (Math.random() < 0.05) await env.DB.prepare('DELETE FROM codes WHERE cree_le < ? AND email NOT IN (SELECT email FROM comptes)').bind(t - 7 * 864e5).run();
  return json({ok: true});
}
