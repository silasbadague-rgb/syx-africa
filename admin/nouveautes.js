/* « À valider » : ce que le robot du matin a trouvé (admin/nouveautes.json). Rien n'est sur le site avant le bouton « Publier ».
   Les fiches utilisent les mêmes formulaires que « Opportunités proposées » (champOpp, ficheOpp dans index.html). */
(() => {
  const GN = {actualite: 'Actualité', emploi: 'Emploi', stage: 'Stage', jeunes: 'Programme pour jeunes', bourse: 'Bourse', concours: 'Concours ou prix', formation: 'Formation'};
  const RN = ['actualites', 'offres', 'bourses', 'concours', 'formations', 'evenements', 'agriculture'];
  const FILTRES = [['', 'Tout'], ['actualites', 'Actualités'], ['offres', 'Stages et emplois'], ['bourses', 'Bourses'], ['autres', 'Autres']];
  let J = null, S = null, filtre = '', long = 15, attente = 0;
  const box = $('#avalider-l'), dit = $('#avalider-dit');
  const api = body => fetch('../api/admin/nouveautes', {method: body ? 'POST' : 'GET', cache: 'no-store', headers: {'content-type': 'application/json', 'x-cle-admin': getKey()}, ...(body ? {body: JSON.stringify(body)} : {})})
    .then(async r => [r.status, await r.json().catch(() => ({}))]).catch(() => [0, {detail: 'pas de connexion'}]);
  const encore = () => J ? J.liste.filter(x => !(S && S.decisions && S.decisions[x.id]) && (!x.date || x.date >= todayIso)) : [];
  const dans = l => l.filter(x => !filtre || (filtre === 'autres' ? !['actualites', 'offres', 'bourses'].includes(x.rubrique) : x.rubrique === filtre));
  const quand = iso => { const d = new Date(iso); return d.toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long'}) + ' à ' + d.toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'}); };

  /* Fiche préremplie. Les textes anglais vont dans les champs anglais : le français reste à écrire. */
  const fiche = (rub, x) => {
    const en = x.langue === 'en', deux = (k, v) => en ? {[k + '_en']: v, [k + '_fr']: ''} : {[k + '_fr']: v};
    if (rub === 'actualites') { const d = parse(x.date_iso) || TODAY, dt = l => d.toLocaleDateString(l, {day: 'numeric', month: 'long', year: 'numeric'});
      return {date_fr: dt('fr-FR'), date_en: dt('en-GB'), secteur_fr: SECT[x.sujet] || '', ...deux('titre', x.titre), ...deux('texte', x.resume || ''), source: x.source, lien: x.lien, rubrique: x.sujet || 'eco', pays: (x.pays || []).join(', '), date_iso: x.date_iso}; }
    const lien = x.relais ? '' : x.lien, d = {titre: x.titre, organisation: x.organisation || '', description: x.resume || '', conditions: '', public: '', date: x.date || '', lien, genre: x.genre};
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
  };
  const carte = x => `<div class="card mc" data-nv="${x.id}"><h3>${esc(x.titre)}</h3><div class="meta">${esc(GN[x.genre] || 'Autre')} · ${esc(x.source)}${(x.pays || []).length ? ' · ' + x.pays.map(p => esc(country(p))).join(', ') : ''}${x.date ? ' · <b>date limite : ' + esc(fmtD(parse(x.date))) + '</b>' : x.genre === 'actualite' ? '' : ' · date limite non trouvée'}</div>
    ${x.organisation ? `<p class="sm" style="margin:6px 0 0"><b>${esc(x.organisation)}</b></p>` : ''}${x.resume ? `<p class="sm" style="margin:6px 0 0">« ${esc(x.resume)} »</p>` : ''}<p class="sm" style="margin:6px 0 0;overflow-wrap:anywhere">${lienExt(x.lien)}</p>
    ${x.relais ? '<p class="warnb">Ce lien est un site d\'annonces, pas la source officielle. Ouvrez-le, cherchez la page de l\'organisme et mettez son lien dans la fiche.</p>' : ''}
    <details class="opd"><summary>Relire la fiche et publier</summary>${x.langue === 'en' ? '<p class="warnb">Texte en anglais : écrivez les champs « français » avant de publier.</p>' : ''}${x.genre === 'actualite' ? '<p class="muted sm">Réécrivez le résumé avec vos mots, en deux à quatre phrases : l\'extrait appartient au média.</p>' : ''}
      <label class="opl"><span>Rubrique du site</span><select data-rub>${RN.map(k => `<option value="${k}" ${k === x.rubrique ? 'selected' : ''}>${esc(((RUBS || {})[k] || {}).label || k)}</option>`).join('')}</select></label><div data-fiche></div>
      ${verif(x.genre === 'actualite' ? 'J\'ai ouvert l\'article et le résumé est juste' : 'J\'ai ouvert la page officielle et vérifié la date et les conditions')}<div class="dec"><button class="btn ok" type="button" data-n="publier">Publier sur le site</button></div></details>
    <div class="dec"><button class="btn line" type="button" data-n="ecarter">Écarter</button></div></div>`;

  function montrer() {
    const L = encore(), V = dans(L), src = (J && J.sources) || [], nl = src.filter(s => !s.lue), ps = (J && J.pays_sans_offre) || [];
    navCntSet('avalider', L.length); CONT.nouv = J ? L.length : null; if (typeof drawJour === 'function' && CONT.ready) drawJour();
    dit.textContent = J && J.passe_le ? `Dernier passage : ${quand(J.passe_le)}.${Date.now() - new Date(J.passe_le) > 2 * 864e5 ? ' Attention : le robot n\'est pas passé depuis plus de deux jours.' : ''}` : 'Le robot n\'est pas encore passé.';
    if (!RUBS) { box.innerHTML = '<div class="card load">Chargement…</div>'; return; }
    box.innerHTML = `${S ? '' : '<div class="warnb">Entrez votre clé dans la rubrique « Audience » pour publier ou écarter.</div>'}${S && !S.publication ? '<div class="warnb">GITHUB_TOKEN manque dans Cloudflare : la publication en un clic ne marche pas encore.</div>' : ''}
      <div class="seg" style="flex-wrap:wrap;margin-bottom:14px">${FILTRES.map(([k, l]) => { const g = filtre; filtre = k; const n = dans(L).length; filtre = g; return `<button type="button" data-fl="${k}" class="${k === filtre ? 'on' : ''}">${l} (${n})</button>`; }).join('')}</div>
      ${V.slice(0, long).map(carte).join('') || '<div class="card empty" style="padding:22px">Rien à valider ici.</div>'}${V.length > long ? `<button class="more" type="button" data-suite>Afficher la suite (${V.length - long})</button>` : ''}
      ${src.length ? `<details class="card" style="padding:14px 18px;margin-top:16px"><summary style="cursor:pointer;font-weight:700">Sources du robot : ${src.length - nl.length} lues sur ${src.length}</summary><ul class="sm">${src.map(s => `<li>${esc(s.nom)} : ${s.lue ? plural(s.nouveautes, 'nouveauté', 'nouveautés') : '<b>non lue</b> (' + esc(s.raison || '') + ')'}</li>`).join('')}</ul>
        ${ps.length ? `<p class="sm"><b>Pays sans offre d'emploi propre au pays (${ps.length}) :</b> ${ps.map(p => esc(country(p))).join(', ')}.</p>` : ''}</details>` : ''}`;
  }
  const trouve = e => J.liste.find(x => x.id === e.closest('[data-nv]').dataset.nv);
  // La fiche n'est dessinée qu'à l'ouverture : la page reste légère
  box.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('.opd') && d.open && !d.dataset.fait) { d.dataset.fait = 1; const c = d.closest('[data-nv]'), x = trouve(d); dessine(c, x); c.querySelector('[data-rub]').onchange = () => dessine(c, x); } }, true);
  box.addEventListener('click', async e => {
    const f = e.target.closest('[data-fl]'); if (f) { filtre = f.dataset.fl; long = 15; return montrer(); }
    if (e.target.closest('[data-suite]')) { long += 20; return montrer(); }
    const b = e.target.closest('[data-n]'); if (!b) return;
    const x = trouve(b), c = b.closest('[data-nv]'), quoi = b.dataset.n, ok = c.querySelector('[data-pv]').checked;
    if (quoi === 'publier' && !ok) return alert('Cochez d\'abord la case de vérification.');
    b.disabled = true;
    const [st, j] = await api({quoi, id: x.id, titre: x.titre, ...(quoi === 'publier' ? {verifie: ok, rubrique: c.querySelector('[data-rub]').value, fiche: litOpp(c)} : {})});
    if (st !== 200) { b.disabled = false; return alert(st === 401 ? 'Entrez d\'abord votre clé dans la rubrique « Audience ».' : 'Action impossible : ' + (j.detail || j.erreur || st)); }
    if (!S) S = {decisions: {}, publication: true}; S.decisions[x.id] = quoi === 'publier' ? 'publie' : 'ecarte';
    c.remove(); // les autres fiches en cours de relecture restent ouvertes
    navCntSet('avalider', encore().length); CONT.nouv = encore().length; drawJour(); if (!box.querySelector('[data-nv]')) montrer();
    if (window.SYXVert) quoi === 'publier' ? SYXVert.info('Publié. La fiche apparaît sur le site dans une à deux minutes.') : SYXVert.fait();
  });
  const lire = async () => { const r = await fetch('nouveautes.json?x=' + Date.now(), {cache: 'no-store'}).then(r => r.ok ? r.json() : null).catch(() => null); if (r && Array.isArray(r.liste)) J = r; };
  async function charger() {
    if (!RUBS) await fetch('../espace/rubriques.json', {cache: 'no-cache'}).then(r => r.json()).then(j => { if (!RUBS) RUBS = j; }).catch(() => {});
    const [, r] = await Promise.all([lire(), getKey() ? api() : [0, {}]]); if (r[0] === 200) S = r[1];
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
