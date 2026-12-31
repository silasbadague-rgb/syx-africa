/* « À valider » : ce que le robot du matin a trouvé (admin/nouveautes.json). Rien n'est sur le site avant le bouton « Publier ».
   Certaines fiches sont déjà traduites et complétées (admin/nouveautes-preparees.json) : elles passent en premier, et ce fichier donne aussi celles qu'on conseille d'écarter.
   Les fiches utilisent les mêmes formulaires que « Opportunités proposées » (champOpp, ficheOpp dans index.html). */
(() => {
  const GN = {actualite: 'Actualité', emploi: 'Emploi', stage: 'Stage', jeunes: 'Programme pour jeunes', bourse: 'Bourse', concours: 'Concours ou prix', formation: 'Formation'};
  const RN = ['actualites', 'offres', 'bourses', 'concours', 'formations', 'evenements', 'agriculture'];
  const FILTRES = [['', 'Tout'], ['actualites', 'Actualités'], ['offres', 'Stages et emplois'], ['bourses', 'Bourses'], ['autres', 'Autres']];
  const LG = {fr: 'Travail en français', en: 'Travail en anglais', deux: 'Français et anglais', choix: 'Français ou anglais'};
  let J = null, S = null, G = {pretes: {}, ecarter: {}}, R0 = [], groupe = null, filtre = '', long = 15, attente = 0, occupe = false;
  const box = $('#avalider-l'), dit = $('#avalider-dit');
  const api = body => fetch('../api/admin/nouveautes', {method: body ? 'POST' : 'GET', cache: 'no-store', headers: {'content-type': 'application/json', 'x-cle-admin': getKey()}, ...(body ? {body: JSON.stringify(body)} : {})})
    .then(async r => [r.status, await r.json().catch(() => ({}))]).catch(() => [0, {detail: 'pas de connexion'}]);
  const revu = x => S && S.decisions && S.decisions[x.id] === 'revoir'; // remise ici depuis l'historique
  const dateDe = x => { const p = G.pretes[x.id]; return (p ? p.fiche.date_limite : x.date) || ''; };
  const reste = x => { const d = dateDe(x); return d >= todayIso ? Math.round((parse(d) - parse(todayIso)) / 864e5) : null; };
  const bientot = x => { const n = reste(x); return n !== null && n <= 5; };
  // Ce qui ferme dans cinq jours ou moins passe en premier
  const encore = () => J ? [...J.liste, ...R0].filter(x => revu(x) || (!(S && S.decisions && S.decisions[x.id]) && (!x.date || x.date >= todayIso))).map(x => revu(x) && x.date && x.date < todayIso ? {...x, date: ''} : x).map((x, i) => [bientot(x) ? reste(x) : 99, i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]) : [];
  const dans = l => l.filter(x => !filtre || (filtre === 'autres' ? !['actualites', 'offres', 'bourses'].includes(x.rubrique) : x.rubrique === filtre));
  /* « À faire en premier » : dix fiches au plus, choisies parmi celles qui valent le coup. Une fiche y est en plus de son groupe habituel */
  const conseil = x => revu(x) || G.pretes[x.id] ? '' : G.ecarter[x.id] || (x.genre === 'actualite' && x.date_iso && (parse(todayIso) - parse(x.date_iso)) / 864e5 > 7 ? 'Cette actualité a plus de sept jours' : '');
  /* Moins de deux jours : trop court pour un lecteur, la fiche ne passe pas devant */
  const pourquoi = x => { const n = reste(x), P = [], f = (p, t) => P.push([p, t]);
    if (G.pretes[x.id]) f(70, 'déjà traduite et complétée'); if (n !== null) n < 2 ? f(5, n ? 'ferme demain' : 'ferme aujourd\'hui') : n <= 6 ? f(40, `ferme dans ${n} jours`) : n <= 14 ? f(25, `ferme dans ${n} jours`) : n <= 31 && f(12, `ferme dans ${n} jours`);
    if (['bourse', 'concours', 'formation', 'jeunes', 'stage'].includes(x.genre)) f(30, 'utile aux étudiants'); if (x.langue === 'fr' && !G.pretes[x.id]) f(10, 'texte déjà en français'); if (!x.relais && x.genre !== 'actualite') f(5, 'lien officiel');
    if (x.genre === 'actualite') P.push([-15, '']); return {total: P.reduce((s, p) => s + p[0], 0), mots: P.filter(p => p[1]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(p => p[1])}; };
  let PR = new Set();
  // Pas plus de trois emplois ni de trois actualités, pour que bourses, concours et programmes aient leur place
  const choisir = L => { const nb = {}; PR = new Set(L.filter(x => !conseil(x)).map(x => [pourquoi(x).total, x]).filter(x => x[0] >= 25).sort((a, b) => b[0] - a[0])
    .filter(([, x]) => { nb[x.genre] = (nb[x.genre] || 0) + 1; return !['emploi', 'actualite'].includes(x.genre) || nb[x.genre] <= 3; }).slice(0, 10).map(x => x[1].id)); };
  const dansGr = (x, g) => g === 'urgent' ? PR.has(x.id) : groupeDe(x) === g;
  // Quatre groupes : à faire en premier, prêtes à publier, à compléter, à écarter (conseil)
  const GROUPES = [['urgent', 'À faire en premier'], ['prete', 'Prêtes à publier'], ['suite', 'À compléter'], ['non', 'À écarter']];
  const groupeDe = x => G.pretes[x.id] ? 'prete' : conseil(x) ? 'non' : 'suite';
  const quand = iso => { const d = new Date(iso); return d.toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'}) + ' à ' + d.toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'}); };

  /* Fiche préremplie. Les textes anglais vont dans les champs anglais : le français reste à écrire. */
  const fiche = (rub, x) => {
    const prete = G.pretes[x.id]; if (prete && prete.rubrique === rub) return {...prete.fiche, ...('verifie_le' in prete.fiche ? {verifie_le: todayIso, ajoute_le: todayIso} : {})};
    const en = x.langue === 'en', deux = (k, v) => en ? {[k + '_en']: v, [k + '_fr']: ''} : {[k + '_fr']: v};
    if (rub === 'actualites') { const d = parse(x.date_iso) || TODAY, dt = l => d.toLocaleDateString(l, {day: 'numeric', month: 'long', year: 'numeric'});
      return {date_fr: dt('fr-FR'), date_en: dt('en-GB'), secteur_fr: SECT[x.sujet] || '', ...deux('titre', x.titre), ...deux('texte', x.resume || ''), source: x.source, lien: x.lien, rubrique: x.sujet || 'eco', pays: (x.pays || []).join(', '), date_iso: x.date_iso}; }
    const lien = x.relais ? '' : x.lien, d = {titre: x.titre, organisation: x.organisation || (String(x.resume || '').match(/Entreprise\s*:\s*(.+?)\s+Lieu\s*:/i) || [])[1] || '', description: x.resume || '', conditions: '', public: '', date: x.date || '', lien, genre: x.genre};
    const v = rub === 'agriculture' ? {nom_fr: x.titre, organisme: d.organisation, conditions_fr: d.description, date_limite: d.date, lien, verifie_le: todayIso, ajoute_le: todayIso} : ficheOpp(rub, d, en);
    if (en) Object.keys(v).forEach(k => { if (k.endsWith('_en') && k.slice(0, -3) + '_fr' in v) v[k.slice(0, -3) + '_fr'] = ''; });
    return {...v, [rub === 'bourses' ? 'pays_eligibles' : 'pays']: (x.pays || []).join(', ')};
  };
  const SECT = {eco: 'Économie africaine', finance: 'Finance', sante: 'Santé', tech: 'Technologie', sciences: 'Sciences', educ: 'Éducation', entrep: 'Entrepreneuriat', env: 'Environnement et énergie', agri: 'Agriculture', culture: 'Culture et sport', bourses: 'Bourses', concours: 'Concours', emplois: 'Emploi', resultats: 'Résultats'};
  const dessine = (c, x) => {
    const rub = c.querySelector('[data-rub]').value, R = (RUBS || {})[rub], z = c.querySelector('[data-fiche]');
    if (!R) { z.innerHTML = '<p class="muted sm">Choisissez une rubrique.</p>'; return; }
    const v = fiche(rub, x), utile = f => (!f.opt && f.w !== 'boolean') || v[f.n], F = R.fields.filter(f => !(f.w === 'list' && f.f));
    z.innerHTML = `<div class="opg">${F.filter(utile).map(f => champOpp(f, v[f.n])).join('')}</div><details class="sm" style="margin-top:12px"><summary>Autres champs (facultatifs)</summary><div class="opg">${F.filter(f => !utile(f)).map(f => champOpp(f, v[f.n])).join('')}</div></details>`;
    if (z.querySelector('[data-f]')) marquer(c);
  };
  /* Cases obligatoires encore vides : en rouge, avec leur nom au-dessus du bouton */
  const vides = c => { const R = (RUBS || {})[c.querySelector('[data-rub]').value], v = litOpp(c); if (!R) return [];
    return R.fields.filter(f => !f.opt && f.w !== 'boolean' && c.querySelector(`[data-f="${f.n}"]`) && !(Array.isArray(v[f.n]) ? v[f.n].length : v[f.n])); };
  const marquer = c => { const V = vides(c), noms = new Set(V.map(f => f.n));
    c.querySelectorAll('[data-f]').forEach(e => { const vide = noms.has(e.dataset.f); e.closest('.opl').classList.toggle('manque', vide); if (e.matches('input,select,textarea')) vide ? e.setAttribute('aria-invalid', 'true') : e.removeAttribute('aria-invalid'); });
    const m = c.querySelector('[data-manque]'); m.hidden = !V.length; m.textContent = V.length ? `Il reste ${V.length} case${V.length > 1 ? 's' : ''} à remplir : ${V.map(f => f.l).join(', ')}.` : ''; return V; };
  const message = (c, t, ok) => { const m = c.querySelector('[data-dit]'); if (!m) return alert(t); m.textContent = t; m.className = 'nb-m ' + (ok ? 'ok' : 'err'); m.hidden = !t; };
  /* Réponse du serveur en mots simples */
  const raison = (st, j) => { const d = String(j.detail || j.erreur || ''); return st === 401 ? 'Entrez d\'abord votre clé dans la rubrique « Audience ».' : st === 0 ? 'Pas de connexion. Vérifiez Internet, puis réessayez : votre texte est toujours là.'
    : /GitHub 40[134]/.test(d) ? `GitHub refuse la publication (${d}). L'autorisation GITHUB_TOKEN réglée dans Cloudflare a expiré ou n'a pas le droit d'écrire.` : /GitHub 409/.test(d) ? 'Une autre publication était en cours. Attendez quelques secondes, puis réessayez.' : 'Publication impossible : ' + (d || 'réponse ' + st) + '.'; };
  const carte = x => { const pr = G.pretes[x.id], non = conseil(x), n = reste(x), f = pr && pr.fiche, titre = f ? f.titre_fr || f.nom_fr || f.nom : x.titre, date = f ? f.date_limite || '' : x.date, rub = pr ? pr.rubrique : x.rubrique, lien = f ? f.lien : x.lien, texte = f ? f.texte_fr || f.conditions_fr : '';
    return `<div class="card mc" data-nv="${x.id}"><h3>${esc(titre)}</h3><div class="meta">${bientot(x) ? `<span class="pill bad">Dernière chance : ${n === 0 ? 'ferme aujourd\'hui' : n === 1 ? 'ferme demain' : 'plus que ' + n + ' jours'}</span> ` : ''}${pr ? '<span class="pill ok">Prête</span> ' : ''}${revu(x) ? '<span class="pill mute">Remise depuis l\'historique</span> ' : ''}${f && LG[f.langue_travail] ? `<span class="pill mute">${LG[f.langue_travail]}</span> ` : ''}${esc(GN[x.genre] || 'Autre')} · ${esc(x.source)}${(x.pays || []).length ? ' · ' + x.pays.map(p => esc(country(p))).join(', ') : ''}${date ? ' · <b>date limite : ' + esc(fmtD(parse(date))) + '</b>' : x.genre === 'actualite' ? '' : f && f.en_continu ? ' · toute l\'année' : ' · date limite non trouvée'}</div>
    ${groupe === 'urgent' ? `<p class="sm" style="margin:6px 0 0"><b>Pourquoi d'abord :</b> ${pourquoi(x).mots.join(', ')}.</p>` : ''}${non ? `<p class="warnb"><b>Je conseille d'écarter.</b> ${esc(non)}.</p>` : ''}${x.organisation && !f ? `<p class="sm" style="margin:6px 0 0"><b>${esc(x.organisation)}</b></p>` : ''}${texte ? `<p class="sm" style="margin:6px 0 0">${esc(texte)}</p>` : x.resume ? `<p class="sm" style="margin:6px 0 0">« ${esc(x.resume)} »</p>` : ''}<p class="sm" style="margin:6px 0 0;overflow-wrap:anywhere">${lienExt(lien)}</p>
    ${pr && pr.note ? `<p class="warnb"><b>À vérifier.</b> ${esc(pr.note)}</p>` : ''}
    ${x.relais && !pr && !non ? '<p class="warnb">Ce lien est un site d\'annonces, pas la source officielle. Ouvrez-le, cherchez la page de l\'organisme et mettez son lien dans la fiche.</p>' : ''}
    <details class="opd"><summary>Relire la fiche et publier</summary>${x.langue === 'en' && !pr ? '<p class="warnb">Texte en anglais : écrivez les champs « français » avant de publier.</p>' : ''}${x.genre === 'actualite' && !pr ? '<p class="muted sm">Réécrivez le résumé avec vos mots, en deux à quatre phrases : l\'extrait appartient au média.</p>' : ''}
      <label class="opl"><span>Rubrique du site</span><select data-rub>${RN.map(k => `<option value="${k}" ${k === rub ? 'selected' : ''}>${esc(((RUBS || {})[k] || {}).label || k)}</option>`).join('')}</select></label><div data-fiche></div>
      <p class="nb-m err" data-manque hidden></p>${verif(x.genre === 'actualite' ? 'J\'ai ouvert l\'article et le résumé est juste' : 'J\'ai ouvert la page officielle et vérifié la date et les conditions')}<div class="dec"><button class="btn ok" type="button" data-n="publier">Publier sur le site</button></div></details>
    <p class="nb-m err" data-dit role="status" hidden></p><div class="dec"><button class="btn line" type="button" data-n="ecarter">Écarter</button></div></div>`; };

  function montrer() {
    const L = encore(); choisir(L); const nb = g => L.filter(x => dansGr(x, g)).length; if (!groupe || (!nb(groupe) && L.length)) groupe = (GROUPES.find(([g]) => nb(g)) || ['prete'])[0];
    const T = L.filter(x => dansGr(x, groupe)), V = dans(T); if (groupe === 'urgent') V.sort((a, b) => pourquoi(b).total - pourquoi(a).total); const src = (J && J.sources) || [], nl = src.filter(s => !s.lue), ps = (J && J.pays_sans_offre) || [];
    navCntSet('avalider', PR.size); CONT.nouv = J ? PR.size : null; CONT.nouvTot = L.length; if (typeof drawJour === 'function' && CONT.ready) drawJour();
    dit.textContent = J && J.passe_le ? `Dernier passage : ${quand(J.passe_le)}.${Date.now() - new Date(J.passe_le) > 2 * 864e5 ? ' Attention : le robot n\'est pas passé depuis plus de deux jours.' : ''}` : 'Le robot n\'est pas encore passé.';
    if (!RUBS) { box.innerHTML = '<div class="card load">Chargement…</div>'; return; }
    box.innerHTML = `${S ? '' : '<div class="warnb">Entrez votre clé dans la rubrique « Audience » pour publier ou écarter.</div>'}${S && !S.publication ? '<div class="warnb">GITHUB_TOKEN manque dans Cloudflare : la publication en un clic ne marche pas encore.</div>' : ''}
      <div class="seg" style="flex-wrap:wrap;margin-bottom:10px">${GROUPES.map(([g, l]) => `<button type="button" data-gr="${g}" class="${g === groupe ? 'on' : ''}" aria-pressed="${g === groupe}">${l} (${nb(g)})</button>`).join('')}</div>
      <p class="muted sm" style="margin:0 0 12px">${{urgent: 'Dix fiches au plus, choisies pour vous. Traitez celles-ci : quand elles sont faites, les dix suivantes arrivent. Le reste peut attendre.', prete: 'Traduites et complétées pour vous. Ouvrez la page officielle, relisez, cochez la case, puis publiez.', suite: 'Il manque encore des informations. Les cases à remplir sont en rouge quand vous ouvrez la fiche.', non: 'Je vous conseille de ne pas les publier. La raison est écrite sur chaque fiche, et vous décidez.'}[groupe]}</p>
      ${groupe === 'non' && V.length > 1 ? `<p style="margin:0 0 14px"><button class="btn line" type="button" data-tout>Écarter ces ${V.length} fiches</button> <span class="nb-m" data-tdit role="status"></span></p>` : ''}
      <div class="seg" style="flex-wrap:wrap;margin-bottom:14px">${FILTRES.map(([k, l]) => { const g = filtre; filtre = k; const n = dans(T).length; filtre = g; return `<button type="button" data-fl="${k}" class="${k === filtre ? 'on' : ''}">${l} (${n})</button>`; }).join('')}</div>
      ${V.slice(0, long).map(carte).join('') || '<div class="card empty" style="padding:22px">Rien à valider ici.</div>'}${V.length > long ? `<button class="more" type="button" data-suite>Afficher la suite (${V.length - long})</button>` : ''}
      ${src.length ? `<details class="card" style="padding:14px 18px;margin-top:16px"><summary style="cursor:pointer;font-weight:700">Sources du robot : ${src.length - nl.length} lues sur ${src.length}</summary><ul class="sm">${src.map(s => `<li>${esc(s.nom)} : ${s.lue ? plural(s.nouveautes, 'nouveauté', 'nouveautés') : '<b>non lue</b> (' + esc(s.raison || '') + ')'}</li>`).join('')}</ul>
        ${ps.length ? `<p class="sm"><b>Pays sans offre d'emploi propre au pays (${ps.length}) :</b> ${ps.map(p => esc(country(p))).join(', ')}.</p>` : ''}</details>` : ''}`;
  }
  const trouve = e => encore().find(x => x.id === e.closest('[data-nv]').dataset.nv);
  // La fiche n'est dessinée qu'à l'ouverture : la page reste légère
  box.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('.opd') && d.open && !d.dataset.fait) { d.dataset.fait = 1; const c = d.closest('[data-nv]'), x = trouve(d); dessine(c, x); c.querySelector('[data-rub]').onchange = () => dessine(c, x); } }, true);
  box.addEventListener('input', e => { const c = e.target.closest('[data-nv]'); if (c && e.target.closest('[data-fiche]')) marquer(c); });
  box.addEventListener('change', e => { const c = e.target.closest('[data-nv]'); if (c && e.target.matches('[data-pv]')) message(c, ''); else if (c && e.target.closest('[data-fiche]')) marquer(c); });
  /* Écarter tout le groupe affiché, une fiche après l'autre */
  const toutEcarter = async b => {
    const L = dans(encore().filter(x => groupeDe(x) === 'non')), m = box.querySelector('[data-tdit]'); if (occupe || !L.length || !confirm(`Écarter ces ${L.length} fiches ? Elles ne seront pas publiées.`)) return;
    occupe = true; b.disabled = true; let n = 0, err = '';
    for (const x of L) { const [st, j] = await api({quoi: 'ecarter', id: x.id, titre: x.titre}); if (st !== 200) { err = raison(st, j); break; } if (!S) S = {decisions: {}, publication: true}; S.decisions[x.id] = 'ecarte'; n++; m.textContent = `${n} sur ${L.length}`; }
    occupe = false; if (!err) groupe = null; filtre = ''; long = 15; montrer(); if (err) alert(`${n} fiches écartées. ${err}`); else if (window.SYXVert) SYXVert.info(`${n} fiches écartées.`);
  };
  const compter = () => { const L = encore(); box.querySelectorAll('[data-gr]').forEach(b => { b.textContent = `${GROUPES.find(g => g[0] === b.dataset.gr)[1]} (${L.filter(x => dansGr(x, b.dataset.gr)).length})`; });
    box.querySelectorAll('[data-fl]').forEach(b => { const g = filtre; filtre = b.dataset.fl; b.textContent = `${FILTRES.find(x => x[0] === filtre)[1]} (${dans(L.filter(x => dansGr(x, groupe))).length})`; filtre = g; }); };
  box.addEventListener('click', async e => {
    const g = e.target.closest('[data-gr]'); if (g) { groupe = g.dataset.gr; filtre = ''; long = 15; return montrer(); }
    const tt = e.target.closest('[data-tout]'); if (tt) return toutEcarter(tt);
    const f = e.target.closest('[data-fl]'); if (f) { filtre = f.dataset.fl; long = 15; return montrer(); }
    if (e.target.closest('[data-suite]')) { long += 20; return montrer(); }
    const b = e.target.closest('[data-n]'); if (!b) return;
    const x = trouve(b), c = b.closest('[data-nv]'), quoi = b.dataset.n, ok = c.querySelector('[data-pv]').checked;
    if (quoi === 'publier') { const V = marquer(c); if (V.length) { message(c, `Rien n'est publié : remplissez d'abord ${V.length > 1 ? 'les cases en rouge' : 'la case en rouge'}.`); const z = c.querySelector('.manque'); z.scrollIntoView({block: 'center', behavior: 'smooth'}); const ch = z.querySelector('input,select,textarea'); if (ch) ch.focus({preventScroll: true}); return; }
      if (!ok) { message(c, 'Rien n\'est publié : ouvrez la page, puis cochez la case « J\'ai ouvert… ».'); return c.querySelector('[data-pv]').focus(); } }
    b.disabled = true; if (quoi === 'publier') message(c, 'Publication en cours…', true);
    const [st, j] = await api({quoi, id: x.id, titre: x.titre, ...(quoi === 'publier' ? {verifie: ok, rubrique: c.querySelector('[data-rub]').value, fiche: litOpp(c)} : {})});
    if (st !== 200) { b.disabled = false; return message(c, raison(st, j)); }
    if (!S) S = {decisions: {}, publication: true}; S.decisions[x.id] = quoi === 'publier' ? 'publie' : 'ecarte';
    c.remove(); // les autres fiches en cours de relecture restent ouvertes
    CONT.nouvTot = encore().length; CONT.nouv = encore().filter(x => PR.has(x.id)).length; navCntSet('avalider', CONT.nouv); drawJour(); if (!box.querySelector('[data-nv]')) montrer(); else compter();
    if (window.SYXVert) quoi === 'publier' ? SYXVert.info('Publié. La fiche apparaît sur le site dans une à deux minutes.') : SYXVert.fait();
  });
  const lire = async () => { const r = await fetch('nouveautes.json?x=' + Date.now(), {cache: 'no-store'}).then(r => r.ok ? r.json() : null).catch(() => null); if (r && Array.isArray(r.liste)) J = r; };
  async function charger() {
    if (!RUBS) await fetch('../espace/rubriques.json', {cache: 'no-cache'}).then(r => r.json()).then(j => { if (!RUBS) RUBS = j; }).catch(() => {});
    await fetch('nouveautes-preparees.json?x=' + Date.now(), {cache: 'no-store'}).then(r => r.ok ? r.json() : null).then(j => { if (j && j.pretes && j.ecarter) G = j; }).catch(() => {});
    const [, r] = await Promise.all([lire(), getKey() ? api() : [0, {}]]); if (r[0] === 200) S = r[1];
    // Fiches remises depuis l'historique : si le robot ne les a plus dans sa liste, on les relit dans leur mois
    const V = new Set(Object.entries((S && S.decisions) || {}).filter(([id, d]) => d === 'revoir' && J && !J.liste.some(x => x.id === id)).map(x => x[0])); R0 = [];
    if (V.size) for (const m of await fetch('historique/index.json', {cache: 'no-store'}).then(r => r.json()).catch(() => [])) { if (R0.length >= V.size) break; R0.push(...(await fetch(`historique/${m}.json`, {cache: 'no-cache'}).then(r => r.json()).catch(() => [])).filter(x => V.has(x.id))); }
    montrer();
  }
  /* « Chercher maintenant » : lance le robot chez GitHub, puis attend sa nouvelle liste (deux à quatre minutes) */
  $('#avalider-go').onclick = async () => {
    const b = $('#avalider-go'); if (!getKey()) return alert('Entrez d\'abord votre clé dans la rubrique « Audience ».');
    b.disabled = true; const avant = J && J.passe_le, [st, j] = await api({quoi: 'chercher'});
    if (st !== 200) { b.disabled = false; return alert('Impossible de lancer le robot : ' + (j.detail || j.erreur || st)); }
    dit.textContent = 'Le robot cherche. Sa liste arrive ici dans 3 à 6 minutes, vous pouvez continuer votre travail.'; attente = 0;
    const voir = async () => { attente++; await lire(); if (J && J.passe_le !== avant) { b.disabled = false; montrer(); if (window.SYXVert) SYXVert.info('Le robot est passé : ' + plural(J.nouveautes, 'nouveauté', 'nouveautés') + '.'); }
      else if (attente < 30) setTimeout(voir, 20000); else { b.disabled = false; dit.textContent = 'Le robot n\'a pas encore répondu. Rechargez la page dans quelques minutes.'; } };
    setTimeout(voir, 40000);
  };
  window.NOUVEAUTES = charger; charger();
})();
