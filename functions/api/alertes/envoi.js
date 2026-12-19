// Envoi des alertes, réservé au fondateur (clé ADMIN_KEY dans l'en-tête x-cle-admin). Utilisé par la page /admin/alertes.html.
//   GET  /api/alertes/envoi              ce qui partirait maintenant : nombre d'inscrits, e-mails prêts, messages WhatsApp prêts
//   GET  /api/alertes/envoi?format=csv   la liste des inscrits
//   POST /api/alertes/envoi {action: 'envoyer'}             envoie les e-mails (Brevo), au plus 250 par appel
//   POST /api/alertes/envoi {action: 'whatsapp_fait', id}   note qu'un message WhatsApp a été envoyé à la main
// Une opportunité est « nouvelle » pour un inscrit si elle est apparue sur le site après sa dernière alerte.
// Le tout premier message d'un inscrit reprend les meilleures opportunités ouvertes qui lui correspondent.
import {json, ensure, adminCheck, loadItems, matches} from './_commun.js';

const MAX_ITEMS = 8;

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
  const first = !s.dernier_envoi;
  const hello = s.nom ? (en ? `Hello ${s.nom},` : `Bonjour ${s.nom},`) : (en ? 'Hello,' : 'Bonjour,');
  const intro = first ? (en ? 'Here are the open opportunities that match your profile:' : 'Voici les opportunités ouvertes qui correspondent à votre profil :')
    : (en ? 'New opportunities that match your profile:' : 'Nouvelles opportunités qui correspondent à votre profil :');
  const line = it => `• ${name(it)}${it.dl ? ` (${en ? 'deadline' : 'date limite'} ${fmt(it.dl, en)})` : ''}`;
  const stop = `${origin}/api/alertes?stop=${s.jeton}`;
  const safe = en ? 'SYX Africa will never ask you for money.' : 'SYX Africa ne vous demandera jamais d’argent.';
  const wa = `${hello}\n${intro}\n\n${list.map(it => `${line(it)}\n${link(it)}`).join('\n\n')}\n\n${safe}\n${en ? 'To stop these alerts, reply STOP.' : 'Pour ne plus recevoir ces alertes, répondez STOP.'}`;
  const subject = first ? (en ? 'Your SYX Africa alerts' : 'Vos alertes SYX Africa') : (en ? `${list.length} new opportunities for you` : `${list.length} nouvelles opportunités pour vous`);
  const text = `${hello}\n\n${intro}\n\n${list.map(it => `${line(it)}\n${link(it)}`).join('\n\n')}\n\n${safe}\n${en ? 'Unsubscribe' : 'Se désinscrire'} : ${stop}`;
  const html = `<!doctype html><html><body style="margin:0;background:#f3f5f9;font-family:Arial,sans-serif;color:#141a26"><div style="max-width:560px;margin:0 auto;padding:28px 18px">
<div style="background:#102653;color:#fff;border-radius:16px 16px 0 0;padding:18px 24px;font-weight:bold;font-size:18px">SYX Africa</div>
<div style="background:#fff;border-radius:0 0 16px 16px;padding:24px;line-height:1.55;font-size:15px"><p>${escHtml(hello)}</p><p>${escHtml(intro)}</p>
${list.map(it => `<p style="margin:0 0 14px"><a href="${escHtml(link(it))}" style="color:#0b4a8f;font-weight:bold">${escHtml(name(it))}</a>${it.dl ? `<br><span style="color:#5b6477;font-size:13px">${en ? 'Deadline' : 'Date limite'} : ${escHtml(fmt(it.dl, en))}</span>` : ''}</p>`).join('')}
<p style="font-size:13px;color:#5b6477">${escHtml(safe)}</p></div>
<p style="font-size:12px;color:#5b6477;text-align:center"><a href="${escHtml(stop)}" style="color:#5b6477">${en ? 'Unsubscribe' : 'Se désinscrire'}</a></p></div></body></html>`;
  return {subject, text, html, wa};
};

const prepare = async (request, env) => {
  const origin = new URL(request.url).origin;
  await ensure(env.DB);
  const items = await loadItems(env, origin);
  await stamp(env.DB, items);
  const subs = (await env.DB.prepare('SELECT * FROM alertes ORDER BY id').all()).results;
  const ready = subs.map(s => { const list = pick(s, items); return list.length ? {s, list, m: compose(s, list, origin)} : null; }).filter(Boolean);
  return {subs, ready, items};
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
  const {ready} = await prepare(request, env);
  const max = +env.ALERTES_MAX_PAR_ENVOI || 250;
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
  return json({ok: true, envoyes: ok, echecs: ko, restants: Math.max(0, ready.filter(r => r.s.canal === 'email').length - todo.length)});
};
