/* SYX Africa : confort des jeunes sur le site.
   - liens directs vers une offre partagée (#bourses/nom-de-la-bourse), avec sa fiche à l'arrivée
   - alertes personnalisées (pays, niveau, rubriques, domaines ; par e-mail ou WhatsApp) et « Pour vous » sur l'accueil
   - témoignages et réussites sur l'accueil
   - installation sur l'écran d'accueil du téléphone, et lecture hors connexion
   Ce fichier se charge après la page (defer) et s'appuie sur ses outils : exposés par window.SYXB. */
(() => {
  'use strict';
  const B = window.SYXB; if (!B) return;
  const T = v => B.T(v), esc = v => B.esc(v), store = B.store, fmtDate = v => B.fmtDate(v), shareBar = (...a) => B.shareBar(...a), flag = c => B.flag(c);
  const en = () => B.lang === 'en';
  const L = (fr, e) => en() ? e : fr;
  const both = (fr, e) => `<span class="fr">${fr}</span><span class="en">${e}</span>`;
  const hosted = B.hosted;
  const slug = v => B.slugOf(v);
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }; // à l'heure de l'appareil
  const SITE = {wa: '', chaine: ''}; // numéro WhatsApp de SYX Africa et lien de la chaîne WhatsApp, réglés dans /admin (Réglages du site)

  /* ---------- styles ---------- */
  const css = `
.syx-pop{position:fixed;inset:0;z-index:400;background:rgba(10,20,40,.55);display:flex;align-items:flex-end;justify-content:center;padding:0}
.syx-pop>div{background:#fff;color:#141210;width:100%;max-width:640px;max-height:88vh;overflow:auto;border-radius:18px 18px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom));box-shadow:0 -10px 40px rgba(0,0,0,.25)}
@media(min-width:700px){.syx-pop{align-items:center}.syx-pop>div{border-radius:18px;padding:28px}}
.syx-pop .k{font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#5e564c;margin:0 0 6px}
.syx-pop h2{font-size:26px;margin:0 0 10px}.syx-pop .dl{display:inline-block;background:#102653;color:#fff;border-radius:6px;padding:3px 10px;font-weight:700;font-size:14px;margin:0 0 12px}
.syx-pop .acts{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0 4px}.syx-pop .x{float:right;background:none;border:0;font-size:28px;line-height:1;cursor:pointer;color:#5e564c;padding:0 4px}
.syx-hl{outline:3px solid #f2b705;outline-offset:4px;border-radius:6px;transition:outline-color 2s}
.syx-for,.syx-tem{margin-top:34px}
.syx-for ul{list-style:none;padding:0;margin:12px 0 0;display:grid;gap:10px}
.syx-for li a{display:flex;gap:12px;justify-content:space-between;align-items:center;background:#fff;border:1px solid var(--rule,#e6ded0);border-radius:12px;padding:12px 14px;text-decoration:none;color:inherit}
.syx-for li a:hover{border-color:#102653}.syx-for small{color:var(--soft,#5e564c);flex:0 0 auto;max-width:42%;text-align:right;font-size:13px}
.syx-new{display:inline-block;background:#1f8f4e;color:#fff;font-size:11px;font-weight:700;border-radius:4px;padding:1px 6px;margin-right:6px;vertical-align:2px;text-transform:uppercase;letter-spacing:.03em}
.syx-for .hd{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap}
.syx-tem .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px;margin-top:12px}
.syx-tem figure{margin:0;background:#fff;border:1px solid var(--rule,#e6ded0);border-radius:14px;padding:18px}
.syx-tem blockquote{margin:0 0 12px;font-size:16px;line-height:1.55}.syx-tem figcaption{display:flex;gap:10px;align-items:center;font-size:14px;color:var(--soft,#5e564c)}
.syx-tem figcaption img.ph{width:44px;height:44px;border-radius:50%;object-fit:cover}.syx-tem figcaption b{color:var(--ink,#141210);display:block}
.syx-tem .cta{background:#f4f6f9;border-radius:14px;padding:18px 20px;display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.syx-tem .cta p{margin:0}
.syx-bar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(16px + var(--syx-bb,0px));z-index:300;width:min(560px,calc(100% - 24px));background:#102653;color:#fff;border-radius:14px;padding:12px 14px;display:flex;gap:12px;align-items:center;box-shadow:0 8px 30px rgba(0,0,0,.25);font-size:15px;line-height:1.4}
.syx-bar p{margin:0;flex:1}.syx-bar button,.syx-bar a{font:inherit;font-weight:700;border:0;border-radius:999px;padding:8px 14px;cursor:pointer;background:#f2b705;color:#102653;text-decoration:none;white-space:nowrap}
.syx-bar .no{background:none;color:#fff;opacity:.8;padding:8px 6px}
.syx-bar.off{background:#5b4a00}.syx-bar img{width:36px;height:36px;border-radius:8px}
.alf .syx-canal{display:flex;gap:10px;flex-wrap:wrap}.alf .syx-canal label{display:flex;gap:6px;align-items:center;border:1px solid var(--rule,#e6ded0);border-radius:999px;padding:6px 14px;cursor:pointer}
.alf .syx-canal label:has(input:checked){border-color:#102653;background:#eef3fa;font-weight:700}
.alf .syx-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.syx-ok{margin:12px 0 0;scroll-margin-bottom:96px;background:#e9f6ee;border-left:4px solid #1f8f4e;padding:12px 14px;border-radius:8px;color:#14532d}
.syx-wa-btn{display:inline-flex;gap:8px;align-items:center;background:#1f8f4e!important;color:#fff!important;border-color:#1f8f4e!important}
.ft-app{margin-top:14px}.ft-app button{font:inherit;font-weight:700;background:#fff;color:#102653;border:0;border-radius:999px;padding:9px 16px;cursor:pointer}
body.lite .syx-tem figcaption img.ph{display:none}
.syx-sig-b{background:none;border:0;padding:0;font:inherit;color:#9a2b1d;text-decoration:underline;cursor:pointer}
.syx-sig{display:grid;gap:10px;margin-top:10px;background:#fbf6f4;border-radius:12px;padding:14px}.syx-sig.hide{display:none}
.syx-sig label{display:grid;gap:4px;font-size:14px;font-weight:600}.syx-sig select,.syx-sig textarea,.syx-sig input{font:inherit;font-weight:400;padding:8px 10px;border:1px solid #d9cfc2;border-radius:8px;background:#fff}
.syx-sig .syx-hp{position:absolute;left:-9999px;width:1px;height:1px}.syx-sig-m{margin:0;font-size:14px}.syx-sig-m.ok{background:#e9f6ee;border-left:4px solid #1f8f4e;padding:10px 12px;border-radius:8px;color:#14532d}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- langue demandée par un lien partagé (?lang=en) ---------- */
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if ((q === 'en' || q === 'fr') && q !== B.lang) B.setLang(q); if (q) history.replaceState(null, '', location.pathname + location.hash);
  } catch (e) {}

  /* ---------- toutes les opportunités, sous une forme commune ---------- */
  const arr = v => Array.isArray(v) ? v : [v, v];
  const items = page => {
    const out = [];
    const add = (list, f) => { try { (list || []).forEach(x => { const it = f(x); if (it && it.n && it.n[0]) { it.page = page; it.id = page + '/' + slug(it.n[0]); out.push(it); } }); } catch (e) {} };
    if (page === 'bourses') add(B.BOURSES, b => ({n: [b.n, b.n], d: b.t, dl: b.closed ? '' : b.dl, u: b.u, pays: b.pays || [], niv: b.niv || [], dom: b.dom || ['*'], k: ['Bourse', 'Scholarship']}));
    if (page === 'emplois') { add(B.OFFRES, o => ({n: arr(o.n), d: o.c, dl: o.dl, u: o.u, pays: o.pays || [], org: o.org, k: ['Stage ou emploi', 'Internship or job']})); add(B.EMPLOIS, o => ({n: arr(o.n), d: o.t, u: o.u, k: ['Site d’emplois', 'Job site']})); }
    if (page === 'formations') add(B.FORMATIONS, f => ({n: arr(f.n), d: f.t, u: f.u, k: ['Formation gratuite', 'Free course']}));
    if (page === 'concours') add(B.CONCOURS, c => ({n: [c.n, c.nen || c.n], d: c.t, dl: c.dl || c.ep || '', pays: c.pays || [], u: c.u, k: ['Concours', 'Competition']}));
    if (page === 'agriculture') add(B.AGRIOPP, a => ({n: arr(a.n), d: a.c, dl: a.dl, u: a.u, pays: a.pays || [], k: ['Agriculture', 'Agriculture']}));
    return out;
  };
  const PAGES_OK = ['bourses', 'emplois', 'formations', 'concours', 'agriculture', 'ecoles'];
  const open = it => !it.dl || it.dl >= today();
  const findItem = (page, g) => items(page).find(it => it.n.some(n => slug(n) === g));

  /* ---------- lien direct vers une offre : fiche affichée par-dessus la liste ---------- */
  let shown = '';
  const closePop = () => { const p = document.querySelector('.syx-pop'); if (p) p.remove(); document.removeEventListener('keydown', escKey); };
  const escKey = e => { if (e.key === 'Escape') closePop(); };
  const pop = (page, it) => {
    closePop();
    const name = T(it.n), dl = it.dl && true ? fmtDate(it.dl) : '';
    const d = document.createElement('div'); d.className = 'syx-pop'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', name);
    d.innerHTML = `<div><button type="button" class="x" aria-label="${L('Fermer', 'Close')}">×</button><p class="k">${esc(T(it.k))}${it.org ? ' · ' + esc(it.org) : ''}</p><h2>${esc(name)}</h2>${dl ? `<p class="dl">${L('Date limite', 'Deadline')} : ${esc(dl)}${it.dl < today() ? ' · ' + L('clôturée', 'closed') : ''}</p>` : ''}${it.d ? `<p>${esc(T(it.d))}</p>` : ''}
      <div class="acts">${it.u ? `<a class="btn" href="${esc(it.u)}" target="_blank" rel="noopener">${L('Page officielle', 'Official page')} ↗</a>` : ''}<button type="button" class="btn ghost" data-close>${L('Voir toute la liste', 'See the whole list')}</button></div>
      ${true ? shareBar(name, page, it.dl) : ''}<p class="muted" style="font-size:13px;margin-top:14px">${L('Postulez uniquement sur la page officielle.', 'Apply only on the official page.')}</p>
      ${hosted ? `<p style="font-size:13px;margin:6px 0 0"><button type="button" class="syx-sig-b" data-sig>${L('Signaler cette offre (arnaque, argent demandé, lien cassé…)', 'Report this offer (scam, money requested, broken link…)')}</button></p>
      <form class="syx-sig hide" novalidate><label>${L('Que se passe-t-il ?', 'What is wrong?')}<select name="motif">${[['arnaque', 'Arnaque ou faux recruteur', 'Scam or fake recruiter'], ['argent', 'On me demande de l’argent', 'I am asked for money'], ['lien', 'Lien cassé ou faux', 'Broken or fake link'], ['expiree', 'Offre expirée', 'Expired offer'], ['erreur', 'Information fausse', 'Wrong information'], ['autre', 'Autre', 'Other']].map(([v, f, e]) => `<option value="${v}">${L(f, e)}</option>`).join('')}</select></label>
        <label>${L('Détails (facultatif)', 'Details (optional)')}<textarea name="detail" maxlength="1500" rows="3"></textarea></label>
        <label>${L('Votre e-mail ou WhatsApp, si nous avons une question (facultatif)', 'Your e-mail or WhatsApp, in case we have a question (optional)')}<input name="contact" maxlength="120"></label>
        <input name="site" class="syx-hp" tabindex="-1" autocomplete="off" aria-hidden="true">
        <button class="btn" type="submit">${L('Envoyer le signalement', 'Send the report')}</button><p class="syx-sig-m" role="status"></p></form>` : ''}</div>`;
    const sf = d.querySelector('.syx-sig');
    if (sf) sf.addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(sf), m = sf.querySelector('.syx-sig-m'), btn = sf.querySelector('button');
      btn.disabled = true;
      fetch('api/signaler', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({page, titre: name, lien: it.u || '', motif: f.get('motif'), detail: f.get('detail'), contact: f.get('contact'), site: f.get('site')})})
        .then(r => { m.classList.toggle('ok', r.ok); if (r.ok && window.SYXVert) SYXVert.bouton(btn); m.textContent = r.ok ? L('Signalement envoyé. Merci.', 'Report sent. Thank you.') : L('Envoi impossible pour le moment. Réessayez plus tard.', 'Could not send right now. Please try again later.'); if (!r.ok) btn.disabled = false; else sf.querySelectorAll('select,textarea,input,button').forEach(x => x.disabled = true); })
        .catch(() => { m.textContent = L('Pas de connexion. Réessayez plus tard.', 'No connection. Please try again later.'); btn.disabled = false; });
    });
    d.addEventListener('click', e => { const sb = e.target.closest('[data-sig]'); if (sb && sf) { sf.classList.toggle('hide'); return; } if (e.target === d || e.target.closest('.x,[data-close]')) { closePop(); if (/\//.test(location.hash)) history.replaceState(null, '', '#' + page); } });
    document.body.appendChild(d); document.addEventListener('keydown', escKey);
    const b = d.querySelector('.x'); if (b) b.focus();
  };
  const highlight = it => {
    const v = document.querySelector('.view.on'); if (!v) return;
    const names = it.n.map(slug);
    const h = [...v.querySelectorAll('li.row h3, .ocard h3')].find(x => names.includes(slug(x.textContent)));
    if (h) { const box = h.closest('li,.ocard'); box.classList.remove('pli'); box.classList.add('syx-hl'); box.scrollIntoView({block: 'center'}); setTimeout(() => box.classList.remove('syx-hl'), 6000); }
  };
  // Appelé au début de route() dans la page : rend true quand il a lui-même affiché un lien direct.
  let refreshT = 0;
  const deep = () => {
    clearTimeout(refreshT); refreshT = setTimeout(refresh, 60);
    const m = location.hash.match(/^#([a-z]+)\/([a-z0-9-]+)$/);
    if (!m || !PAGES_OK.includes(m[1])) { shown = ''; return false; }
    const [, page, g] = m;
    if (page === 'ecoles' && B.ecState === 2) {
      const i = B.ECOLES.findIndex(e => arr(e.n).some(n => slug(n) === g));
      if (i >= 0) { location.replace('#ecole-' + i); return true; }
    }
    history.replaceState(null, '', '#' + page); B.route(); history.replaceState(null, '', '#' + page + '/' + g);
    if (page === 'ecoles') { B.needEcoles(); return true; }
    const it = findItem(page, g);
    if (it && shown !== location.hash) { shown = location.hash; setTimeout(() => { highlight(it); pop(page, it); }, 120); }
    return true;
  };

  /* ---------- profil d'alertes gardé sur ce téléphone ---------- */
  const prof = () => store.get('syx-alerte-profil', null);
  const NIV = {'Lycée': ['Lycée'], Licence: ['Licence'], Master: ['Master', 'Leadership'], Doctorat: ['Doctorat']};
  const RUB = {bourses: 'bourses', emplois: 'emplois', formations: 'formations', concours: 'concours', agriculture: 'entreprendre'};
  const fits = (p, it) => {
    const ints = p.interets || [];
    if (ints.length && !ints.includes(RUB[it.page])) return false;
    if (p.pays && it.pays && it.pays.length && !it.pays.includes(p.pays)) return false;
    if (it.page === 'bourses') {
      if (NIV[p.niveau] && it.niv.length && !it.niv.some(n => NIV[p.niveau].includes(n))) return false;
      const doms = p.domaines || [];
      if (doms.length && !it.dom.includes('*') && !it.dom.some(d => doms.includes(d))) return false;
    }
    return true;
  };
  const all = () => ['bourses', 'emplois', 'agriculture', 'formations', 'concours'].flatMap(items).filter(open).filter(it => it.page !== 'emplois' || it.k[0] !== 'Site d’emplois');
  // « Nouveau » : ce qui n'était pas sur le site lors de la visite précédente. La liste vue est mise à jour quelques secondes après l'arrivée.
  const seenAtStart = new Set(store.get('syx-vus', []));
  const firstTime = !store.get('syx-vus', null);
  setTimeout(() => { try { const ids = all().map(it => it.id); store.set('syx-vus', [...new Set([...seenAtStart, ...ids])].slice(-3000)); } catch (e) {} }, 8000);

  const NIVL = {'Lycée': ['Lycée', 'Secondary school'], Licence: ['Licence', "Bachelor's"], Master: ['Master', "Master's"], Doctorat: ['Doctorat', 'PhD'], Professionnel: ['Professionnel', 'Professional'], 'Formation professionnelle': ['Formation professionnelle', 'Vocational']};
  const drawFor = () => {
    const home = document.getElementById('v-accueil'); if (!home) return;
    let box = home.querySelector('.syx-for');
    const p = prof();
    if (!p) { if (box) box.remove(); return; }
    const mine = all().filter(it => fits(p, it));
    const isNew = it => !firstTime && !seenAtStart.has(it.id);
    // Les nouveautés d'abord, puis une de chaque rubrique à tour de rôle, la plus proche de sa date limite en tête
    const byDl = (a, b) => (a.dl || '9999').localeCompare(b.dl || '9999');
    const groups = {}; mine.filter(it => !isNew(it)).sort(byDl).forEach(it => (groups[it.page] = groups[it.page] || []).push(it));
    const list = mine.filter(isNew).sort(byDl).slice(0, 6);
    for (let k = 0; list.length < 6 && Object.values(groups).some(g => g.length); k++) Object.values(groups).forEach(g => { if (g.length && list.length < 6) list.push(g.shift()); });
    const nNew = mine.filter(isNew).length;
    if (!box) { box = document.createElement('div'); box.className = 'syx-for'; const t = home.querySelector('.tools3'); (t ? t.parentNode : home).appendChild(box); }
    const pn = (B.PAYS.find(x => x[0] === p.pays)) || null;
    box.innerHTML = `<div class="hd"><h2 style="margin:0">${L('Pour vous', 'For you')}${nNew ? ` <span class="syx-new" style="font-size:13px;vertical-align:4px">${nNew} ${L(nNew > 1 ? 'nouvelles' : 'nouvelle', 'new')}</span>` : ''}</h2><a href="#alertes">${L('Modifier mes alertes', 'Edit my alerts')}</a></div>
      <p class="muted" style="margin:6px 0 0">${esc(L('Selon votre profil', 'Based on your profile'))}${pn ? L(' : ', ': ') + esc(T(pn[1])) : ''}${p.niveau ? ', ' + esc(NIVL[p.niveau] ? T(NIVL[p.niveau]) : p.niveau) : ''}. ${L('Les nouveautés sont signalées à chaque visite.', 'New items are flagged on each visit.')}</p>
      ${list.length ? `<ul>${list.map(it => `<li><a href="#${it.id}"><span>${isNew(it) ? `<span class="syx-new">${L('Nouveau', 'New')}</span>` : ''}${esc(T(it.n))}</span><small>${it.dl && true ? esc(fmtDate(it.dl)) : esc(T(it.k))}</small></a></li>`).join('')}</ul>` : `<p>${L('Aucune opportunité ouverte ne correspond pour le moment. Élargissez vos rubriques ou vos domaines.', 'No open opportunity matches right now. Widen your sections or fields.')}</p>`}`;
  };

  /* ---------- témoignages et réussites sur l'accueil ---------- */
  const drawTemHome = () => {
    const home = document.getElementById('v-accueil'); if (!home) return;
    let box = home.querySelector('.syx-tem');
    if (!box) { box = document.createElement('div'); box.className = 'syx-tem'; const t = home.querySelector('.tools3'); (t ? t.parentNode : home).appendChild(box); }
    const list = (typeof B.TEMOIGNAGES !== 'undefined' && Array.isArray(B.TEMOIGNAGES) ? B.TEMOIGNAGES : []).filter(t => t && (t.texte_fr || t.texte_en));
    const pick = [...list.filter(t => t.a_la_une), ...list.filter(t => !t.a_la_une)].slice(0, 3);
    const cut = s => { s = String(s || ''); return s.length > 240 ? s.slice(0, 239).replace(/\s+\S*$/, '') + '…' : s; };
    const pays = c => { const x = B.PAYS.find(p => p[0] === c); return x ? T(x[1]) : ''; };
    box.innerHTML = pick.length
      ? `<div class="hd" style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:10px"><h2 style="margin:0">${L('Ils parlent de SYX Africa', 'What people say about SYX Africa')}</h2><a href="#participer" data-syx-tem>${L('Lire tous les témoignages', 'Read all the stories')} →</a></div>
         <div class="g">${pick.map(t => `<figure><blockquote>« ${esc(cut(en() && t.texte_en ? t.texte_en : t.texte_fr || t.texte_en))} »</blockquote><figcaption>${t.photo ? `<img class="ph" src="${esc(t.photo)}" alt="" loading="lazy" width="44" height="44">` : (true ? flag(t.pays) : '')}<span><b>${esc(t.prenom || L('Anonyme', 'Anonymous'))}${t.pays ? ', ' + esc(pays(t.pays)) : ''}</b>${esc([t.programme, t.annee].filter(Boolean).join(' · '))}</span></figcaption></figure>`).join('')}</div>`
      : `<div class="cta"><p><b>${L('Vous avez obtenu une bourse, un stage ou un emploi grâce à SYX Africa ?', 'Did you win a scholarship, internship or job thanks to SYX Africa?')}</b><br>${L('Racontez-le : votre parcours donnera confiance à d’autres jeunes.', 'Tell us: your story will give other young people confidence.')}</p><a class="btn" href="#participer" data-syx-tem>${L('Partager ma réussite', 'Share my success')}</a></div>`;
  };
  document.addEventListener('click', e => { if (e.target.closest('[data-syx-tem]')) setTimeout(() => { const t = document.getElementById('tem-list'); if (t && B.TEMOIGNAGES.length) t.scrollIntoView({block: 'start'}); }, 80); });

  /* ---------- formulaire d'alertes : e-mail, et domaines ---------- */
  const DOMS_ = B.DOMS ? Object.keys(B.DOMS).filter(k => k !== 'Tous') : [];
  const enhanceForm = () => {
    const f = document.getElementById('alf'); if (!f || f.querySelector('.syx-hp')) return;
    const mail = document.getElementById('al-mail'), ml = mail && mail.closest('label'); if (!ml) return;
    const p = prof() || {};
    ml.insertAdjacentHTML('afterend', `<label class="syx-hp" aria-hidden="true">Site <input name="site" tabindex="-1" autocomplete="off"></label>`);
    const fs = document.getElementById('al-int'); const fsBox = fs && fs.closest('fieldset');
    if (fsBox && DOMS_.length) fsBox.insertAdjacentHTML('afterend', `<fieldset><legend>${both('Mes domaines (bourses)', 'My fields (scholarships)')}</legend><div id="al-dom">${DOMS_.map(k => `<label><input type="checkbox" name="domaines" value="${k}"${(p.domaines || []).includes(k) ? ' checked' : ''}> ${both(esc(B.DOMS[k][0]), esc(B.DOMS[k][1]))}</label>`).join('')}</div><p class="muted" style="margin:4px 0 0;font-size:13px">${both('Ne cochez rien pour tous les domaines.', 'Tick nothing for all fields.')}</p></fieldset>`);
    if (p.contact && p.canal !== 'whatsapp' && !mail.value) mail.value = p.contact;
  };
  // Chaîne WhatsApp de SYX Africa, quand elle existe : le lien arrive après le formulaire, d'où une fonction à part
  const drawChaine = () => {
    const f = document.getElementById('alf');
    if (f && SITE.chaine && !document.getElementById('syx-chaine')) {
      const pr = f.parentNode.querySelector('.prose'); if (pr) pr.insertAdjacentHTML('afterbegin', `<p id="syx-chaine"><a class="btn syx-wa-btn" href="${esc(SITE.chaine)}" target="_blank" rel="noopener">${B.WA_ICON}${both('Suivre la chaîne WhatsApp', 'Follow the WhatsApp channel')}</a></p>`);
    }
  };
  const alertes = f => {
    const out = document.getElementById('al-out'), v = n => (f.querySelector(`[name=${n}]`) || {}).value || '';
    const canal = 'email'; // alertes par e-mail seulement ; WhatsApp passe par la chaîne (SITE.chaine)
    const nom = v('nom').trim(), pays = v('pays'), niveau = v('niveau');
    const interets = [...f.querySelectorAll('#al-int input:checked')].map(x => x.value), domaines = [...f.querySelectorAll('#al-dom input:checked')].map(x => x.value);
    const contact = canal === 'email' ? v('email').trim() : v('tel').replace(/[^\d]/g, '').replace(/^00/, '');
    if (canal === 'email' && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(contact)) { out.textContent = L('Indiquez une adresse e-mail valable.', 'Please give a valid email address.'); return; }
    if (canal === 'whatsapp' && (contact.length < 8 || contact.length > 15)) { out.textContent = L('Indiquez votre numéro WhatsApp avec l’indicatif du pays, par exemple +237 6 90 00 00 00.', 'Give your WhatsApp number with the country code, for example +234 803 000 0000.'); return; }
    const profil = {canal, contact, pays, niveau, interets, domaines};
    store.set('syx-alerte-profil', profil); drawFor();
    const vert = (fr, en) => window.SYXVert && SYXVert.bouton(f.querySelector('button[type=submit]'), fr, en);
    const done = () => { vert('Inscription enregistrée', 'Signed up'); out.innerHTML = `<p class="syx-ok"><b>${L('C’est fait.', 'Done.')}</b> ${canal === 'email' ? L('Vous recevrez par e-mail les nouvelles opportunités qui vous correspondent.', 'You will get new opportunities that match you by email.') : L('Vous recevrez sur WhatsApp les nouvelles opportunités qui vous correspondent.', 'You will get new opportunities that match you on WhatsApp.')} ${L('Sur ce téléphone, l’accueil vous montre aussi « Pour vous », avec les nouveautés signalées.', 'On this phone, the home page also shows “For you”, with new items flagged.')}</p>`; };
    const ints = interets.map(k => { const x = B.INTS.find(i => i[0] === k); return x ? T(x[1]) : k; });
    const pn = (B.PAYS.find(p => p[0] === pays)) || [0, [pays, pays]];
    const msg = `${L('Inscription aux alertes ', 'Sign-up for alerts ')}${B.NOM}\n${nom}\n${canal === 'email' ? contact : 'WhatsApp +' + contact}\n${T(pn[1])}, ${niveau}\n${ints.join(', ')}${domaines.length ? '\n' + domaines.map(k => T(B.DOMS[k])).join(', ') : ''}`;
    const fallback = () => {
      if (canal === 'whatsapp' && SITE.wa) { out.innerHTML = `<p>${L('Dernière étape : envoyez ce message sur WhatsApp pour confirmer votre inscription.', 'Last step: send this message on WhatsApp to confirm your sign-up.')}</p><p><a class="btn syx-wa-btn" href="https://wa.me/${esc(SITE.wa)}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${B.WA_ICON}${L('Envoyer sur WhatsApp', 'Send on WhatsApp')}</a></p>`; return; }
      B.sendMail(L('Inscription aux alertes ', 'Alerts sign-up ') + B.NOM, msg, out);
    };
    if (v('site')) return done();
    if (!hosted) return fallback();
    out.textContent = L('Inscription en cours…', 'Signing you up…');
    fetch('api/alertes', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({canal, contact, nom, pays, niveau, interets, domaines, langue: B.lang, site: v('site')})})
      .then(async r => {
        // Adresse à confirmer : l'inscription ne compte qu'après un clic dans l'e-mail envoyé
        const j = r.ok ? await r.json().catch(() => ({})) : {};
        if (!j.confirmer) return r;
        vert('Demande envoyée', 'Request sent');
        out.innerHTML = `<p class="syx-ok"><b>${L('Dernière étape : confirmez votre adresse.', 'Last step: confirm your address.')}</b> ${j.retard ? L('Un e-mail de confirmation vous sera envoyé d’ici demain matin à', 'A confirmation email will be sent by tomorrow morning to') : L('Nous venons d’envoyer un e-mail à', 'We have just sent an email to')} <b>${esc(contact)}</b>. ${L('Ouvrez-le et touchez « Confirmer mes alertes ». Pensez à regarder dans les courriers indésirables. Le lien est valable 7 jours.', 'Open it and tap “Confirm my alerts”. Please check your spam folder too. The link is valid for 7 days.')}</p>`;
        return null;
      })
      .then(r => !r ? null : r.ok ? done() : r.status === 400 ? (out.textContent = L('Vérifiez votre adresse ou votre numéro.', 'Please check your address or number.')) : fallback())
      .catch(fallback);
  };
  window.SYXJ = {alertes, deep};

  /* ---------- installer l'application sur le téléphone ---------- */
  let bip = null;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent);
  const bbH = () => { const b = document.querySelector('.bbar'); return b && b.offsetHeight ? b.offsetHeight : 0; };
  const bar = (cls, html, ms) => {
    document.querySelectorAll('.syx-bar.' + cls.split(' ')[0]).forEach(x => x.remove());
    const d = document.createElement('div'); d.className = 'syx-bar ' + cls; d.setAttribute('role', 'status'); d.style.setProperty('--syx-bb', bbH() + 'px'); d.innerHTML = html;
    document.body.appendChild(d); if (ms) setTimeout(() => d.remove(), ms); return d;
  };
  const visits = (store.get('syx-visites', 0) || 0) + 1; store.set('syx-visites', visits);
  const askInstall = () => {
    if (standalone() || (store.get('syx-app-non', 0) > Date.now())) return;
    if (!bip && !ios) return;
    const d = bar('inst', `<img src="icons/icon-192.png" alt=""><p>${ios ? both('Installez SYX Africa : touchez <b>Partager</b> puis <b>Sur l’écran d’accueil</b>.', 'Install SYX Africa: tap <b>Share</b>, then <b>Add to Home Screen</b>.') : both('Installez SYX Africa sur votre téléphone : il s’ouvre d’un geste, même sans connexion.', 'Install SYX Africa on your phone: one tap to open, even offline.')}</p>${ios ? '' : `<button type="button" data-inst>${both('Installer', 'Install')}</button>`}<button type="button" class="no" aria-label="${L('Plus tard', 'Later')}">✕</button>`);
    d.addEventListener('click', e => { if (e.target.closest('.no')) { store.set('syx-app-non', Date.now() + 14 * 864e5); d.remove(); } if (e.target.closest('[data-inst]')) install(d); });
  };
  const install = d => { if (!bip) return; bip.prompt(); bip.userChoice.finally(() => { bip = null; if (d) d.remove(); drawFootApp(); }); };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); bip = e; drawFootApp(); if (visits >= 2) setTimeout(askInstall, 4000); else setTimeout(askInstall, 45000); });
  addEventListener('appinstalled', () => { bip = null; document.querySelectorAll('.syx-bar.inst').forEach(x => x.remove()); drawFootApp(); });
  if (ios && !standalone() && visits >= 2) setTimeout(askInstall, 6000);
  const drawFootApp = () => {
    const b = document.querySelector('footer .ft-brand'); if (!b) return;
    let p = b.querySelector('.ft-app');
    if (standalone() || (!bip && !ios)) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement('p'); p.className = 'ft-app'; b.appendChild(p); }
    p.innerHTML = `<button type="button" data-ft-inst>${both('Installer l’application', 'Install the app')}</button>`;
  };
  document.addEventListener('click', e => { if (!e.target.closest('[data-ft-inst]')) return; if (bip) install(); else askInstall(); });

  /* ---------- hors connexion ---------- */
  const offBar = () => bar('off', `<p>${both('Hors connexion : vous voyez la dernière version gardée sur ce téléphone. Les pages officielles s’ouvriront quand le réseau reviendra.', 'Offline: you are viewing the last version saved on this phone. Official pages will open when the network is back.')}</p><button type="button" class="no" aria-label="OK">✕</button>`);
  addEventListener('offline', offBar);
  addEventListener('online', () => { document.querySelectorAll('.syx-bar.off').forEach(x => x.remove()); bar('on', `<p>${both('Connexion revenue.', 'Back online.')}</p>`, 3000); });
  document.addEventListener('click', e => { const n = e.target.closest('.syx-bar.off .no, .syx-bar.on .no'); if (n) n.closest('.syx-bar').remove(); });
  if (navigator.onLine === false) setTimeout(offBar, 800);
  if ('serviceWorker' in navigator && hosted) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (had) { const d = bar('maj', `<p>${both('Une nouvelle version du site est prête.', 'A new version of the site is ready.')}</p><button type="button" data-reload>${both('Afficher', 'Show')}</button><button type="button" class="no" aria-label="${L('Plus tard', 'Later')}">✕</button>`); d.addEventListener('click', e => { if (e.target.closest('[data-reload]')) location.reload(); if (e.target.closest('.no')) d.remove(); }); }
    });
  }
  // Connexion très lente : proposer le mode léger une fois
  try {
    const c = navigator.connection;
    if (c && (/(^|-)2g$/.test(c.effectiveType || '') || c.saveData) && !document.body.classList.contains('lite') && !store.get('syx-lite-propose', false)) {
      store.set('syx-lite-propose', true);
      setTimeout(() => { const d = bar('lite', `<p>${both('Connexion lente : le mode léger retire les photos et les animations pour aller plus vite.', 'Slow connection: light mode removes photos and animations to go faster.')}</p><button type="button" data-lite>${both('Activer', 'Turn on')}</button><button type="button" class="no" aria-label="${L('Non merci', 'No thanks')}">✕</button>`); d.addEventListener('click', e => { if (e.target.closest('[data-lite]')) { const b = document.querySelector('.lite-btn'); if (b) b.click(); d.remove(); } if (e.target.closest('.no')) d.remove(); }); }, 3000);
    }
  } catch (e) {}

  /* ---------- réglages du site (numéro et chaîne WhatsApp) ---------- */
  if (hosted) fetch('data/site.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).then(j => {
    if (!j) return; SITE.wa = String(j.whatsapp_numero || '').replace(/[^\d]/g, ''); SITE.chaine = /^https:\/\//.test(j.whatsapp_chaine || '') ? j.whatsapp_chaine : '';
    enhanceForm(); drawChaine();
  }).catch(() => {});

  /* ---------- mise à jour des blocs ---------- */
  const refresh = () => { try { drawFor(); } catch (e) {} try { drawTemHome(); } catch (e) {} try { enhanceForm(); drawChaine(); } catch (e) {} try { drawFootApp(); } catch (e) {} };
  const lb = document.getElementById('lang'); if (lb) lb.addEventListener('click', () => setTimeout(() => { refresh(); const m = location.hash.match(/^#([a-z]+)\/([a-z0-9-]+)$/); if (m && document.querySelector('.syx-pop')) { const it = findItem(m[1], m[2]); if (it) pop(m[1], it); } }, 30));
  refresh();
  if (/^#[a-z]+\/[a-z0-9-]+$/.test(location.hash)) B.route();
})();
