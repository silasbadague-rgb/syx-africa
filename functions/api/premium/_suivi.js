// Alertes prioritaires et rappels des dates limites pour les abonnés Premium actifs (ce fichier ne crée aucune adresse).
// Chaque abonné actif dont la formule comprend les alertes (toutes sauf « relecture ») et qui a donné son e-mail reçoit :
//  - dès l'ouverture de son accès : les opportunités ouvertes qui correspondent à son profil ;
//  - chaque jour ensuite, s'il y a du nouveau : les opportunités apparues depuis son dernier message (les alertes gratuites partent une fois par semaine) ;
//  - un rappel 30, 7 puis 2 jours avant chaque date limite qui le concerne.
// Le profil vient de son inscription aux alertes gratuites (même e-mail) si elle existe, sinon de sa préinscription Premium (pays, niveau, domaine).
// Ordre : bourses, concours, stages, formations, puis au plus 2 emplois qui visent son pays. Rien qui ferme dans moins de 3 jours.
import {loadItems, matches, RUB, ensure as ensureAlertes} from '../alertes/_commun.js';
import {ensure, sendMail, canMail, siteUrl, salut} from '../_base.js';

const SANS_ALERTES = ['relecture'];
const PALIERS = [30, 7, 2];
const MAX_NOUVEAUTES = 8, MAX_RAPPELS = 12, MAX_EMPLOIS = 2;
const DELAI_MIN = 3; // une opportunité qui ferme dans moins de 3 jours n'est plus proposée comme nouveauté : trop tard pour préparer un dossier
// Ordre de présentation : d'abord ce qui sert un étudiant (bourses, concours, stages), les emplois en dernier
const rang = it => it.page === 'bourses' ? 0 : it.page === 'concours' ? 1 : it.page === 'emplois' && it.type !== 'emploi' ? 2 : it.page === 'formations' ? 3 : it.page === 'agriculture' ? 4 : 5;
const JOUR = 864e5;

