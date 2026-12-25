// Envoi des alertes, réservé au fondateur (clé ADMIN_KEY dans l'en-tête x-cle-admin). Utilisé par la page /admin/alertes.html.
//   GET  /api/alertes/envoi              ce qui partirait maintenant : nombre d'inscrits, e-mails prêts, messages WhatsApp prêts
//   GET  /api/alertes/envoi?format=csv   la liste des inscrits
//   POST /api/alertes/envoi {action: 'envoyer'}             envoie les e-mails (Brevo), au plus 40 par appel (limite d'appels sortants d'une fonction Cloudflare gratuite)
//   POST /api/alertes/envoi {action: 'envoyer', hebdo: true, max: 40}
//        l'envoi automatique de chaque matin (.github/workflows/alertes-hebdo.yml) : seuls les inscrits sans alerte
//        depuis 6 jours et demi sont servis, chacun reçoit donc au plus un message par semaine. Une fois par semaine,
//        le fondateur (ADMIN_EMAIL) reçoit aussi le nombre de messages WhatsApp prêts à envoyer à la main.
//   POST /api/alertes/envoi {action: 'whatsapp_fait', id}   note qu'un message WhatsApp a été envoyé à la main
// Une opportunité est « nouvelle » pour un inscrit si elle est apparue sur le site après sa dernière alerte.
// Le tout premier message d'un inscrit reprend les meilleures opportunités ouvertes qui lui correspondent.
import {json, ensure, adminCheck, loadItems, matches} from './_commun.js';

const MAX_ITEMS = 8;
const SEMAINE = 6.5 * 864e5; // un peu moins de 7 jours, pour que l'envoi du matin ne glisse pas d'un jour chaque semaine

const fmt = (iso, en) => { const d = new Date(String(iso).slice(0, 10) + 'T12:00:00Z'); return isNaN(d) ? '' : d.toLocaleDateString(en ? 'en-GB' : 'fr-FR', {day: 'numeric', month: 'long', timeZone: 'UTC'}); };
const escHtml = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

// Retient la date d'arrivée de chaque opportunité. La toute première fois, tout le catalogue compte comme « déjà là ».
const stamp = async (db, items) => {
  const known = new Set((await db.prepare('SELECT id FROM alertes_vues').all()).results.map(r => r.id));
  const first = known.size === 0, t = Date.now();
  const fresh = items.filter(it => !known.has(it.id));
  for (let i = 0; i < fresh.length; i += 50) await db.batch(fresh.slice(i, i + 50).map(it => db.prepare('INSERT OR IGNORE INTO alertes_vues (id, vu_le) VALUES (?, ?)').bind(it.id, first ? 0 : t)));
  const seen = new Map((await db.prepare('SELECT id, vu_le FROM alertes_vues').all()).results.map(r => [r.id, r.vu_le]));
  items.forEach(it => { it.vu = seen.get(it.id) || 0; });
};

const pick = (s, items) => {
  const mine = items.filter(it => matches(s, it));
  const since = s.dernier_envoi || 0;
  const list = s.dernier_envoi ? mine.filter(it => it.vu > Math.max(since, s.cree_le)) : mine;
  return list.sort((a, b) => (a.dl || '9999').localeCompare(b.dl || '9999')).slice(0, MAX_ITEMS);
};

