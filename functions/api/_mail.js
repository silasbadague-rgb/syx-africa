/* Mise en forme commune des e-mails de SYX Africa.
   Un seul gabarit, en tableaux et styles en ligne (lisible dans Gmail, Outlook et sur téléphone) :
   en-tête bleu nuit avec le logo, bandeau doré, titre, texte, encadré récapitulatif, bouton principal, cartes d'opportunités.
   Chaque e-mail garde une version texte complète, et reste compréhensible si les images sont bloquées. */
import {siteUrl} from './_base.js';

const NUIT = '#102653', OR = '#DDA52B', ENCRE = '#141a26', GRIS = '#5b6477', LIEN = '#0b4a8f', FOND = '#f3f5f9';
export const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const liens = t => esc(t).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)»]/g, u => `<a href="${u}" style="color:${LIEN};word-break:break-all">${u}</a>`);

/* Morceaux de contenu */
export const para = t => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${ENCRE}">${liens(t).replace(/\n/g, '<br>')}</p>`;
export const petit = t => `<p style="margin:0 0 12px;font-size:13px;line-height:1.55;color:${GRIS}">${liens(t).replace(/\n/g, '<br>')}</p>`;
export const intertitre = t => `<p style="margin:26px 0 12px;font-size:13px;font-weight:bold;letter-spacing:.08em;text-transform:uppercase;color:${GRIS}">${esc(t)}</p>`;
export const recap = (rows, titre) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 20px;background:#fbf6ea;border:1px solid #f0e2bf;border-left:4px solid ${OR};border-radius:12px"><tr><td style="padding:16px 18px">
${titre ? `<p style="margin:0 0 10px;font-size:13px;font-weight:bold;letter-spacing:.06em;text-transform:uppercase;color:#8a5a00">${esc(titre)}</p>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows.filter(r => r && r[1]).map(([k, v]) => `<tr><td style="padding:5px 12px 5px 0;font-size:14px;color:${GRIS};vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:5px 0;font-size:15px;font-weight:bold;color:${ENCRE};vertical-align:top;word-break:break-word">${esc(v)}</td></tr>`).join('')}</table></td></tr></table>`;
export const bouton = (label, url, ton = 'or') => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 22px"><tr><td style="border-radius:999px;background:${ton === 'or' ? OR : NUIT}"><a href="${esc(url)}" style="display:inline-block;padding:14px 26px;font-size:16px;font-weight:bold;color:${ton === 'or' ? NUIT : '#ffffff'};text-decoration:none;border-radius:999px">${esc(label)}</a></td></tr></table>`;
export const code = c => `<div style="margin:4px 0 22px;padding:18px;border:1px dashed #b9c3d6;border-radius:12px;text-align:center;font-size:34px;letter-spacing:10px;font-weight:bold;color:${NUIT};font-family:'Courier New',monospace">${esc(c)}</div>`;
export const avis = (t, ton = 'info') => { const c = {info: ['#eef4ff', '#c9d8f5', NUIT], ok: ['#eaf7ef', '#bfe3cc', '#14532d'], alerte: ['#fdf0ee', '#f3c7c0', '#8a1f11']}[ton];
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px;background:${c[0]};border:1px solid ${c[1]};border-radius:12px"><tr><td style="padding:14px 16px;font-size:14px;line-height:1.55;color:${c[2]}">${liens(t).replace(/\n/g, '<br>')}</td></tr></table>`; };

/* Carte d'une opportunité : type, titre (lien), lieu, date limite avec une pastille quand elle approche */
const TYPES = {bourses: ['Bourse', 'Scholarship', '#0b4a8f', '#e6efff'], concours: ['Concours', 'Competition', '#6b3fa0', '#f1eafb'], formations: ['Formation', 'Course', '#0f766e', '#e3f5f2'],
  emplois: ['Emploi', 'Job', '#334155', '#eceff3'], stage: ['Stage', 'Internship', '#9a5b00', '#fbf1de'], jeunes: ['Programme jeunes', 'Youth programme', '#9a5b00', '#fbf1de'], agriculture: ['Agriculture', 'Agriculture', '#3f6212', '#eef6e2']};
export const typeDe = it => it.page === 'emplois' && (it.type === 'stage' || it.type === 'jeunes') ? it.type : it.page;
export const carteOpp = ({it, nom, url, en, date, jours, partager}) => {
  const ty = TYPES[typeDe(it)] || TYPES.emplois;
  const urgent = jours != null && jours <= 7, pastille = jours == null ? '' : jours === 0 ? (en ? 'Closes today' : 'Ferme aujourd’hui') : jours === 1 ? (en ? 'Closes tomorrow' : 'Ferme demain') : (en ? `${jours} days left` : `Plus que ${jours} jours`);
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 12px;background:#ffffff;border:1px solid #e3e8f0;border-radius:14px"><tr><td style="padding:16px 18px">
<p style="margin:0 0 8px"><span style="display:inline-block;padding:3px 10px;border-radius:999px;background:${ty[3]};color:${ty[2]};font-size:12px;font-weight:bold">${esc(en ? ty[1] : ty[0])}</span>${pastille ? ` <span style="display:inline-block;padding:3px 10px;border-radius:999px;background:${urgent ? '#fde8e4' : '#f1f3f7'};color:${urgent ? '#b42318' : GRIS};font-size:12px;font-weight:bold">${esc(pastille)}</span>` : ''}</p>
<p style="margin:0 0 6px;font-size:16px;line-height:1.4;font-weight:bold"><a href="${esc(url)}" style="color:${NUIT};text-decoration:none">${esc(nom)}</a></p>
<p style="margin:0 0 10px;font-size:13px;color:${GRIS}">${esc(date ? (en ? 'Deadline: ' : 'Date limite : ') + date : (en ? 'No fixed deadline' : 'Sans date limite fixe'))}</p>
<p style="margin:0;font-size:14px"><a href="${esc(url)}" style="color:${LIEN};font-weight:bold;text-decoration:none">${esc(en ? 'See the offer →' : 'Voir l’offre →')}</a>${partager ? ` &nbsp;·&nbsp; <a href="${esc(partager)}" style="color:#128c4a;text-decoration:none">${esc(en ? 'Share on WhatsApp' : 'Partager sur WhatsApp')}</a>` : ''}</p>
</td></tr></table>`;
};

/* Le gabarit complet. badge : petit mot doré à côté du logo (PREMIUM…). titre : la phrase forte du message.
   apercu : le texte qui s'affiche dans la liste des e-mails, sous le sujet. */
export const gabarit = ({en, titre, badge, apercu, corps, pied, banniere = true}) => `<!doctype html><html lang="${en ? 'en' : 'fr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(titre || 'SYX Africa')}</title></head>
<body style="margin:0;padding:0;background:${FOND};font-family:Arial,Helvetica,sans-serif;color:${ENCRE};-webkit-text-size-adjust:100%">
${apercu ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${FOND}">${esc(apercu)}</div>` : ''}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${FOND}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td style="background:${NUIT};border-radius:18px 18px 0 0;padding:18px 24px">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding-right:12px;vertical-align:middle"><img src="{{SITE}}/logo-syx-africa-blanc.png" width="40" height="40" alt="SYX" style="display:block;width:40px;height:40px;border:0;color:#ffffff;font-weight:bold"></td>
<td style="vertical-align:middle;color:#ffffff;font-size:19px;font-weight:bold;letter-spacing:.02em">SYX Africa${badge ? ` <span style="color:${OR};font-size:12px;letter-spacing:.1em">${esc(badge)}</span>` : ''}</td></tr></table>
${titre ? `<p style="margin:18px 0 4px;font-size:24px;line-height:1.3;font-weight:bold;color:#ffffff">${esc(titre)}</p>` : ''}
</td></tr>
<tr><td style="height:4px;background:${OR};font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="background:#ffffff;border-radius:0 0 18px 18px;padding:26px 24px 22px">${corps}</td></tr>
${banniere ? `<tr><td style="padding:18px 0 0"><a href="{{SITE}}/" style="display:block;text-decoration:none;background:${NUIT};border-radius:16px;color:#ffffff"><img src="{{SITE}}/img/email/banniere-photo-${en ? 'en' : 'fr'}.jpg" width="560" alt="${esc(en ? 'SYX Africa: scholarships, internships, jobs and courses, every opportunity for young Africans, free of charge. syxafrica.com' : 'SYX Africa : bourses, stages, emplois, formations, toutes les opportunités pour les jeunes Africains, gratuitement. syxafrica.com')}" style="display:block;width:100%;max-width:560px;height:auto;border:0;border-radius:16px;color:#ffffff;font-size:15px;font-weight:bold;line-height:1.5"></a><p style="margin:6px 4px 0;font-size:11px;line-height:1.4;color:${GRIS};text-align:right">${en ? 'Photo' : 'Photo'} : <a href="https://commons.wikimedia.org/wiki/File:African_boys.jpg" style="color:${GRIS}">Hassane Adam, Wikimedia Commons</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.${en ? 'en' : 'fr'}" style="color:${GRIS}">CC BY-SA 4.0</a>, ${en ? 'cropped; banner shared under the same licence' : 'recadrée ; bannière partagée sous la même licence'}</p></td></tr>` : ''}
<tr><td style="padding:18px 12px 0;text-align:center;font-size:12px;line-height:1.6;color:${GRIS}">${pied ? pied + '<br>' : ''}${en ? 'SYX Africa will never ask you for money outside the Premium page of the site, nor for your password by message or phone.' : 'SYX Africa ne vous demandera jamais d’argent en dehors de la page Premium du site, ni votre mot de passe par message ou par téléphone.'}<br><a href="{{SITE}}/" style="color:${GRIS}">syxafrica.com</a></td></tr>
</table></td></tr></table></body></html>`;

/* Signature : aide + formule de politesse, en HTML et en texte */
export const signer = (env, en) => ({
  html: `<p style="margin:22px 0 14px;font-size:14px;line-height:1.55;color:${GRIS}">${liens(en ? `If you have any question, write to us from the Contact page: ${siteUrl(env)}/#contact` : `Pour toute question, écrivez-nous depuis la page Contact : ${siteUrl(env)}/#contact`)}</p><p style="margin:0;font-size:16px;line-height:1.6;color:${ENCRE}">${en ? 'Kind regards,<br><b>The SYX Africa team</b>' : 'Bien cordialement,<br><b>L’équipe SYX Africa</b>'}</p>`,
  text: `${en ? `If you have any question, write to us from the Contact page: ${siteUrl(env)}/#contact` : `Pour toute question, écrivez-nous depuis la page Contact : ${siteUrl(env)}/#contact`}\n\n${en ? 'Kind regards,\nThe SYX Africa team' : 'Bien cordialement,\nL’équipe SYX Africa'}`
});

/* Un e-mail simple, en blocs : chaque bloc donne sa version HTML et sa version texte.
   blocs : ['texte'] | {recap: [[k, v]], titre} | {bouton: [label, url]} | {avis: 'texte', ton} | {code: '123456'} | {petit: 'texte'} */
export const lettre = (env, {en, titre, badge, apercu, salut, blocs, pied, banniere}) => {
  const h = [para(salut)], t = [salut];
  for (const b of blocs.filter(Boolean)) {
    if (typeof b === 'string') { h.push(para(b)); t.push(b); }
    else if (b.recap) { h.push(recap(b.recap, b.titre)); t.push((b.titre ? b.titre + '\n' : '') + b.recap.filter(r => r && r[1]).map(([k, v]) => `${k} : ${v}`).join('\n')); }
    else if (b.bouton) { h.push(bouton(b.bouton[0], b.bouton[1], b.ton)); t.push(`${b.bouton[0]} : ${b.bouton[1]}`); }
    else if (b.avis) { h.push(avis(b.avis, b.ton)); t.push(b.avis); }
    else if (b.code) { h.push(code(b.code)); t.push(b.code); }
    else if (b.petit) { h.push(petit(b.petit)); t.push(b.petit); }
  }
  const s = signer(env, en);
  return {html: gabarit({en, titre, badge, apercu, corps: h.join('\n') + s.html, pied, banniere: banniere !== false}), text: t.join('\n\n') + '\n\n' + s.text};
};