const escHtml = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const fmt = (iso, en) => { const d = new Date(String(iso).slice(0, 10) + 'T12:00:00Z'); return isNaN(d) ? '' : d.toLocaleDateString(en ? 'en-GB' : 'fr-FR', {day: 'numeric', month: 'long', timeZone: 'UTC'}); };
const champ = (msg, k) => { const m = String(msg || '').match(new RegExp('^' + k + ': ?(.*)$', 'm')); return m ? m[1].trim() : ''; };
const jours = (dl, today) => Math.round((Date.parse(String(dl).slice(0, 10) + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / JOUR);

let pret = false;
const ensureSuivi = async db => {
  if (pret) return;
  await db.prepare('CREATE TABLE IF NOT EXISTS premium_envois (premium_id INTEGER NOT NULL, cle TEXT NOT NULL, envoye_le INTEGER NOT NULL, PRIMARY KEY (premium_id, cle))').run();
  pret = true;
};

// Date d'arrivée de chaque opportunité, partagée avec les alertes gratuites (table alertes_vues)
const dater = async (db, items) => {
  const known = new Map((await db.prepare('SELECT id, vu_le FROM alertes_vues').all()).results.map(r => [r.id, r.vu_le]));
  const first = known.size === 0, t = Date.now(), fresh = items.filter(it => !known.has(it.id));
  for (let i = 0; i < fresh.length; i += 50) await db.batch(fresh.slice(i, i + 50).map(it => db.prepare('INSERT OR IGNORE INTO alertes_vues (id, vu_le) VALUES (?, ?)').bind(it.id, first ? 0 : t)));
  fresh.forEach(it => known.set(it.id, first ? 0 : t));
  items.forEach(it => { it.vu = known.get(it.id) || 0; });
};

export const abonnesActifs = async db => {
  const today = new Date().toISOString().slice(0, 10);
  const rows = (await db.prepare("SELECT * FROM premium WHERE statut = 'actif' AND email IS NOT NULL AND email <> ''").all()).results;
  return rows.filter(p => !SANS_ALERTES.includes(p.formule) && (!p.debut || p.debut <= today) && (!p.fin || p.fin >= today));
};

const profil = async (db, p) => {
  const a = await db.prepare("SELECT * FROM alertes WHERE canal = 'email' AND contact = ?").bind(String(p.email).toLowerCase()).first().catch(() => null);
  const niveau = champ(p.message, 'niveau'), domaine = champ(p.message, 'domaine');
  return {
    pays: (a && a.pays) || (/^[A-Z]{2}$/.test(p.pays || '') ? p.pays : ''),
    niveau: (a && a.niveau) || niveau, interets: (a && a.interets) || '', domaines: (a && a.domaines) || (/^[a-z]+$/.test(domaine) ? domaine : ''),
    langue: (a && a.langue) || champ(p.message, 'langue') || 'fr',
    civilite: champ(p.message, 'civilite') || ((await db.prepare('SELECT civilite FROM comptes WHERE email = ?').bind(String(p.email).toLowerCase()).first().catch(() => null)) || {}).civilite || ''
  };
};

// Ce qui partirait aujourd'hui pour un abonné, sans rien envoyer
const preparer = async (db, p, items, today) => {
  const s = await profil(db, p), en = s.langue === 'en';
  const deja = new Set((await db.prepare('SELECT cle FROM premium_envois WHERE premium_id = ?').bind(p.id).all()).results.map(r => r.cle));
  const dernier = await db.prepare("SELECT envoye_le FROM premium_envois WHERE premium_id = ? AND cle = '__dernier__'").bind(p.id).first();
  const mine = items.filter(it => matches(s, it));
  const premier = !dernier;
  const doms = (s.domaines || '').split(',').filter(Boolean);
  // une bourse de son domaine passe avant une bourse ouverte à tous les domaines
  const cible = it => it.page === 'bourses' && doms.length && it.dom && !it.dom.includes('*') ? 0 : 1;
  const nouv0 = mine.filter(it => !deja.has('n:' + it.id) && (premier || it.vu > dernier.envoye_le) && (!it.dl || jours(it.dl, today) >= DELAI_MIN))
    // un emploi n'est proposé que s'il vise son pays (les emplois ouverts partout sont trop larges pour une alerte prioritaire)
    .filter(it => !(it.page === 'emplois' && it.type === 'emploi' && !(s.pays && (it.pays || []).includes(s.pays))))
    .sort((a, b) => rang(a) - rang(b) || cible(a) - cible(b) || (a.dl || '9999').localeCompare(b.dl || '9999'));
  const rappels = [], marques = [];
  for (const it of mine) {
    // rappels : les bourses et concours qui lui correspondent ; les autres offres seulement s'il a choisi cette rubrique
    // dans ses alertes et qu'elles visent son pays
    const choisie = (s.interets || '').split(',').includes(RUB[it.page]);
    if (!it.dl || !(it.page === 'bourses' || it.page === 'concours' || (choisie && s.pays && (it.pays || []).includes(s.pays)))) continue;
    const j = jours(it.dl, today); if (j < 1 || j > PALIERS[0]) continue; // pas de rappel le jour même : trop tard
    const palier = PALIERS.filter(x => j <= x).pop(); // le plus petit palier atteint
    if (deja.has(`r${palier}:${it.id}`)) continue;
    rappels.push({it, j});
    PALIERS.filter(x => x >= palier).forEach(x => marques.push(`r${x}:${it.id}`)); // pas de rappel « 30 jours » après celui de 7 jours
  }
  rappels.sort((a, b) => a.j - b.j);
  const r = rappels.slice(0, MAX_RAPPELS), rIds = new Set(r.map(x => x.it.id));
  // une opportunité déjà dans les rappels n'est pas répétée dans les nouveautés (elle compte comme vue)
  return {p, s, en, premier, nouv: plafonner(nouv0.filter(it => !rIds.has(it.id))), rappels: r,
    marques: [...marques.filter(k => rIds.has(k.slice(k.indexOf(':') + 1))), ...r.map(x => 'n:' + x.it.id)]};
};

// au plus MAX_EMPLOIS emplois, pour laisser la place aux bourses, concours et stages
const plafonner = list => { let e = 0; return list.filter(it => !(it.page === 'emplois' && it.type === 'emploi') || ++e <= MAX_EMPLOIS).slice(0, MAX_NOUVEAUTES); };

const composer = (x, origin) => {
  const {p, s, en, premier, nouv, rappels} = x;
  const name = it => it.n[en ? 1 : 0], link = it => `${origin}/o/${it.id}${en ? '?l=en' : ''}`;
  const hello = salut(p.nom, en, s.civilite);
  const quand = j => j === 0 ? (en ? 'today' : 'aujourd’hui') : j === 1 ? (en ? 'tomorrow' : 'demain') : (en ? `in ${j} days` : `dans ${j} jours`);
  const subject = rappels.length && rappels[0].j <= 7
    ? (en ? `Reminder: ${name(rappels[0].it)} closes ${quand(rappels[0].j)}` : `Rappel : ${name(rappels[0].it)} ferme ${quand(rappels[0].j)}`)
    : premier ? (en ? 'Your SYX Premium alerts start today' : 'Vos alertes SYX Premium commencent aujourd’hui')
    : (en ? `${nouv.length} new opportunit${nouv.length > 1 ? 'ies' : 'y'} for you, first` : `${nouv.length} nouvelle${nouv.length > 1 ? 's' : ''} opportunité${nouv.length > 1 ? 's' : ''} pour vous, en avant-première`);
  const tN = premier ? (en ? 'Open opportunities that match your profile:' : 'Les opportunités ouvertes qui correspondent à votre profil :') : (en ? 'Just published, before the weekly alert:' : 'Tout juste publiées, avant l’alerte de la semaine :');
  const tR = en ? 'Deadlines coming up:' : 'Dates limites qui approchent :';
  const ligne = it => `${name(it)}${it.dl ? ` (${en ? 'deadline' : 'date limite'} ${fmt(it.dl, en)})` : ''}`;
  const blocsTxt = [];
  if (rappels.length) blocsTxt.push(tR + '\n\n' + rappels.map(({it, j}) => `• ${name(it)} : ${en ? 'closes' : 'ferme'} ${quand(j)} (${fmt(it.dl, en)})\n${link(it)}`).join('\n\n'));
  if (nouv.length) blocsTxt.push(tN + '\n\n' + nouv.map(it => `• ${ligne(it)}\n${link(it)}`).join('\n\n'));
  const fin = en ? `You receive these alerts as a SYX Premium subscriber. Would you like help with an application? Write to us from the Contact page: ${origin}/#contact` : `Vous recevez ces alertes en tant qu’abonné SYX Premium. Vous souhaitez de l’aide pour une candidature ? Écrivez-nous depuis la page Contact : ${origin}/#contact`;
  const sign = en ? 'Kind regards,\nThe SYX Africa team' : 'Bien cordialement,\nL’équipe SYX Africa';
  const text = `${hello}\n\n${premier ? (en ? 'Thank you for your trust: your Premium access is now open. From now on, you will receive new opportunities as soon as they are published, and a reminder 30, 7 and 2 days before each deadline that concerns you.\n\n' : 'Merci de votre confiance : votre accès Premium est maintenant ouvert. Vous recevrez désormais les nouvelles opportunités dès leur publication, et un rappel 30, 7 et 2 jours avant chaque date limite qui vous concerne.\n\n') : ''}${blocsTxt.join('\n\n')}\n\n${fin}\n\n${sign}`;
  const item = (it, extra) => `<p style="margin:0 0 14px"><a href="${escHtml(link(it))}" style="color:#0b4a8f;font-weight:bold">${escHtml(name(it))}</a><br><span style="color:#5b6477;font-size:13px">${extra}</span></p>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#f3f5f9;font-family:Arial,sans-serif;color:#141a26"><div style="max-width:560px;margin:0 auto;padding:28px 18px">
<div style="background:#102653;color:#fff;border-radius:16px 16px 0 0;padding:14px 24px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding-right:12px;vertical-align:middle"><img src="{{SITE}}/logo-syx-africa-blanc.png" width="44" height="44" alt="" style="display:block;width:44px;height:44px;border:0"></td><td style="vertical-align:middle;color:#fff;font-family:Arial,sans-serif;font-weight:bold;font-size:20px">SYX Africa <span style="color:#DDA52B;font-size:13px;letter-spacing:.08em">PREMIUM</span></td></tr></table></div>
<div style="background:#fff;border-radius:0 0 16px 16px;padding:24px;line-height:1.55;font-size:15px"><p>${escHtml(hello)}</p>
${premier ? `<p>${escHtml(en ? 'Thank you for your trust: your Premium access is now open. From now on, you will receive new opportunities as soon as they are published, and a reminder 30, 7 and 2 days before each deadline that concerns you.' : 'Merci de votre confiance : votre accès Premium est maintenant ouvert. Vous recevrez désormais les nouvelles opportunités dès leur publication, et un rappel 30, 7 et 2 jours avant chaque date limite qui vous concerne.')}</p>` : ''}
${rappels.length ? `<p style="font-weight:bold;margin-top:18px">${escHtml(tR)}</p>${rappels.map(({it, j}) => item(it, `<b style="color:${j <= 2 ? '#b42318' : j <= 7 ? '#9a5b00' : '#5b6477'}">${escHtml((en ? 'Closes ' : 'Ferme ') + quand(j))}</b> · ${escHtml(fmt(it.dl, en))}`)).join('')}` : ''}
${nouv.length ? `<p style="font-weight:bold;margin-top:18px">${escHtml(tN)}</p>${nouv.map(it => item(it, it.dl ? `${en ? 'Deadline' : 'Date limite'} : ${escHtml(fmt(it.dl, en))}` : escHtml(en ? 'No fixed deadline' : 'Sans date limite fixe'))).join('')}` : ''}
<p style="font-size:13px;color:#5b6477;margin-top:20px">${escHtml(fin)}</p><p style="margin:16px 0 0">${escHtml(sign).replace(/\n/g, '<br>')}</p></div>
<p style="font-size:12px;color:#5b6477;text-align:center">${en ? 'SYX Africa will never ask you for money outside the Premium page of the site, nor for your password.' : 'SYX Africa ne vous demandera jamais d’argent en dehors de la page Premium du site, ni votre mot de passe.'}</p></div></body></html>`;
  return {subject, text, html};
};

/* Envoie ce qui est dû. seul : l'id d'un abonné (ouverture de son accès), sinon tous les abonnés actifs.
   simuler : ne rien envoyer, rendre seulement ce qui partirait. */
export const suiviPremium = async (env, {seul = null, max = 30, simuler = false} = {}) => {
  await ensure(env.DB); await ensureAlertes(env.DB); await ensureSuivi(env.DB);
  const origin = siteUrl(env), today = new Date().toISOString().slice(0, 10);
  let subs = await abonnesActifs(env.DB); if (seul) subs = subs.filter(p => p.id === +seul);
  if (!subs.length) return {abonnes: 0, envoyes: 0, prets: []};
  const items = await loadItems(env, origin); await dater(env.DB, items);
  const out = {abonnes: subs.length, envoyes: 0, echecs: 0, restants: 0, prets: []};
  const todo = [];
  for (const p of subs) { const x = await preparer(env.DB, p, items, today); if (x.premier || x.nouv.length || x.rappels.length) todo.push(x); }
  out.prets = todo.map(x => ({id: x.p.id, nom: x.p.nom, nouveautes: x.nouv.length, rappels: x.rappels.length, premier: x.premier}));
  if (simuler || !canMail(env)) return {...out, mail_branche: canMail(env)};
  for (const x of todo.slice(0, max)) {
    const m = composer(x, origin);
    const ok = await sendMail(env, x.p.email, m.subject, m.text, m.html).catch(() => false);
    if (!ok) { out.echecs++; continue; }
    out.envoyes++;
    const t = Date.now(), cles = ['__dernier__', ...x.nouv.map(it => 'n:' + it.id), ...x.marques];
    for (let i = 0; i < cles.length; i += 50) await env.DB.batch(cles.slice(i, i + 50).map(k => env.DB.prepare('INSERT INTO premium_envois (premium_id, cle, envoye_le) VALUES (?, ?, ?) ON CONFLICT (premium_id, cle) DO UPDATE SET envoye_le = excluded.envoye_le').bind(x.p.id, k, t)));
  }
  out.restants = Math.max(0, todo.length - max);
  return out;
};
