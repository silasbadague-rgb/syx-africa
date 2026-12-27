/* SYX Africa : ce que le site public montre de l'espace des organisations (/entreprises/).
   - la page « Organisations » : formules (data/entreprises.json) et organisations validées qui publient sur le site
   - les encarts « À la une », marqués « Sponsorisé », en tête de leur rubrique et sur l'accueil, avec le compte des vues et des clics
   - la demande « Devenir sponsor » enregistrée dans le suivi des partenaires du fondateur (e-mail en secours)
   Ce fichier se charge après la page (defer) et s'appuie sur ses outils, exposés par window.SYXB. */
(() => {
  'use strict';
/* Dernière barrière : un contenu lu dans data/ ne peut jamais contenir de lien piégé (« javascript: », « data: »), même publié par erreur. */
const sansPiege = x => typeof x === 'string' ? (/^[\s\u0000-\u001f]*(javascript|data|vbscript)[\s\u0000-\u001f]*:/i.test(x) ? '' : x) : Array.isArray(x) ? x.map(sansPiege) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, sansPiege(v)])) : x;
  const B = window.SYXB; if (!B) return;
  const esc = v => B.esc(v);
  const both = (fr, en) => `<span class="fr">${esc(fr)}</span><span class="en">${esc(en)}</span>`;
  const fmtDate = v => { try { return B.fmtDate(v); } catch (e) { return v; } };

  const css = `
.org-cta{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
.org-steps{list-style:none;counter-reset:s;padding:0;margin:14px 0 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}
.org-steps li{counter-increment:s;background:#fff;border:1px solid var(--rule,#e3e7ef);border-radius:14px;padding:16px 16px 16px 56px;position:relative;line-height:1.5}
.org-steps li::before{content:counter(s);position:absolute;left:16px;top:16px;width:28px;height:28px;border-radius:50%;background:var(--sec,#108079);color:#fff;display:grid;place-items:center;font-weight:800}
.org-steps li b{display:block;margin-bottom:4px}
.org-plans .pm-plan.free{background:linear-gradient(180deg,#e7f4ec,#fff)}
.org-plans .pm-plan p.sm{margin:0 0 10px}
.org-wall{margin-top:36px}
.org-wall .og{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;margin-top:12px}
.org-wall .oc{display:flex;gap:12px;align-items:center;background:#fff;border:1px solid var(--rule,#e3e7ef);border-radius:14px;padding:12px;color:inherit;text-decoration:none}
.org-wall .oc:hover{border-color:var(--sec,#108079)}
.org-lg{width:44px;height:44px;flex:none;border-radius:10px;border:1px solid var(--rule,#e3e7ef);background:#fff center/contain no-repeat;display:grid;place-items:center;font-weight:800;color:#102653}
.org-wall .oc small{display:block;color:var(--soft,#5b6477);font-size:13px}
details.org-mail{background:#fff;border:1px solid var(--rule,#e3e7ef);border-radius:14px;padding:14px 16px}
details.org-mail summary{cursor:pointer;font-weight:700}
details.org-mail form{margin-top:12px}
.une-box{margin:18px auto 0}
.une-box .uh{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#5e564c;margin:0 0 8px}
.une-box .uh i{font-style:normal;background:#fdf2dc;color:#9a5b00;border-radius:999px;padding:2px 9px;text-transform:none;letter-spacing:0}
.une-row{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}
.une-c{display:flex;gap:12px;align-items:flex-start;background:#fff;border:1px solid #f0d9a6;border-radius:14px;padding:12px 14px;color:inherit;text-decoration:none;box-shadow:0 1px 2px rgba(16,38,83,.05)}
.une-c:hover{border-color:#dda52b}
.une-c b{display:block;line-height:1.3}
.une-c small{display:block;color:var(--soft,#5b6477);font-size:13px;margin-top:2px}
.une-c .dl{display:inline-block;margin-top:6px;font-size:12px;font-weight:700;background:#102653;color:#fff;border-radius:6px;padding:2px 8px}
.sp-ok{background:#e7f4ec;color:#1e7a46;border-radius:10px;padding:10px 12px;margin-top:10px}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const ini = s => esc(String(s || '?').trim().charAt(0).toUpperCase());
  const logo = (url, name) => url ? `<span class="org-lg" style="background-image:url('${esc(url)}')" role="img" aria-label="${esc(name)}"></span>` : `<span class="org-lg" aria-hidden="true">${ini(name)}</span>`;
  const httpsOnly = u => /^https?:\/\//.test(u || '') ? u : '';

  /* ---------- formules de la page Organisations ---------- */
  let OFF = null;
  const drawPlans = () => {
    const z = document.getElementById('org-plans'); if (!z) return;
    const une = (OFF && OFF.une) || [];
    z.innerHTML = `<article class="pm-plan free"><h3>${both('Publication', 'Posting')}</h3><p class="pm-price"><b>${both('Ouvert à toutes les organisations', 'Open to every organisation')}</b></p><ul><li>${both('Offres d\'emploi et de stage, bourses, formations, concours, rentrées', 'Jobs, internships, scholarships, courses, competitions, admissions')}</li><li>${both('Fiche de votre école ou de votre entreprise', 'Your school or company profile')}</li><li>${both('Partage dans les alertes des jeunes', 'Shared in young people\'s alerts')}</li></ul><a class="btn" href="entreprises/">${both('Commencer', 'Get started')}</a></article>`
      + une.map(f => `<article class="pm-plan"><h3>${both(f.nom_fr, f.nom_en)}</h3><p class="pm-price"><b>${both(f.prix_fr, f.prix_en)}</b></p><p class="sm muted">${both(f.texte_fr, f.texte_en)}</p><a class="btn ghost" href="entreprises/#une">${both('Demander', 'Request')}</a></article>`).join('')
      + `<article class="pm-plan best"><h3>${both('Partenaire ou sponsor', 'Partner or sponsor')}</h3><p class="pm-price"><b>${both('dès 25 000 FCFA par mois', 'from 25,000 FCFA per month')}</b></p><p class="sm muted">${both('Votre logo sur le site, des messages dans nos alertes, une rubrique « soutenue par » votre organisation.', 'Your logo on the site, messages in our alerts, a section “supported by” your organisation.')}</p><a class="btn ghost" href="#devenir-sponsor">${both('Voir les offres', 'See the packages')}</a></article>`;
  };
  drawPlans();
  if (B.hosted) fetch('data/entreprises.json', {cache: 'no-cache'}).then(r => r.ok ? r.json().then(sansPiege) : null).then(j => { if (j) { OFF = j; drawPlans(); } }).catch(() => {});

  /* ---------- organisations validées et encarts « À la une » ---------- */
  const VIEW = {offres: 'emplois', bourses: 'bourses', formations: 'formations', concours: 'concours', ecoles: 'ecoles', employeurs: 'emplois'};
  let PUB = {organisations: [], une: []};
  const drawWall = () => {
    const z = document.getElementById('org-wall'); if (!z) return;
    const L = PUB.organisations || [];
    z.className = 'org-wall'; z.hidden = !L.length;
    z.innerHTML = L.length ? `<h2>${both('Elles publient sur SYX Africa', 'They publish on SYX Africa')}</h2><div class="og">${L.map(o => `<a class="oc" href="${esc(httpsOnly(o.site) || '#organisations')}" target="_blank" rel="noopener">${logo(o.logo, o.nom)}<span><b>${esc(o.nom)}</b><small>${both(o.type_fr, o.type_en)}${o.pays && o.pays !== 'XX' ? ' · ' + esc(o.pays) : ''}</small></span></a>`).join('')}</div>` : '';
  };
  const card = u => `<a class="une-c" href="${esc(u.lien)}" target="_blank" rel="sponsored noopener" data-une="${u.id}">${logo(u.logo, u.organisation)}<span><b>${esc(u.titre)}</b><small>${esc(u.organisation)}${u.texte ? ' · ' + esc(u.texte.length > 110 ? u.texte.slice(0, 107) + '…' : u.texte) : ''}</small>${u.date_limite ? `<span class="dl">${both('Date limite', 'Deadline')} ${esc(fmtDate(u.date_limite))}</span>` : ''}</span></a>`;
  const box = (items, partner) => `<div class="w une-box"><p class="uh">${both('À la une', 'Featured')} <i>${partner ? both('Partenaire', 'Partner') : both('Sponsorisé', 'Sponsored')}</i></p><div class="une-row">${items.map(card).join('')}</div></div>`;
  const drawUne = () => {
    document.querySelectorAll('.une-box').forEach(x => x.remove());
    const U = (PUB.une || []).filter(u => u.lien && u.fin > Date.now());
    if (!U.length) return;
    const by = {};
    U.forEach(u => { const v = VIEW[u.rubrique]; if (v) (by[v] = by[v] || []).push(u); });
    Object.entries(by).forEach(([v, items]) => {
      const ph = document.querySelector(`#v-${v} .pagehead`);
      if (ph) ph.insertAdjacentHTML('afterend', box(items, items.every(u => u.rubrique === 'ecoles' || u.rubrique === 'employeurs')));
    });
    const home = document.getElementById('v-accueil');
    if (home && home.firstElementChild) home.firstElementChild.insertAdjacentHTML('afterend', box(U.slice(0, 6)));
    watch();
  };
  /* vues (une fois par visite et par encart, quand il est vraiment à l'écran) et clics */
  const seen = new Set();
  const ping = (id, t) => { try { const body = JSON.stringify({id: +id, t}); if (navigator.sendBeacon) navigator.sendBeacon('api/organisation/public', new Blob([body], {type: 'application/json'})); else fetch('api/organisation/public', {method: 'POST', headers: {'content-type': 'application/json'}, body, keepalive: true}); } catch (e) {} };
  let io = null;
  const watch = () => {
    if (!('IntersectionObserver' in window)) return;
    if (!io) io = new IntersectionObserver(es => es.forEach(e => { const id = e.target.dataset.une; if (e.isIntersecting && !seen.has(id)) { seen.add(id); ping(id, 'vue'); io.unobserve(e.target); } }), {threshold: .6});
    document.querySelectorAll('.une-c[data-une]').forEach(c => { if (!seen.has(c.dataset.une)) io.observe(c); });
  };
  document.addEventListener('click', e => { const c = e.target.closest('.une-c[data-une]'); if (c) ping(c.dataset.une, 'clic'); });
  if (B.hosted) fetch('api/organisation/public').then(r => r.ok ? r.json().then(sansPiege) : null).then(j => { if (j) { PUB = j; drawWall(); drawUne(); } }).catch(() => {});

  /* ---------- « Devenir sponsor » : la demande entre dans le suivi des partenaires ---------- */
  document.addEventListener('submit', e => {
    const f = e.target; if (!f.matches || !f.matches('form[data-k="spo"]') || f.dataset.viaMail) return;
    if (!B.hosted) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const out = f.querySelector('.pf-out'), btn = f.querySelector('button[type=submit]'), fd = Object.fromEntries(new FormData(f).entries());
    const fallback = () => { f.dataset.viaMail = '1'; btn.disabled = false; f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event('submit', {cancelable: true, bubbles: true})); setTimeout(() => { delete f.dataset.viaMail; }, 0); };
    btn.disabled = true;
    fetch('api/organisation/contact', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({...fd, type: 'sponsor'})})
      .then(r => {
        if (r.ok) { btn.disabled = false; f.reset(); out.innerHTML = `<p class="sp-ok">${both('Merci ! Votre demande est bien arrivée. Nous vous répondons sous 3 jours ouvrés.', 'Thank you! Your request has arrived. We will reply within 3 working days.')}</p>`; return; }
        if (r.status === 400) { btn.disabled = false; out.innerHTML = `<p>${both('Vérifiez le nom de l\'organisation, votre nom et votre e-mail.', 'Please check the organisation name, your name and your e-mail.')}</p>`; return; }
        fallback();
      }).catch(fallback);
  }, true);
})();
