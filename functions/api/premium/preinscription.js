// Préinscription à SYX Premium, depuis la page Premium du site.
// Enregistrée dans la base, puis le fondateur la passe en « actif » depuis /admin › Revenus une fois le paiement reçu.

import {json, ensure, readBody, now, clean, cleanLong, validEmail, notify, logJ, canMail, sendMail} from '../_base.js';

const hits = new Map();

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  const ip = request.headers.get('cf-connecting-ip') || '', t = now();
  const h = (hits.get(ip) || []).filter(x => t - x < 3600e3); if (h.length >= 60) return json({erreur: 'trop'}, 429); h.push(t); hits.set(ip, h);
  const nom = clean(b.nom, 120), email = clean(b.email, 254).toLowerCase(), telephone = clean(b.telephone, 40);
  if (!nom || (!validEmail(email) && telephone.replace(/\D/g, '').length < 8)) return json({erreur: 'champs'}, 400);
  await ensure(env.DB);
  const formule = clean(b.formule, 40) || null;
  await env.DB.prepare('INSERT INTO premium (nom, email, telephone, pays, formule, message, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(nom, validEmail(email) ? email : null, telephone || null, clean(b.pays, 60) || null, formule, cleanLong(b.message, 1000) || null, t).run();
  await logJ(env, nom, 'Préinscription Premium', formule || '');
  await notify(env, 'premium', `Préinscription Premium : ${nom}`, `${nom} se préinscrit à SYX Premium${formule ? ' (' + formule + ')' : ''}.\n${email ? 'E-mail : ' + email + '\n' : ''}${telephone ? 'Téléphone : ' + telephone + '\n' : ''}${/reference: /.test(String(b.message || '')) ? 'Paiement déclaré, à vérifier dans Orange Money : ' + (String(b.message).match(/reference: (.*)/) || [])[1] + '\n' : ''}\nSuivi : ${new URL(request.url).origin}/admin/#revenus`);
  /* Confirmation envoyée au jeune, s'il a donné son e-mail */
  let mail = false;
  if (validEmail(email) && canMail(env)) {
    const en = b.langue === 'en', fnom = clean(b.formule_nom, 80) || formule, solidaire = /solidaire: oui/.test(String(b.message || ''));
    const txt = en
      ? `Hello ${nom},\n\nYour ${solidaire ? 'request for a sponsored Premium place' : 'SYX Premium pre-registration'} has been received${fnom ? ' (plan: ' + fnom + ')' : ''}.\n\nYou pay nothing today. We will write to you on WhatsApp${telephone ? ' (' + telephone + ')' : ''} or by email to confirm the next steps.\n\nPayment for Premium is only ever made from the Premium page of the site, never to a person.\n\nThe SYX Africa team`
      : `Bonjour ${nom},\n\nVotre ${solidaire ? 'demande de place solidaire Premium' : 'préinscription à SYX Premium'} est bien enregistrée${fnom ? ' (formule : ' + fnom + ')' : ''}.\n\nVous ne payez rien aujourd'hui. Nous vous écrirons sur WhatsApp${telephone ? ' (' + telephone + ')' : ''} ou par e-mail pour la suite.\n\nLe paiement de Premium se fait uniquement depuis la page Premium du site, jamais à une personne.\n\nL'équipe SYX Africa`;
    mail = await sendMail(env, email, en ? 'Your SYX Premium pre-registration is confirmed' : 'Votre préinscription SYX Premium est confirmée', txt).catch(() => false);
  }
  return json({ok: true, mail});
}
