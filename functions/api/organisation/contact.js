// Demande de sponsoring ou de partenariat, depuis la page « Devenir sponsor » ou l'espace des organisations.
// Elle entre dans le suivi des partenaires de l'espace fondateur (étape « à contacter »), et le fondateur reçoit un e-mail.

import {json, ensure, readBody, now, clean, cleanLong, validEmail, sendMail, logJ, limite, adresseIp, JOUR} from '../_base.js';

const hits = new Map();
const TYPES = ['ecole', 'employeur', 'sponsor', 'media', 'institution', 'ong', 'autre'];

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  const ip = request.headers.get('cf-connecting-ip') || '', t = now();
  const h = (hits.get(ip) || []).filter(x => t - x < 3600e3); if (h.length >= 8) return json({erreur: 'trop'}, 429); h.push(t); hits.set(ip, h); if (hits.size > 5000) hits.clear();
  if (await limite(env, 'contact', adresseIp(request), 20, JOUR)) return json({erreur: 'trop'}, 429);
  if (b.site_web) return json({ok: true}); // champ piège invisible : rempli seulement par les robots
  const nom = clean(b.organisation, 160), email = clean(b.email, 254).toLowerCase(), contact = clean(b.contact, 120);
  if (nom.length < 2 || !validEmail(email) || !contact) return json({erreur: 'champs'}, 400);
  await ensure(env.DB);
  const formule = clean(b.formule, 80) || 'non précisée', tel = clean(b.telephone, 40) || null, msg = cleanLong(b.message, 1500);
  const ligne = `${new Date(t).toISOString().slice(0, 10)} : demande reçue depuis le site, formule « ${formule} ».${msg ? '\n' + msg : ''}`;
  // Partenaire déjà connu : ses coordonnées ne changent jamais depuis ce formulaire ouvert à tous (un escroc pourrait mettre les siennes).
  // Les nouvelles sont notées à part, et le fondateur décide.
  const prev = await env.DB.prepare('SELECT id, notes, statut FROM partenaires WHERE lower(nom) = lower(?)').bind(nom).first();
  if (prev) await env.DB.prepare("UPDATE partenaires SET statut = CASE WHEN statut IN ('signe', 'discussion') THEN statut ELSE 'repondu' END, prochaine_action = ?, notes = ?, maj = ? WHERE id = ?")
    .bind(`Répondre à la demande (${formule}) sous 3 jours ouvrés`, ((prev.notes ? prev.notes + '\n' : '') + ligne + `\nCoordonnées données dans le formulaire, à vérifier avant de les utiliser : ${contact}, ${email}${tel ? ', ' + tel : ''}`).slice(-3000), t, prev.id).run();
  else await env.DB.prepare("INSERT INTO partenaires (nom, type, contact, email, telephone, statut, prochaine_action, notes, maj, cree_le) VALUES (?, ?, ?, ?, ?, 'a_contacter', ?, ?, ?, ?)")
    .bind(nom, TYPES.includes(b.type) ? b.type : 'sponsor', contact, email, tel, `Répondre à la demande (${formule}) sous 3 jours ouvrés`, ligne, t, t).run();
  await logJ(env, `${nom} (${email})`, 'Demande de partenariat', formule);
  if (env.ADMIN_EMAIL) await sendMail(env, env.ADMIN_EMAIL, `Demande de partenariat : ${nom}`,
    `${contact} (${nom}) demande à devenir partenaire.\n${prev ? 'ATTENTION : cette organisation est déjà dans votre suivi. Vérifiez que la demande vient bien d\'elle : ses coordonnées enregistrées n\'ont pas été changées.\n' : ''}Formule : ${formule}\nE-mail : ${email}${tel ? '\nTéléphone : ' + tel : ''}${msg ? '\n\n' + msg : ''}\n\nElle est dans votre suivi des partenaires : ${new URL(request.url).origin}/admin/#partenaires\nPromesse affichée sur le site : réponse sous 3 jours ouvrés.`).catch(() => {});
  return json({ok: true});
}