const compose = (s, list, origin) => {
  const en = s.langue === 'en', name = it => it.n[en ? 1 : 0];
  const link = it => `${origin}/o/${it.id}${en ? '?l=en' : ''}`;
  // Liens de partage WhatsApp : une opportunité à transférer à un ami, ou l'invitation à recevoir les alertes
  const waShare = txt => `https://wa.me/?text=${encodeURIComponent(txt)}`;
  const shareIt = it => waShare(`${name(it)}${it.dl ? ` (${en ? 'deadline' : 'date limite'} ${fmt(it.dl, en)})` : ''}\n${link(it)}`);
  const invite = waShare(en ? `I get the new scholarships, internships and jobs for young Africans every week, free, with SYX Africa. Sign up too: ${origin}/#alertes`
    : `Je reçois chaque semaine les nouvelles bourses, stages et emplois pour les jeunes Africains, gratuitement, avec SYX Africa. Inscris-toi aussi : ${origin}/#alertes`);
  const first = !s.dernier_envoi;
  const hello = s.nom ? (en ? `Hello ${s.nom},` : `Bonjour ${s.nom},`) : (en ? 'Hello,' : 'Bonjour,');
  const merci = first ? (en ? 'Thank you for signing up for SYX Africa alerts. ' : 'Merci de votre inscription aux alertes SYX Africa. ') : '';
  const sign = en ? 'Kind regards,\nThe SYX Africa team' : 'Bien cordialement,\nL’équipe SYX Africa';
  const intro = first ? (en ? 'Here are the open opportunities that match your profile:' : 'Voici les opportunités ouvertes qui correspondent à votre profil :')
    : (en ? 'New opportunities that match your profile:' : 'Nouvelles opportunités qui correspondent à votre profil :');
  const line = it => `• ${name(it)}${it.dl ? ` (${en ? 'deadline' : 'date limite'} ${fmt(it.dl, en)})` : ''}`;
  const stop = `${origin}/api/alertes?stop=${s.jeton}`;
  const safe = en ? 'SYX Africa will never ask you for money.' : 'SYX Africa ne vous demandera jamais d’argent.';
  const wa = `${hello}\n${intro}\n\n${list.map(it => `${line(it)}\n${link(it)}`).join('\n\n')}\n\n${safe}\n${en ? 'To stop these alerts, reply STOP.' : 'Pour ne plus recevoir ces alertes, répondez STOP.'}`;
  const subject = first ? (en ? 'Your SYX Africa alerts' : 'Vos alertes SYX Africa') : (en ? `${list.length} new opportunities for you` : `${list.length} nouvelles opportunités pour vous`);
  const rhythm = en ? 'You get at most one alert a week, only when there is something new. Change your choices in My space:' : 'Vous recevez au plus une alerte par semaine, seulement quand il y a du nouveau. Modifiez vos choix dans Mon espace :';
  const space = `${origin}/espace/#alertes`;
  const text = `${hello}\n\n${merci}${intro}\n\n${list.map(it => `${line(it)}\n${link(it)}`).join('\n\n')}\n\n${en ? 'Know someone who would be interested? Share on WhatsApp' : 'Un ami pourrait être intéressé ? Partagez sur WhatsApp'} : ${invite}\n\n${safe}\n${rhythm} ${space}\n${en ? 'Unsubscribe' : 'Se désinscrire'} : ${stop}\n\n${sign}`;
  const html = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#f3f5f9;font-family:Arial,sans-serif;color:#141a26"><div style="max-width:560px;margin:0 auto;padding:28px 18px">
<div style="background:#102653;color:#fff;border-radius:16px 16px 0 0;padding:14px 24px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding-right:12px;vertical-align:middle"><img src="${escHtml(origin)}/logo-syx-africa-blanc.png" width="44" height="44" alt="" style="display:block;width:44px;height:44px;border:0"></td><td style="vertical-align:middle;color:#fff;font-family:Arial,sans-serif;font-weight:bold;font-size:20px">SYX Africa</td></tr></table></div>
<div style="background:#fff;border-radius:0 0 16px 16px;padding:24px;line-height:1.55;font-size:15px"><p>${escHtml(hello)}</p><p>${escHtml(merci + intro)}</p>
${list.map(it => `<p style="margin:0 0 14px"><a href="${escHtml(link(it))}" style="color:#0b4a8f;font-weight:bold">${escHtml(name(it))}</a><br><span style="color:#5b6477;font-size:13px">${it.dl ? `${en ? 'Deadline' : 'Date limite'} : ${escHtml(fmt(it.dl, en))} · ` : ''}<a href="${escHtml(shareIt(it))}" style="color:#128c4a">${en ? 'Share on WhatsApp' : 'Partager sur WhatsApp'}</a></span></p>`).join('')}
<div style="margin:20px 0 6px;padding:14px 16px;background:#eaf7ef;border-radius:12px;font-size:14px">${en ? 'Know someone who would be interested?' : 'Un ami pourrait être intéressé ?'}<br><a href="${escHtml(invite)}" style="display:inline-block;margin-top:8px;background:#25d366;color:#fff;text-decoration:none;font-weight:bold;padding:9px 16px;border-radius:999px">${en ? 'Invite them on WhatsApp' : 'L’inviter sur WhatsApp'}</a></div>
<p style="font-size:13px;color:#5b6477">${escHtml(safe)}</p><p style="margin:16px 0 0">${escHtml(sign).replace(/\n/g, '<br>')}</p></div>
<p style="font-size:12px;color:#5b6477;text-align:center;line-height:1.5">${escHtml(rhythm)} <a href="${escHtml(space)}" style="color:#5b6477">${en ? 'My space' : 'Mon espace'}</a><br><a href="${escHtml(stop)}" style="color:#5b6477">${en ? 'Unsubscribe' : 'Se désinscrire'}</a></p></div></body></html>`;
  return {subject, text, html, wa};
};

const prepare = async (request, env, hebdo = false) => {
  const origin = new URL(request.url).origin;
  await ensure(env.DB);
  const items = await loadItems(env, origin);
  await stamp(env.DB, items);
  const subs = (await env.DB.prepare('SELECT * FROM alertes ORDER BY id').all()).results;
  const t = Date.now();
  const due = hebdo ? subs.filter(s => !s.dernier_envoi || t - s.dernier_envoi >= SEMAINE) : subs;
  const ready = due.map(s => { const list = pick(s, items); return list.length ? {s, list, m: compose(s, list, origin)} : null; }).filter(Boolean);
  return {subs, ready, items};
};

// Les messages WhatsApp partent à la main : une fois par semaine, le fondateur reçoit un rappel avec le lien de la page d'envoi.
const recapWhatsApp = async (request, env, n) => {
  if (!env.ADMIN_EMAIL) return false;
  const last = await env.DB.prepare("SELECT vu_le FROM alertes_vues WHERE id = '__recap_whatsapp__'").first();
  if (last && Date.now() - last.vu_le < SEMAINE) return false;
  const url = new URL(request.url).origin + '/admin/alertes.html';
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST', headers: {'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json'},
    body: JSON.stringify({sender: {email: env.MAIL_FROM, name: 'SYX Africa'}, to: [{email: env.ADMIN_EMAIL}],
      subject: `${n} alerte${n > 1 ? 's' : ''} WhatsApp à envoyer cette semaine`,
      textContent: `Bonjour,\n\nLes e-mails d'alerte de la semaine sont partis tout seuls. ${n} inscrit${n > 1 ? 's' : ''} sur WhatsApp attend${n > 1 ? 'ent' : ''} aussi ${n > 1 ? 'leur' : 'son'} message.\n\nOuvrez ${url}, entrez votre clé, puis touchez « Envoyer » sur chaque ligne : le message est déjà écrit.\n\nSYX Africa`})
  }).catch(() => null);
  if (!(res && res.ok)) return false;
  await env.DB.prepare("INSERT INTO alertes_vues (id, vu_le) VALUES ('__recap_whatsapp__', ?) ON CONFLICT (id) DO UPDATE SET vu_le = excluded.vu_le").bind(Date.now()).run();
  return true;
};

