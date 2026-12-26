// Préinscription à SYX Premium, depuis la page Premium du site.
// Enregistrée dans la base, puis le fondateur la passe en « actif » depuis /admin › Revenus une fois le paiement reçu.

import {lettre} from '../_mail.js';
import {json, ensure, readBody, now, clean, cleanLong, validEmail, notify, logJ, canMail, sendMail, siteUrl, salut, signature, civilite} from '../_base.js';

const hits = new Map();

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  const ip = request.headers.get('cf-connecting-ip') || '', t = now();
  const h = (hits.get(ip) || []).filter(x => t - x < 3600e3); if (h.length >= 60) return json({erreur: 'trop'}, 429); h.push(t); hits.set(ip, h);
  const nom = clean(b.nom, 120), email = clean(b.email, 254).toLowerCase(), telephone = clean(b.telephone, 40);
  if (!nom || (!validEmail(email) && telephone.replace(/\D/g, '').length < 8)) return json({erreur: 'champs'}, 400);
  const msg0 = String(b.message || ''), ref0 = ((msg0.match(/^reference: ?(.*)$/m) || [])[1] || '').trim(), paye0 = /^mode: manuel$/m.test(msg0) && !/solidaire: oui/.test(msg0) && ref0;
  /* Paiement déclaré : les prix et le compte officiel viennent de data/premium.json */
  let pm = {};
  if (paye0) try { const r = await env.ASSETS.fetch(new Request(siteUrl(env) + '/data/premium.json')); if (r.ok) pm = await r.json(); } catch (e) {}
  const d8 = v => String(v || '').replace(/\D/g, '').slice(-8);
  // une référence qui n'est qu'un numéro de téléphone (le sien ou celui du compte) n'est pas une référence de paiement
  if (paye0 && /^[\d\s+().-]+$/.test(ref0) && d8(ref0).length === 8 && [telephone, (pm.paiement || {}).numero_marchand].some(x => d8(x) === d8(ref0))) return json({erreur: 'reference'}, 400);
  await ensure(env.DB);
  const formule = clean(b.formule, 40) || null;
  const dejaRef = paye0 ? await env.DB.prepare("SELECT nom, cree_le FROM premium WHERE message LIKE ? ESCAPE '\\' ORDER BY id DESC LIMIT 1").bind('%reference: ' + ref0.replace(/[\\%_]/g, c => '\\' + c) + '%').first().catch(() => null) : null;
  await env.DB.prepare('INSERT INTO premium (nom, email, telephone, pays, formule, message, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(nom, validEmail(email) ? email : null, telephone || null, clean(b.pays, 60) || null, formule, cleanLong(b.message, 1000) || null, t).run();
  await logJ(env, nom, 'Préinscription Premium', formule || '');
  const f0 = (pm.formules || []).find(x => x.id === formule) || {}, pay0 = pm.paiement || {}, dev0 = pm.devise || 'FCFA';
  const fnom0 = clean(b.formule_nom, 80) || formule || '';
  const montant0 = f0.prix ? `${Number(f0.prix).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ')} ${dev0}` : '';
  const paysNom = (() => { try { return new Intl.DisplayNames(['fr'], {type: 'region'}).of(clean(b.pays, 60)); } catch (e) { return clean(b.pays, 60); } })();
  const coord = `${email ? 'E-mail : ' + email + '\n' : ''}${telephone ? 'Téléphone : ' + telephone + '\n' : ''}${b.pays ? 'Pays : ' + paysNom + '\n' : ''}`;
  if (paye0) await notify(env, 'premium', `Paiement Premium à vérifier : ${nom}${montant0 ? ' (' + montant0 + ')' : ''}`,
    `${nom} déclare avoir payé SYX Premium. Vérifiez la réception dans ${pay0.operateur_marchand || 'Orange Money'}${pay0.numero_marchand ? ' (' + pay0.numero_marchand + ')' : ''} avant d'ouvrir l'accès.\n\nFormule : ${fnom0}\n${montant0 ? 'Montant attendu : ' + montant0 + '\n' : ''}Référence indiquée : ${ref0}\n${dejaRef ? `ATTENTION : cette référence a déjà été donnée par ${dejaRef.nom} le ${new Date(dejaRef.cree_le).toLocaleDateString('fr-FR')}. Vérifiez bien avant d'ouvrir l'accès.\n` : ''}${coord}\nSuivi : ${siteUrl(env)}/admin/#revenus/premium`);
  else await notify(env, 'premium', `Préinscription Premium : ${nom}`, `${nom} se préinscrit à SYX Premium${fnom0 ? ' (' + fnom0 + ')' : ''}.\n${coord}\nSuivi : ${siteUrl(env)}/admin/#revenus/premium`);
  /* Confirmation envoyée au jeune, s'il a donné son e-mail */
  let mail = false;
  if (validEmail(email) && canMail(env)) {
    const en = b.langue === 'en', fnom = clean(b.formule_nom, 80) || formule, msg = String(b.message || ''), solidaire = /solidaire: oui/.test(msg);
    const ref = (msg.match(/^reference: ?(.*)$/m) || [])[1], paye = !solidaire && /^mode: manuel$/m.test(msg) && ref;
    const civ = civilite((msg.match(/^civilite: ?(.*)$/m) || [])[1]), hello = salut(nom, en, civ);
    const page = `${siteUrl(env)}/#premium`;
    let m, subject;
    if (paye) {
      /* Paiement Mobile Money déclaré : la référence est à vérifier par le fondateur avant d'ouvrir l'accès */
      const f = (pm.formules || []).find(x => x.id === formule) || {}, pay = pm.paiement || {}, dev = pm.devise || 'FCFA';
      const montant = f.prix ? `${Number(f.prix).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ')} ${dev}` : '';
      const compte = pay.numero_marchand ? `${pay.operateur_marchand || 'Mobile Money'} ${pay.numero_marchand}${pay.nom_marchand ? (en ? ', in the name of ' : ', au nom de ') + pay.nom_marchand : ''}` : '';
      m = lettre(env, en ? {en, badge: 'PREMIUM', titre: 'Your payment is being checked', apercu: `We have received your payment declaration for ${fnom}.`, salut: hello, blocs: [
        'Thank you for choosing SYX Premium. We have received your payment declaration, and it is now being checked.',
        {recap: [['Plan', fnom], ['Amount', montant], ['Reference', ref]], titre: 'Your payment'},
        'Once we have confirmed that the payment has arrived, your Premium access will open and you will receive a confirmation email. This usually takes less than 24 hours.',
        {avis: `For your safety, the only official account for SYX Premium payments is the one shown on the Premium page of the site${compte ? ': ' + compte : ''}. Please never send money to anyone else, even someone who says they are from SYX Africa.`}
      ]} : {en, badge: 'PREMIUM', titre: 'Votre paiement est en cours de vérification', apercu: `Nous avons bien reçu votre déclaration de paiement pour ${fnom}.`, salut: hello, blocs: [
        'Merci d’avoir choisi SYX Premium. Nous avons bien reçu votre déclaration de paiement, qui est en cours de vérification.',
        {recap: [['Formule', fnom], ['Montant', montant], ['Référence', ref]], titre: 'Votre paiement'},
        'Dès que nous aurons confirmé la réception du paiement, votre accès Premium s’ouvrira et vous recevrez un e-mail de confirmation. Cela prend en général moins de 24 heures.',
        {avis: `Pour votre sécurité, le seul compte officiel pour payer SYX Premium est celui affiché sur la page Premium du site${compte ? ' : ' + compte : ''}. N’envoyez jamais d’argent à quelqu’un d’autre, même s’il dit venir de SYX Africa.`}
      ]});
      subject = en ? 'Your SYX Premium payment is being checked' : 'Votre paiement SYX Premium est en cours de vérification';
    } else {
      m = lettre(env, en ? {en, badge: 'PREMIUM', titre: solidaire ? 'Your request has been received' : 'Your pre-registration is confirmed', apercu: 'You have nothing to pay today.', salut: hello, blocs: [
        `Thank you for your interest in SYX Premium. Your ${solidaire ? 'request for a sponsored place' : 'pre-registration'} has been received.`,
        {recap: [['Plan', fnom], ['To pay today', 'Nothing'], ['We will contact you on', telephone ? 'WhatsApp, ' + telephone : 'email']]},
        'We will write to you to tell you the next steps.',
        {avis: 'For your safety, SYX Premium is only paid by following the instructions on the Premium page of the site. Please never send money to someone who contacts you claiming to be from SYX Africa.'},
        {bouton: ['See the Premium page', page], ton: 'nuit'}
      ]} : {en, badge: 'PREMIUM', titre: solidaire ? 'Votre demande est bien enregistrée' : 'Votre préinscription est confirmée', apercu: 'Vous n’avez rien à payer aujourd’hui.', salut: hello, blocs: [
        `Merci de l’intérêt que vous portez à SYX Premium. Votre ${solidaire ? 'demande de place solidaire' : 'préinscription'} est bien enregistrée.`,
        {recap: [['Formule', fnom], ['À payer aujourd’hui', 'Rien'], ['Nous vous contacterons sur', telephone ? 'WhatsApp, ' + telephone : 'votre e-mail']]},
        'Nous vous écrirons pour vous indiquer la suite.',
        {avis: 'Pour votre sécurité, SYX Premium se paie uniquement en suivant les instructions de la page Premium du site. N’envoyez jamais d’argent à quelqu’un qui vous contacte en disant venir de SYX Africa.'},
        {bouton: ['Voir la page Premium', page], ton: 'nuit'}
      ]});
      subject = en ? (solidaire ? 'Your SYX Premium sponsored place request' : 'Your SYX Premium pre-registration is confirmed') : (solidaire ? 'Votre demande de place solidaire SYX Premium' : 'Votre préinscription SYX Premium est confirmée');
    }
    mail = await sendMail(env, email, subject, m.text, m.html).catch(() => false);
  }
  return json({ok: true, mail});
}
