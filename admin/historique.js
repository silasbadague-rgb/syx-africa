/* « Historique » : toutes les opportunités, sans rien effacer.
   Trois sources réunies par leur lien : les contenus du site (data/), les trouvailles du robot mois par mois (admin/historique/) et vos décisions (API nouveautes).
   Le contrôle du dimanche (historique-controle.json, écrit par outils/historique.py) ajoute « page introuvable », « page modifiée » ou « peut-être rouverte ». */
(() => {
  const box = $('#histo-l'), sec = $('#historique'); if (!box) return;
  const TYPES = {bourse: 'Bourse', concours: 'Concours ou prix', stage: 'Stage', jeunes: 'Programme pour jeunes', emploi: 'Emploi', formation: 'Formation', agriculture: 'Agriculture'};
  const ETATS = {ouverte: ['Ouverte sur le site', 'ok'], passee: ['Passée, sur le site', 'mute'], attente: ['À valider', 'warn'], ecartee: ['Écartée', 'mute'], publiee: ['Publiée, puis retirée', 'mute'], perdue: ['Passée sans décision', 'mute'], reserve: ['En réserve', 'warn']};
  const SIGNES = {rouverte: ['Peut-être rouverte', 'Peut-être rouvertes'], modifiee: ['Page modifiée', 'Pages modifiées'], mort: ['Page introuvable', 'Pages introuvables']};
  const cle = u => String(u || '').trim().replace(/[?#](utm_|at_|fbclid|xtor).*$/, '').replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '').toLowerCase();
  const plat = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const lit = u => fetch(u, {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).catch(() => null);
  const jourDe = v => { const d = new Date(v); return isNaN(d) ? '' : fmtD(d); };
  let L = null, H = null, mois = [], lus = 0, S = null, F = {q: '', etat: '', type: '', pays: '', an: '', signe: ''}, long = 30, site = [], robot = [], reserve = [];

  /* Les fiches du site : c'est leur date qui dit si elles sont passées */
  const duSite = (rub, x) => { const d = x.date_limite || '', fini = !!x.cloturee || (d && d < todayIso);
    return {titre: x.nom_fr || x.nom, org: x.organisme || '', lien: x.lien, type: rub === 'offres' ? x.type || 'emploi' : {bourses: 'bourse', formations: 'formation'}[rub] || rub, pays: [].concat(x.pays || x.pays_eligibles || []), date: d, quand: x.ajoute_le || x.verifie_le || '', source: 'Site', etat: fini ? 'passee' : 'ouverte', rub}; };
  const assembler = () => {
    const parLien = new Map(site.map(x => [cle(x.lien), x])), D = (S && S.decisions) || {}, Q = (S && S.dates) || {}; site.forEach(x => { x.trouve = ''; x.robot = ''; });
    const reste = [];
    robot.forEach(x => { const s = parLien.get(cle(x.lien)), d = D[x.id];
      if (s) { s.trouve = x.trouve_le; s.robot = x.source; return; }
      const passe = x.date && x.date < todayIso;
      reste.push({id: x.id, titre: x.titre, org: x.organisation || '', lien: x.lien, type: x.genre, pays: x.pays || [], date: x.date || '', quand: x.trouve_le, trouve: x.trouve_le, robot: x.source, decide: Q[x.id] || 0, etat: d === 'ecarte' ? 'ecartee' : d === 'publie' ? 'publiee' : d === 'revoir' ? 'attente' : passe || x.trouve_le < new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10) ? 'perdue' : 'attente'}); });
    /* La réserve (admin/reserve.json) : trouvées, pas assez sûres pour le site. Une fiche publiée depuis sort d'ici toute seule. */
    reserve.forEach(x => { if (x.lien && x.genre !== 'bourse' && parLien.has(cle(x.lien))) return; reste.push({id: x.id, titre: x.titre, org: x.organisation || '', lien: x.lien, type: x.genre, pays: x.pays || [], date: x.date || '', quand: x.trouve_le, trouve: '', robot: '', decide: 0, etat: 'reserve', raison: x.raison || ''}); });
    L = [...site, ...reste]; const C = (H && H.liens) || {};
    L.forEach(x => { const c = C[cle(x.lien)]; x.signe = c && c.signal && x.etat !== 'ouverte' ? c.signal : ''; x.ctl = c || null; x.an = (x.date || x.quand || '').slice(0, 4); x.cherche = plat([x.titre, x.org, x.robot, ...x.pays.map(p => country(p))].join(' ')); });
    L.sort((a, b) => (b.date || b.quand || '').localeCompare(a.date || a.quand || ''));
  };
  const garde = (x, sauf) => (sauf === 'signe' || !F.signe || x.signe === F.signe) && (!F.etat || x.etat === F.etat) && (!F.type || x.type === F.type) && (!F.pays || x.pays.includes(F.pays)) && (!F.an || x.an === F.an) && (!F.q || plat(F.q).split(/\s+/).every(m => x.cherche.includes(m)));
  const signe = x => { const c = x.ctl; return x.signe === 'rouverte' ? `<p class="warnb"><b>Peut-être rouverte.</b> La page affiche maintenant la date du ${esc(jourDe(c.date))}. Ouvrez-la pour vérifier.</p>` : x.signe === 'modifiee' ? `<p class="warnb"><b>Page modifiée.</b> Son titre ou ses dates ont changé le ${esc(jourDe(c.change_le))}. Ouvrez-la : un nouvel appel est peut-être en ligne.</p>` : x.signe === 'mort' ? `<p class="warnb"><b>Page introuvable.</b> ${esc(c.raison || '')}.</p>` : ''; };
  const carte = x => { const [l, k] = ETATS[x.etat], n = x.pays.length;
    return `<div class="card mc" ${x.id ? `data-h="${x.id}"` : ''}><h3>${esc(x.titre)}</h3><div class="meta"><span class="pill ${k}">${l}</span> ${esc(TYPES[x.type] || 'Autre')}${x.org ? ' · ' + esc(x.org) : ''}${n ? ' · ' + (n > 4 ? n + ' pays' : x.pays.map(p => esc(country(p))).join(', ')) : ''}</div>
      <p class="sm" style="margin:6px 0 0">${x.date ? `Date limite : <b>${esc(jourDe(x.date))}</b>. ` : 'Sans date limite connue. '}${x.robot ? `Trouvée par Jojo le ${esc(jourDe(x.trouve))} (${esc(x.robot)}).` : ''}${x.etat === 'ecartee' && x.decide ? ` Écartée le ${esc(jourDe(x.decide))}.` : ''}${x.ctl ? ` Page contrôlée le ${esc(jourDe(x.ctl.vu))}.` : ''}</p>
      ${x.raison ? `<p class="sm" style="margin:4px 0 0"><b>Pourquoi en réserve :</b> ${esc(x.raison)}</p>` : ''}${signe(x)}<div class="dec">${/^https?:/.test(x.lien || '') ? `<a class="btn line" href="${esc(x.lien)}" target="_blank" rel="noopener">Ouvrir la page</a>` : ''}${x.rub ? `<a class="btn line" href="contenus.html#/collections/${x.rub}/entries/${x.rub}">Mettre à jour la fiche</a>` : x.etat === 'attente' ? '<a class="btn line" href="#contenus/avalider">Voir dans « À valider »</a>' : x.etat === 'reserve' ? '' : '<button class="btn line" type="button" data-revoir>Remettre à valider</button>'}</div><p class="nb-m err" role="status" hidden></p></div>`; };
  const choix = (k, titre, O) => `<select data-hf="${k}" aria-label="${titre}"><option value="">${titre}</option>${O.map(([v, l]) => `<option value="${esc(v)}" ${v === F[k] ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  function montrer() {
    const P = [...new Set(L.flatMap(x => x.pays))].filter(p => country(p) !== p).map(p => [p, country(p)]).sort((a, b) => a[1].localeCompare(b[1], 'fr')), A = [...new Set(L.map(x => x.an).filter(Boolean))].sort().reverse().map(a => [a, a]);
    box.innerHTML = `${S ? '' : '<div class="warnb">Entrez votre clé dans la rubrique « Audience » pour voir aussi ce que vous avez écarté, et pour remettre une fiche à valider.</div>'}
      <div class="hf"><input type="search" data-hf="q" value="${esc(F.q)}" placeholder="Chercher un titre, un pays, un organisme" aria-label="Chercher dans l'historique">${choix('etat', 'Tous les états', Object.entries(ETATS).map(([k, v]) => [k, v[0]]))}${choix('type', 'Tous les types', Object.entries(TYPES))}${choix('pays', 'Tous les pays', P)}${choix('an', 'Toutes les années', A)}</div><div data-hz></div>`;
    lister();
  }
  function lister() {
    const V = L.filter(x => garde(x)), z = box.querySelector('[data-hz]'), base = L.filter(x => garde(x, 'signe'));
    z.innerHTML = `<div class="seg" style="flex-wrap:wrap;margin-bottom:10px"><button type="button" data-hs="" class="${F.signe ? '' : 'on'}" aria-pressed="${!F.signe}">Tout (${base.length})</button>${Object.entries(SIGNES).map(([k, l]) => { const n = base.filter(x => x.signe === k).length; return `<button type="button" data-hs="${k}" class="${F.signe === k ? 'on' : ''}" aria-pressed="${F.signe === k}">${l[1]} (${n})</button>`; }).join('')}</div>
      <p class="muted sm" style="margin:0 0 12px">${H ? `Dernier contrôle : ${esc(jourDe(H.controle_le))}, ${plural(H.controles, 'page rouverte', 'pages rouvertes')}. ` : 'Le premier contrôle des anciennes pages passera dimanche. '}Un robot voit qu'une page a changé, mais c'est vous qui confirmez que l'appel est rouvert.</p>
      ${V.slice(0, long).map(carte).join('') || '<div class="card empty" style="padding:22px">Aucune opportunité ne correspond à cette recherche.</div>'}
      ${V.length > long ? `<button class="more" type="button" data-hplus>Afficher la suite (${V.length - long})</button>` : ''}${lus < mois.length ? `<button class="more" type="button" data-hmois>Charger les mois plus anciens (${mois.length - lus})</button>` : ''}`;
  }
  const lireMois = async n => { const M = mois.slice(lus, lus + n); lus += M.length; (await Promise.all(M.map(m => lit(`historique/${m}.json`)))).forEach(l => { if (Array.isArray(l)) robot.push(...l); }); };
  let ouvert = false;
  const api = body => fetch('../api/admin/nouveautes', {method: body ? 'POST' : 'GET', cache: 'no-store', headers: {'content-type': 'application/json', 'x-cle-admin': getKey()}, ...(body ? {body: JSON.stringify(body)} : {})}).then(async r => [r.status, await r.json().catch(() => ({}))]).catch(() => [0, {}]);
  async function charger() {
    const R = ['bourses', 'concours', 'offres', 'agriculture', 'formations'], [D, h, m, v, s] = await Promise.all([Promise.all(R.map(r => lit(`../data/${r}.json`))), lit('historique-controle.json'), lit('historique/index.json'), lit('reserve.json'), getKey() ? api() : [0, {}]]);
    site = R.flatMap((r, i) => ((D[i] && D[i].liste) || []).filter(x => !x.doublon_de).map(x => duSite(r, x))); H = h && h.liens ? h : null; mois = Array.isArray(m) ? m : []; lus = 0; robot = []; reserve = Array.isArray(v) ? v : []; S = s[0] === 200 ? s[1] : null;
    if (!site.length) { ouvert = false; box.innerHTML = '<div class="card empty" style="padding:22px">L\'historique ne s\'est pas chargé. Vérifiez votre connexion, puis rechargez la page.</div>'; return; }
    await lireMois(3); assembler(); montrer();
  }
  box.addEventListener('input', e => { if (e.target.dataset.hf === 'q') { F.q = e.target.value.trim(); long = 30; lister(); } });
  box.addEventListener('change', e => { const k = e.target.dataset.hf; if (k && k !== 'q') { F[k] = e.target.value; long = 30; lister(); } });
  box.addEventListener('click', async e => {
    const s = e.target.closest('[data-hs]'); if (s) { F.signe = s.dataset.hs; long = 30; return lister(); }
    if (e.target.closest('[data-hplus]')) { long += 30; return lister(); }
    const m = e.target.closest('[data-hmois]'); if (m) { m.disabled = true; await lireMois(12); assembler(); return montrer(); }
    const b = e.target.closest('[data-revoir]'); if (!b) return;
    const c = b.closest('[data-h]'), x = L.find(y => y.id === c.dataset.h), p = c.querySelector('.nb-m'); b.disabled = true;
    const [st, j] = await api({quoi: 'revoir', id: x.id, titre: x.titre});
    if (st !== 200) { b.disabled = false; p.hidden = false; p.textContent = st === 401 ? 'Entrez d\'abord votre clé dans la rubrique « Audience ».' : st === 0 ? 'Pas de connexion. Réessayez dans un instant.' : 'Impossible : ' + (j.detail || j.erreur || st) + '.'; return; }
    if (!S) S = {decisions: {}, dates: {}}; S.decisions[x.id] = 'revoir'; assembler(); lister(); if (window.NOUVEAUTES) NOUVEAUTES();
    if (window.SYXVert) SYXVert.info('La fiche est revenue dans « À valider ».');
  });
  /* La liste affichée, pour Excel. Une case qui commence par = + - @ est neutralisée. */
  $('#histo-csv').onclick = () => { if (!L) return; const q = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = '\'' + v; return '"' + v.replace(/"/g, '""') + '"'; };
    const T = [['Titre', 'Type', 'Organisme', 'Pays', 'Date limite', 'État', 'Trouvée par Jojo le', 'Source', 'Signalement', 'Lien'], ...L.filter(x => garde(x)).map(x => [x.titre, TYPES[x.type] || '', x.org, x.pays.map(p => country(p)).join(', '), x.date, ETATS[x.etat][0], x.trouve, x.robot || x.source || '', x.signe ? SIGNES[x.signe][0] : '', x.lien])];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + T.map(l => l.map(q).join(';')).join('\r\n')], {type: 'text/csv;charset=utf-8'})); a.download = `historique-syx-africa-${todayIso}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  /* Chargé seulement quand la page est ouverte, et relu à chaque retour après une décision */
  new IntersectionObserver(E => { const v = E.some(e => e.isIntersecting); if (v && !ouvert) { ouvert = true; charger(); } else if (!v && !sec.offsetParent) ouvert = false; }).observe(sec);
})();