export const onRequestGet = async ({request, env}) => {
  const no = adminCheck(request, env); if (no) return no;
  if (new URL(request.url).searchParams.get('format') === 'csv') {
    await ensure(env.DB);
    const rows = (await env.DB.prepare('SELECT canal, contact, nom, pays, niveau, interets, domaines, langue, cree_le, dernier_envoi, nb_envois FROM alertes ORDER BY id').all()).results;
    const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`, d = v => v ? new Date(v).toISOString().slice(0, 10) : '';
    const csv = ['canal;contact;nom;pays;niveau;rubriques;domaines;langue;inscrit_le;derniere_alerte;alertes_recues']
      .concat(rows.map(r => [r.canal, r.contact, r.nom, r.pays, r.niveau, r.interets, r.domaines, r.langue, d(r.cree_le), d(r.dernier_envoi), r.nb_envois].map(q).join(';'))).join('\n');
    return new Response('\ufeff' + csv, {headers: {'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="syx-alertes.csv"', 'cache-control': 'no-store'}});
  }
  const {subs, ready, items} = await prepare(request, env);
  return json({
    inscrits: {email: subs.filter(s => s.canal === 'email').length, whatsapp: subs.filter(s => s.canal === 'whatsapp').length},
    opportunites: items.length, mail_branche: !!(env.BREVO_API_KEY && env.MAIL_FROM),
    emails: ready.filter(r => r.s.canal === 'email').map(r => ({contact: r.s.contact, nom: r.s.nom, nb: r.list.length, sujet: r.m.subject})),
    whatsapp: ready.filter(r => r.s.canal === 'whatsapp').map(r => ({id: r.s.id, contact: r.s.contact, nom: r.s.nom, nb: r.list.length, lien: `https://wa.me/${r.s.contact}?text=${encodeURIComponent(r.m.wa)}`}))
  });
};

export const onRequestPost = async ({request, env}) => {
  const no = adminCheck(request, env); if (no) return no;
  let b; try { b = await request.json(); } catch (e) { return json({erreur: 'format'}, 400); }
  await ensure(env.DB);
  if (b.action === 'whatsapp_fait') {
    await env.DB.prepare('UPDATE alertes SET dernier_envoi = ?, nb_envois = nb_envois + 1 WHERE id = ? AND canal = ?').bind(Date.now(), +b.id || 0, 'whatsapp').run();
    return json({ok: true});
  }
  if (b.action !== 'envoyer') return json({erreur: 'action'}, 400);
  if (!(env.BREVO_API_KEY && env.MAIL_FROM)) return json({erreur: 'sans-mail'}, 503);
  const hebdo = b.hebdo === true;
  const {ready} = await prepare(request, env, hebdo);
  const max = Math.min(+b.max || Infinity, +env.ALERTES_MAX_PAR_ENVOI || 40);
  const todo = ready.filter(r => r.s.canal === 'email').slice(0, max);
  let ok = 0, ko = 0;
  for (const r of todo) {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST', headers: {'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json'},
      body: JSON.stringify({sender: {email: env.MAIL_FROM, name: 'SYX Africa'}, to: [{email: r.s.contact}], subject: r.m.subject, textContent: r.m.text, htmlContent: r.m.html,
        headers: {'List-Unsubscribe': `<${new URL(request.url).origin}/api/alertes?stop=${r.s.jeton}>`}})
    }).catch(() => null);
    if (res && res.ok) { ok++; await env.DB.prepare('UPDATE alertes SET dernier_envoi = ?, nb_envois = nb_envois + 1 WHERE id = ?').bind(Date.now(), r.s.id).run(); } else ko++;
  }
  const wa = ready.filter(r => r.s.canal === 'whatsapp').length;
  const recap = hebdo && wa ? await recapWhatsApp(request, env, wa) : false;
  return json({ok: true, envoyes: ok, echecs: ko, restants: Math.max(0, ready.filter(r => r.s.canal === 'email').length - todo.length), whatsapp_prets: wa, recap_envoye: recap});
};
