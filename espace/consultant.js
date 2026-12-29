/* Le tableau de bord du consultant (« Mon poste » de /espace), chargé par espace/index.html, dont il utilise les outils (t, esc, api, kpi…).
   Le consultant conseille : missions confiées, recommandations, avis sur les fiches, temps passé, rendez-vous, documents, messages.
   Il ne publie rien et le fondateur décide de tout. Les données viennent de /api/equipe/poste, les envois vont à /api/equipe/consultant. */
'use strict';
const C_ST = {
  mission: {proposee: ['', 'proposée au fondateur', 'proposed to the founder'], a_faire: ['info', 'à commencer', 'to start'], en_cours: ['info', 'en cours', 'in progress'], a_reprendre: ['warn', 'à compléter', 'needs more work'], remise: ['', 'remise, en attente du fondateur', 'submitted, awaiting the founder'], validee: ['ok', 'validée', 'approved'], annulee: ['', 'arrêtée', 'stopped']},
  reco: {envoyee: ['', 'envoyée', 'sent'], discussion: ['warn', 'à discuter', 'to discuss'], acceptee: ['info', 'acceptée', 'accepted'], refusee: ['', 'non retenue', 'not kept'], faite: ['ok', 'mise en place', 'carried out']},
  rdv: {propose: ['warn', 'à confirmer', 'to confirm'], confirme: ['ok', 'confirmé', 'confirmed'], annule: ['', 'annulé', 'cancelled']}
};
const C_TYPE = {recommandation: ['Recommandation', 'Recommendation'], risque: ['Risque à surveiller', 'Risk to watch'], idee: ['Idée', 'Idea']};
const C_DOM = {strategie: ['Stratégie', 'Strategy'], contenus: ['Contenus', 'Content'], site: ['Site et utilisation', 'Site and usability'], partenariats: ['Partenariats', 'Partnerships'], communication: ['Communication', 'Communication'], organisation: ['Organisation de l’équipe', 'Team organisation'], autre: ['Autre', 'Other']};
const C_NIV = {fort: ['fort', 'high'], moyen: ['moyen', 'medium'], faible: ['faible', 'low']};
const C_PRIO = {haute: ['Priorité haute', 'High priority'], normale: ['Priorité normale', 'Normal priority'], basse: ['Priorité basse', 'Low priority']};
const cOpts = o => Object.entries(o).map(([k, v]) => [k, t(...v)]);
const cPill = (g, s) => { const p = C_ST[g][s] || ['', s, s]; return `<span class="pill ${p[0]}">${esc(t(p[1], p[2]))}</span>`; };
const cEl = g => (PST.elements || []).filter(x => x.genre === g);
const cMission = id => { const m = cEl('mission').find(x => x.id === id); return m ? m.donnees.titre : ''; };
const cHeures = min => { const h = Math.floor(min / 60), m = min % 60; return h + ' h' + (m ? ' ' + String(m).padStart(2, '0') : ''); };
const cLoc = () => lang === 'en' ? 'en-GB' : 'fr-FR';
const cQuand = ms => new Date(ms).toLocaleString(cLoc(), {weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
const cLivr = d => String(d.livrables || '').split('\n').map(s => s.replace(/^[-•*\s]+/, '').trim()).filter(Boolean);
const cPara = s => `<p class="sm" style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(s)}</p>`;
const cLien = (u, l) => /^https?:\/\//i.test(u || '') ? `<a class="btn line" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${l}</a>` : '';
const cVide = s => `<div class="card pad empty">${s}</div>`;
const cRep = x => x.reponse ? `<div class="sub"><b class="sm">${t('Réponse du fondateur', 'Founder’s reply')}</b>${cPara(x.reponse)}</div>` : '';

const cErr = j => ({lien: t('Le lien doit commencer par https://', 'The link must start with https://'), texte: t('Écrivez quelques mots de plus.', 'Please write a few more words.')})[j.erreur] || errText(j);
const cEnvoi = async body => { const r = await api('equipe/consultant', body); if (r.s !== 200) { alert(cErr(r.j)); return false; } await redraw(); return true; };

/* Une fenêtre de saisie commune. champs : [nom, libellé, genre, {opts, aide, requis, max}] */
function cSaisie(titre, champs, val, envoyer, bouton) {
  const old = $('#dlg-c'); if (old) old.remove();
  const d = document.createElement('dialog'); d.id = 'dlg-c'; d.className = 'card pad dout cdlg'; d.setAttribute('aria-labelledby', 'dlg-c-t');
  d.innerHTML = `<form><h2 class="s" id="dlg-c-t">${esc(titre)}</h2>${champs.map(([n, l, g, o = {}]) => { const v = val[n] ?? '', rq = o.requis ? 'required' : '';
    return `<label class="f">${esc(l)}${o.aide ? `<small>${esc(o.aide)}</small>` : ''}${g === 'texte' ? `<textarea class="i" name="${n}" maxlength="${o.max || 3000}" ${rq}>${esc(v)}</textarea>`
      : g === 'choix' ? `<select class="i" name="${n}">${o.opts.map(([k, x]) => `<option value="${esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`
      : `<input class="i" name="${n}" type="${g}" value="${esc(v)}" ${o.max ? `maxlength="${o.max}"` : ''} ${o.attr || ''} ${rq}>`}</label>`; }).join('')}
    <p class="msg" role="alert"></p><div class="row-btn"><button class="btn gold">${bouton || t('Enregistrer', 'Save')}</button><button type="button" class="btn line" data-x>${t('Annuler', 'Cancel')}</button></div></form>`;
  document.body.appendChild(d); d.showModal();
  d.querySelector('[data-x]').onclick = () => d.close(); d.onclose = () => d.remove();
  d.querySelector('form').onsubmit = async e => { e.preventDefault(); const b = d.querySelector('.btn.gold'); b.disabled = true;
    const r = await api('equipe/consultant', envoyer(Object.fromEntries(new FormData(e.target)))); b.disabled = false;
    if (r.s !== 200) return say(d.querySelector('.msg'), 'bad', cErr(r.j));
    d.close(); redraw(); };
}
const cChoixMission = () => [['', t('Aucune en particulier', 'None in particular')]].concat(cEl('mission').filter(x => x.statut !== 'annulee').map(x => [x.id, x.donnees.titre]));
const cId = x => x ? {id: x.id} : {};
const cSaisies = {
  reco: x => cSaisie(x ? t('Modifier', 'Edit') : t('Nouvelle recommandation', 'New recommendation'), [
    ['type', t('C’est…', 'This is…'), 'choix', {opts: cOpts(C_TYPE)}], ['titre', t('En une phrase', 'In one sentence'), 'text', {requis: 1, max: 160}],
    ['domaine', t('Domaine', 'Area'), 'choix', {opts: cOpts(C_DOM)}],
    ['constat', t('Ce que vous constatez', 'What you observe'), 'texte', {aide: t('Les faits, avec une source si possible', 'The facts, with a source if possible')}],
    ['proposition', t('Ce que vous proposez', 'What you suggest'), 'texte', {requis: 1, aide: t('Des actions concrètes, dans l’ordre', 'Concrete actions, in order')}],
    ['impact', t('Effet attendu', 'Expected effect'), 'choix', {opts: cOpts(C_NIV)}], ['effort', t('Effort nécessaire', 'Effort needed'), 'choix', {opts: cOpts(C_NIV)}],
    ['mission', t('Mission liée', 'Related assignment'), 'choix', {opts: cChoixMission()}], ['lien', t('Lien (facultatif)', 'Link (optional)'), 'url', {max: 500}]
  ], x ? x.donnees : {impact: 'moyen', effort: 'moyen', domaine: 'strategie'}, f => ({genre: 'reco', ...cId(x), ...f}), t('Envoyer au fondateur', 'Send to the founder')),
  mission: x => cSaisie(x ? t('Modifier la mission', 'Edit the assignment') : t('Proposer une mission', 'Propose an assignment'), [
    ['titre', t('Titre', 'Title'), 'text', {requis: 1, max: 160}], ['mandat', t('Objectif et contexte', 'Purpose and context'), 'texte', {max: 4000}],
    ['livrables', t('Livrables, un par ligne', 'Deliverables, one per line'), 'texte', {max: 2000}],
    ['debut', t('Début', 'Start'), 'date'], ['echeance', t('Échéance', 'Due date'), 'date'], ['jours', t('Jours de travail prévus', 'Planned working days'), 'number', {attr: 'min="1" max="366"'}]
  ], x ? x.donnees : {}, f => ({genre: 'mission', ...cId(x), ...f}), t('Envoyer au fondateur', 'Send to the founder')),
  temps: x => cSaisie(x ? t('Modifier', 'Edit') : t('Noter du temps', 'Log time'), [
    ['jour', t('Jour', 'Day'), 'date', {requis: 1}], ['heures', t('Durée (heures:minutes)', 'Duration (hours:minutes)'), 'time', {requis: 1}],
    ['activite', t('Ce que vous avez fait', 'What you did'), 'text', {requis: 1, max: 300}], ['mission', t('Mission liée', 'Related assignment'), 'choix', {opts: cChoixMission()}]
  ], x ? {...x.donnees, heures: String(Math.floor(x.donnees.minutes / 60)).padStart(2, '0') + ':' + String(x.donnees.minutes % 60).padStart(2, '0')} : {jour: isoToday(), heures: '01:00'},
  f => { const [h, m] = f.heures.split(':'); return {genre: 'temps', ...cId(x), jour: f.jour, minutes: +h * 60 + +m, activite: f.activite, mission: f.mission}; }),
  rdv: x => { const z = ms => { const d = new Date(ms); return new Date(ms - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
    cSaisie(x ? t('Modifier le rendez-vous', 'Edit the meeting') : t('Proposer un rendez-vous', 'Propose a meeting'), [
      ['titre', t('Sujet', 'Subject'), 'text', {requis: 1, max: 160}], ['quand', t('Date et heure, chez vous', 'Date and time, where you are'), 'datetime-local', {requis: 1}],
      ['duree', t('Durée en minutes', 'Duration in minutes'), 'number', {attr: 'min="10" max="600"'}], ['lien', t('Lien de la visio (facultatif)', 'Video call link (optional)'), 'url', {max: 500}], ['note', t('Points à aborder', 'Points to cover'), 'texte', {max: 1000}]
    ], x ? {...x.donnees, quand: z(x.donnees.debut)} : {duree: 30}, f => ({genre: 'rdv', ...cId(x), titre: f.titre, debut: new Date(f.quand).getTime(), duree: f.duree, lien: f.lien, note: f.note}), t('Envoyer au fondateur', 'Send to the founder')); },
  doc: x => cSaisie(x ? t('Modifier', 'Edit') : t('Ajouter un document', 'Add a document'), [
    ['titre', t('Nom du document', 'Document name'), 'text', {requis: 1, max: 160}], ['lien', t('Lien (Google Drive, OneDrive, site…)', 'Link (Google Drive, OneDrive, website…)'), 'url', {requis: 1, max: 500, aide: t('Vérifiez que le fondateur peut l’ouvrir', 'Check that the founder can open it')}],
    ['note', t('À quoi il sert', 'What it is for'), 'text', {max: 300}], ['mission', t('Mission liée', 'Related assignment'), 'choix', {opts: cChoixMission()}]
  ], x ? x.donnees : {}, f => ({genre: 'doc', ...cId(x), ...f})),
  remettre: x => cSaisie(t('Remettre la mission', 'Submit the assignment'), [
    ['rapport', t('Votre rapport ou un résumé', 'Your report or a summary'), 'texte', {requis: 1, max: 8000, aide: t('Ce qui a été fait, les résultats, ce que vous conseillez ensuite', 'What was done, the results, what you advise next')}],
    ['lien', t('Lien vers le document complet (facultatif)', 'Link to the full document (optional)'), 'url', {max: 500}]
  ], x.donnees, f => ({genre: 'mission', op: 'remettre', id: x.id, ...f}), t('Remettre au fondateur', 'Submit to the founder'))
};

/* Fuseaux : un consultant travaille souvent à distance. L'heure vient du téléphone, le vert montre les heures de bureau. */
const C_VILLES = [['Africa/Dakar', 'Dakar', 'Dakar'], ['Africa/Douala', 'Douala, N’Djamena', 'Douala, N’Djamena'], ['Africa/Cairo', 'Le Caire', 'Cairo'], ['Africa/Johannesburg', 'Johannesburg', 'Johannesburg'], ['Africa/Nairobi', 'Nairobi', 'Nairobi'], ['Europe/Paris', 'Paris, Genève', 'Paris, Geneva'], ['America/New_York', 'New York', 'New York'], ['Asia/Dubai', 'Dubaï', 'Dubai']];
const cVilles = ms => `<ul class="cvil">${C_VILLES.map(([z, fr, en]) => { let h, p; try { const d = new Date(ms); h = +new Intl.DateTimeFormat('en-GB', {timeZone: z, hour: '2-digit', hour12: false}).format(d); p = new Intl.DateTimeFormat(cLoc(), {timeZone: z, weekday: 'short', hour: '2-digit', minute: '2-digit'}).format(d); } catch (e) { return ''; } return `<li class="${h >= 8 && h < 18 ? 'jour' : ''}"><span>${esc(t(fr, en))}</span><b>${esc(p)}</b></li>`; }).join('')}</ul>`;

/* Modèles de documents : ouverts dans Word, Google Docs ou LibreOffice */
const C_MOD = [
  ['Termes de référence', 'Terms of reference', 'Fixer le mandat avant de commencer', 'Agree on the mandate before starting', ['Contexte', 'Objectif général', 'Objectifs précis', 'Travail attendu', 'Livrables et dates', 'Méthode', 'Personnes à rencontrer', 'Validation et suivi'], ['Background', 'Overall purpose', 'Specific objectives', 'Scope of work', 'Deliverables and dates', 'Method', 'People to meet', 'Approval and follow-up']],
  ['Note de cadrage', 'Inception report', 'Montrer comment vous avez compris la mission', 'Show how you understand the assignment', ['Compréhension de la mission', 'Questions auxquelles répondre', 'Méthode et sources', 'Plan de travail', 'Risques et limites', 'Points à valider avec le fondateur'], ['Understanding of the assignment', 'Questions to answer', 'Method and sources', 'Work plan', 'Risks and limits', 'Points to agree with the founder']],
  ['Plan de travail', 'Work plan', 'Répartir les étapes dans le temps', 'Spread the steps over time', ['Objectif du plan'], ['Purpose of the plan'], [['Étape', 'Livrable', 'Début', 'Fin', 'État'], ['Step', 'Deliverable', 'Start', 'End', 'Status']]],
  ['Rapport de mission', 'Mission report', 'Rendre compte du travail terminé', 'Report on completed work', ['Résumé en une page', 'Contexte et mandat', 'Ce qui a été fait', 'Constats', 'Recommandations, par ordre de priorité', 'Prochaines étapes', 'Annexes et sources'], ['One-page summary', 'Background and mandate', 'What was done', 'Findings', 'Recommendations, in order of priority', 'Next steps', 'Annexes and sources']],
  ['Note de synthèse', 'Policy brief', 'Aider à décider en deux pages', 'Help a decision in two pages', ['Le problème', 'Pourquoi maintenant', 'Les options, avec avantages et limites', 'L’option conseillée', 'Ce qu’il faut décider'], ['The problem', 'Why now', 'The options, with pros and cons', 'The recommended option', 'What needs to be decided']],
  ['Compte rendu de réunion', 'Meeting minutes', 'Garder la trace des décisions', 'Keep a record of decisions', ['Date, participants et sujet', 'Points abordés', 'Décisions prises'], ['Date, participants and subject', 'Points discussed', 'Decisions made'], [['Action', 'Responsable', 'Pour le'], ['Action', 'Owner', 'Due']]],
  ['Analyse forces et faiblesses (SWOT)', 'SWOT analysis', 'Faire le point sur une situation', 'Take stock of a situation', ['Forces', 'Faiblesses', 'Occasions à saisir', 'Menaces', 'Ce qu’on en conclut'], ['Strengths', 'Weaknesses', 'Opportunities', 'Threats', 'Conclusions']],
  ['Registre des risques', 'Risk register', 'Prévoir ce qui peut mal tourner', 'Plan for what could go wrong', ['Projet concerné'], ['Project'], [['Risque', 'Probabilité', 'Gravité', 'Que faire', 'Responsable'], ['Risk', 'Likelihood', 'Severity', 'Response', 'Owner']]]
];
const cTelecharge = (nom, type, contenu) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([/calendar/.test(type) ? contenu : '\ufeff' + contenu], {type})); a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const cPage = (titre, corps) => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${esc(titre)}</title><style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#141a26;line-height:1.45;margin:24px}h1{color:#102653;font-size:20pt;margin:0 0 4pt}h2{color:#102653;font-size:13pt;margin:16pt 0 4pt}table{border-collapse:collapse;width:100%;margin-top:10pt}td,th{border:1px solid #b9c2d3;padding:5pt;text-align:left;vertical-align:top}th{background:#eaf1ff}.g{color:#5b6477}</style></head><body>${corps}</body></html>`;
const cNom = () => [ME.compte.prenom, ME.compte.nom].filter(Boolean).join(' ');
const cModele = i => { const [fr, en, , , hf, he, tb] = C_MOD[i], T = t(fr, en), cols = tb && t(...tb);
  cTelecharge(slugOf(T) + '.doc', 'application/msword', cPage(T, `<h1>${esc(T)}</h1><p class="g">SYX Africa · ${esc(cNom())} · ${fmtD(Date.now())}</p>${t(hf, he).map((h, n) => `<h2>${n + 1}. ${esc(h)}</h2><p>…</p>`).join('')}${cols ? `<table><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${`<tr>${cols.map(() => '<td>&nbsp;</td>').join('')}</tr>`.repeat(6)}</table>` : ''}`)); };

const C_SRC = [['https://data.worldbank.org', 'Banque mondiale, données par pays', 'World Bank, data by country'], ['https://databrowser.uis.unesco.org', 'UNESCO, statistiques de l’éducation', 'UNESCO, education statistics'], ['https://ilostat.ilo.org', 'OIT, emploi des jeunes', 'ILO, youth employment'], ['https://hdr.undp.org', 'PNUD, développement humain', 'UNDP, human development'], ['https://statafric.au.int', 'Union africaine, statistiques et Agenda 2063', 'African Union, statistics and Agenda 2063'], ['https://ecastats.uneca.org', 'Commission économique pour l’Afrique', 'Economic Commission for Africa']];

/* Rapport d'activité d'un mois : temps noté, missions, recommandations. Imprimable ou enregistrable en PDF. */
let CMOIS = null;
const cTempsMois = m => cEl('temps').filter(x => x.donnees.jour.slice(0, 7) === m).sort((a, b) => a.donnees.jour.localeCompare(b.donnees.jour));
const cMoisNom = m => new Date(m + '-15T12:00:00').toLocaleDateString(cLoc(), {month: 'long', year: 'numeric'});
const cSomme = L => L.reduce((s, x) => s + x.donnees.minutes, 0);
function cRapport(m) {
  const T = cTempsMois(m), du = ms => ms && jourIso(new Date(ms)).slice(0, 7) === m, R = cEl('reco').filter(x => du(x.cree_le)), M = cEl('mission').filter(x => x.statut !== 'annulee' && x.statut !== 'proposee' && (T.some(z => z.donnees.mission === x.id) || du(x.donnees.remis_le) || du(x.cree_le)));
  const tab = (h, L) => L.length ? `<table><tr>${h.map(x => `<th>${esc(x)}</th>`).join('')}</tr>${L.map(l => `<tr>${l.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>` : `<p class="g">${t('Rien ce mois-ci.', 'Nothing this month.')}</p>`;
  const titre = t('Rapport d’activité, ', 'Activity report, ') + cMoisNom(m);
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0'; f.setAttribute('aria-hidden', 'true'); document.body.append(f);
  const D = f.contentDocument; D.open(); D.write(cPage(titre, `<h1>${esc(titre)}</h1><p class="g">${esc(cNom())}, ${t('consultant auprès de SYX Africa', 'consultant to SYX Africa')}</p>
    <h2>${t('Temps passé', 'Time spent')} : ${cHeures(cSomme(T))}</h2>${tab([t('Jour', 'Day'), t('Durée', 'Duration'), t('Activité', 'Activity'), t('Mission', 'Assignment')], T.map(x => [dShort(x.donnees.jour), cHeures(x.donnees.minutes), x.donnees.activite, cMission(x.donnees.mission)]))}
    <h2>Missions</h2>${tab([t('Mission', 'Assignment'), t('Échéance', 'Due'), t('État', 'Status')], M.map(x => [x.donnees.titre, x.donnees.echeance ? dShort(x.donnees.echeance) : '', t(...C_ST.mission[x.statut].slice(1))]))}
    <h2>${t('Recommandations envoyées', 'Recommendations sent')}</h2>${tab([t('Recommandation', 'Recommendation'), t('Domaine', 'Area'), t('Suite donnée', 'Outcome')], R.map(x => [x.donnees.titre, t(...C_DOM[x.donnees.domaine]), t(...C_ST.reco[x.statut].slice(1))]))}`)); D.close();
  setTimeout(() => { const v = document.title; document.title = slugOf(titre); f.contentWindow.focus(); f.contentWindow.print(); document.title = v; setTimeout(() => f.remove(), 60e3); }, 250);
}

/* Le contenu public du site, compté par rubrique et par pays : là où il manque des opportunités */
const C_RUB = [['bourses', 'Bourses', 'Scholarships'], ['offres', 'Offres et stages', 'Jobs and internships'], ['concours', 'Concours', 'Competitions'], ['evenements', 'Événements', 'Events'], ['agriculture', 'Agriculture', 'Agriculture'], ['formations', 'Formations', 'Courses'], ['employeurs', 'Employeurs', 'Employers'], ['actualites', 'Actualités', 'News']];
const C_PAR_PAYS = ['offres', 'concours', 'evenements', 'agriculture', 'employeurs'];
async function cChiffres() {
  const L = {}; await Promise.all(C_RUB.map(async ([f]) => { L[f] = (await dataFile(f)).filter(x => !x.masquer); }));
  const td = isoToday(), P = {}; PAYS54.forEach(c => P[c] = {total: 0});
  C_PAR_PAYS.forEach(f => L[f].forEach(x => { if (!x.en_continu && x.date_limite && x.date_limite < td) return; [].concat(x.pays || []).forEach(c => { if (P[c]) { P[c][f] = (P[c][f] || 0) + 1; P[c].total++; } }); }));
  const T = Object.entries(P).sort((a, b) => a[1].total - b[1].total || country(a[0]).localeCompare(country(b[0]), lang));
  return `<div class="kpis">${C_RUB.map(([f, fr, en]) => kpi(L[f].length, t(fr, en))).join('')}</div>
    <div class="card pad"><h2 class="s">${t('Contenus par pays', 'Content by country')}</h2><p class="sm muted">${t('Les pays les moins couverts d’abord. Ces nombres comptent les fiches publiées qui nomment un pays et dont la date limite n’est pas passée. Les fiches ouvertes à toute l’Afrique n’y sont pas.', 'Least covered countries first. These figures count published entries that name a country and whose deadline has not passed. Entries open to all of Africa are not included.')}</p>
    <div class="ctab"><table class="t"><tr><th>${t('Pays', 'Country')}</th>${C_PAR_PAYS.map(f => `<th style="text-align:right">${esc(t(...C_RUB.find(r => r[0] === f).slice(1)))}</th>`).join('')}<th style="text-align:right">Total</th></tr>${T.map(([c, v]) => `<tr><td>${esc(country(c))}</td>${C_PAR_PAYS.map(f => `<td class="n">${v[f] || '<span class="muted">0</span>'}</td>`).join('')}<td class="n">${v.total}</td></tr>`).join('')}</table></div></div>`;
}

const cCarteMission = x => { const d = x.donnees, L = cLivr(d), F = (d.faits || []).filter(i => i < L.length), act = ['a_faire', 'en_cours', 'a_reprendre'].includes(x.statut), T = cSomme(cEl('temps').filter(z => z.donnees.mission === x.id)), tard = act && d.echeance && d.echeance < isoToday();
  return `<div class="card pad pc"><div class="ot">${cPill('mission', x.statut)}${d.priorite === 'haute' ? `<span class="pill bad">${t(...C_PRIO.haute)}</span>` : ''}${tard ? `<span class="pill bad">${t('en retard', 'overdue')}</span>` : ''}</div><h3>${esc(d.titre)}</h3>
    <p class="sm muted">${[d.debut && t('du ', 'from ') + dShort(d.debut), d.echeance && t('à remettre le ', 'due ') + dShort(d.echeance), d.jours && d.jours + ' ' + t('jours prévus', 'days planned'), T && cHeures(T) + ' ' + t('notées', 'logged')].filter(Boolean).join(' · ')}</p>
    ${d.mandat ? cPara(d.mandat) : ''}
    ${L.length ? `<b class="sm">${t('Livrables', 'Deliverables')} (${F.length}/${L.length})</b><div class="prog"><i style="width:${F.length / L.length * 100}%"></i></div><ul class="ck">${L.map((l, i) => `<li><label><input type="checkbox" data-cliv="${x.id}:${i}" ${F.includes(i) ? 'checked' : ''} ${act ? '' : 'disabled'}><span>${esc(l)}</span></label></li>`).join('')}</ul>` : ''}
    ${d.rapport ? `<details style="margin-top:10px"><summary class="lnk">${t('Mon rapport', 'My report')}</summary>${cPara(d.rapport)}${cLien(d.lien, t('Ouvrir le document', 'Open the document'))}</details>` : ''}${cRep(x)}
    <div class="row-btn">${x.statut === 'a_faire' ? `<button class="btn gold" data-cop="commencer:${x.id}">${t('Commencer', 'Start')}</button>` : ''}${['en_cours', 'a_reprendre'].includes(x.statut) ? `<button class="btn gold" data-cf="remettre:${x.id}">${t('Remettre mon travail', 'Submit my work')}</button>` : ''}${x.statut === 'proposee' ? `<button class="btn line" data-cf="mission:${x.id}">${t('Modifier', 'Edit')}</button><button class="btn red" data-csup="mission:${x.id}">${t('Retirer', 'Remove')}</button>` : ''}</div></div>`; };
const cCarteReco = x => { const d = x.donnees;
  return `<div class="card pad pc"><div class="ot">${cPill('reco', x.statut)}<span class="pill">${t(...(C_TYPE[d.type] || C_TYPE.idee))}</span><span class="pill">${t(...(C_DOM[d.domaine] || C_DOM.autre))}</span></div><h3>${esc(d.titre)}</h3><p class="sm muted">${fmtD(x.cree_le)} · ${t('effet', 'effect')} ${t(...C_NIV[d.impact])} · ${t('effort', 'effort')} ${t(...C_NIV[d.effort])}${cMission(d.mission) ? ' · ' + esc(cMission(d.mission)) : ''}</p>
    ${d.constat ? `<b class="sm">${t('Constat', 'Finding')}</b>${cPara(d.constat)}` : ''}<b class="sm">${t('Proposition', 'Suggestion')}</b>${cPara(d.proposition)}${cRep(x)}
    <div class="row-btn">${cLien(d.lien, t('Ouvrir le lien', 'Open the link'))}${['envoyee', 'discussion'].includes(x.statut) ? `<button class="btn line" data-cf="reco:${x.id}">${t('Modifier', 'Edit')}</button>` : ''}${x.statut === 'envoyee' ? `<button class="btn red" data-csup="reco:${x.id}">${t('Retirer', 'Remove')}</button>` : ''}</div></div>`; };
const cLigneRdv = x => { const d = x.donnees, moi = x.par === 'consultant';
  return `<div class="card pad pc"><div class="ot">${cPill('rdv', x.statut)}</div><h3>${esc(d.titre)}</h3><p class="sm"><b>${esc(cQuand(d.debut))}</b> <span class="muted">· ${d.duree} min · ${t('à votre heure', 'your time')}</span></p>${d.note ? cPara(d.note) : ''}${x.statut === 'propose' && moi ? `<p class="sm muted">${t('En attente de la réponse du fondateur.', 'Waiting for the founder’s reply.')}</p>` : ''}${cRep(x)}
    ${d.debut > Date.now() && x.statut !== 'annule' ? `<details><summary class="lnk">${t('L’heure dans les autres villes', 'The time in other cities')}</summary>${cVilles(d.debut)}</details>` : ''}
    <div class="row-btn">${x.statut === 'propose' && !moi ? `<button class="btn gold" data-cop="confirmer:${x.id}">${t('Confirmer', 'Confirm')}</button>` : ''}${x.statut === 'confirme' ? cLien(d.lien, t('Rejoindre', 'Join')) : ''}${x.statut !== 'annule' && d.debut > Date.now() ? `<button class="btn line" data-ics="${x.id}">${t('Ajouter à mon agenda', 'Add to my calendar')}</button>` : ''}${moi && x.statut === 'propose' ? `<button class="btn line" data-cf="rdv:${x.id}">${t('Modifier', 'Edit')}</button>` : ''}${moi && x.statut !== 'annule' && d.debut > Date.now() ? `<button class="btn red" data-csup="rdv:${x.id}">${t('Retirer', 'Remove')}</button>` : ''}</div></div>`; };

async function pConsultant() {
  const M = cEl('mission'), R = cEl('reco'), T = cEl('temps'), V = cEl('rdv').sort((a, b) => a.donnees.debut - b.donnees.debut), D = cEl('doc'), G = cEl('msg').reverse(), P = PST.propositions || [];
  const td = isoToday(), mois = td.slice(0, 7), nonLus = G.filter(x => x.par === 'fondateur' && x.statut === 'nouveau').length;
  const act = M.filter(x => ['a_faire', 'en_cours', 'a_reprendre'].includes(x.statut)).sort((a, b) => (a.donnees.echeance || '9999').localeCompare(b.donnees.echeance || '9999'));
  const aLire = P.filter(p => !(p.avis || []).some(a => a.compte_id === PST.moi)), futurs = V.filter(x => x.donnees.debut + x.donnees.duree * 6e4 > Date.now() && x.statut !== 'annule'), aConf = futurs.filter(x => x.statut === 'propose' && x.par === 'fondateur');
  PTAB = ['bord', 'missions', 'reco', 'props', 'temps', 'agenda', 'msgs', 'docs', 'site'].includes(PTAB) ? PTAB : 'bord';
  const tabs = ptabs([['bord', t('Tableau de bord', 'Dashboard')], ['missions', t('Missions', 'Assignments'), act.length], ['reco', t('Recommandations', 'Recommendations')], ['props', t('Avis à donner', 'Opinions to give'), aLire.length], ['temps', t('Temps et rapport', 'Time and report')], ['agenda', t('Rendez-vous', 'Meetings'), aConf.length], ['msgs', t('Messages', 'Messages'), nonLus], ['docs', t('Documents et modèles', 'Documents and templates')], ['site', t('Le site en chiffres', 'The site in figures')]]).replace('class="tabs"', 'class="tabs ctabs"');
  const titre = (h, s, b = '') => `<div class="ch"><div><h2 class="s">${h}</h2><p class="sm muted">${s}</p></div>${b}</div>`;
  const plus = (k, l) => `<button class="btn gold" data-cf="${k}">+ ${l}</button>`;
  let h = '';
  if (PTAB === 'bord') {
    const faire = [
      ...act.map(x => { const e = x.donnees.echeance, n = e ? daysLeft(e) : null; return {k: 'missions', r: x.statut === 'a_reprendre' ? 0 : n == null ? 50 : n, l: (x.statut === 'a_reprendre' ? t('À compléter : ', 'Needs more work: ') : x.statut === 'a_faire' ? t('À commencer : ', 'To start: ') : t('En cours : ', 'In progress: ')) + x.donnees.titre + (n == null ? '' : n < 0 ? t(' (en retard)', ' (overdue)') : ' (' + inDays(n) + ')')}; }),
      ...aConf.map(x => ({k: 'agenda', r: 1, l: t('Rendez-vous à confirmer : ', 'Meeting to confirm: ') + x.donnees.titre})),
      ...(nonLus ? [{k: 'msgs', r: 0, l: nonLus === 1 ? t('Un message du fondateur à lire', 'One message from the founder to read') : t(`${nonLus} messages du fondateur à lire`, `${nonLus} messages from the founder to read`)}] : []),
      ...R.filter(x => x.statut === 'discussion').map(x => ({k: 'reco', r: 2, l: t('À discuter : ', 'To discuss: ') + x.donnees.titre})),
      ...(aLire.length ? [{k: 'props', r: 20, l: aLire.length === 1 ? t('Une fiche attend votre avis', 'One entry awaits your opinion') : t(`${aLire.length} fiches attendent votre avis`, `${aLire.length} entries await your opinion`)}] : [])
    ].sort((a, b) => a.r - b.r);
    const proch = futurs.slice(0, 3), faites = R.filter(x => ['acceptee', 'faite'].includes(x.statut)).length;
    h = `${cEl('charte').length ? '' : `<div class="card pad promo"><h2 class="s">${t('Avant de commencer', 'Before you start')}</h2><ul class="cgl"><li>${t('Ce que vous voyez ici reste entre vous et le fondateur.', 'What you see here stays between you and the founder.')}</li><li>${t('Vous conseillez ; le fondateur décide et publie.', 'You advise; the founder decides and publishes.')}</li><li>${t('Vous signalez tout lien personnel avec une organisation dont vous parlez.', 'You mention any personal link with an organisation you write about.')}</li><li>${t('Vous citez vos sources.', 'You cite your sources.')}</li></ul><div class="row-btn"><button class="btn navy" data-charte>${t('J’ai lu et j’accepte ces règles', 'I have read and accept these rules')}</button></div></div>`}
    <div class="kpis">${kpi(act.length, act.length === 1 ? t('mission en cours', 'current assignment') : t('missions en cours', 'current assignments'), 1)}${kpi(R.length, t('recommandations envoyées', 'recommendations sent'))}${kpi(faites, t('recommandations acceptées', 'recommendations accepted'))}<div><b>${cHeures(cSomme(cTempsMois(mois)))}</b><span>${t('notées ce mois-ci', 'logged this month')}</span></div></div>
    <div class="cact"><button class="btn gold" data-cf="reco">+ ${t('Recommandation', 'Recommendation')}</button><button class="btn line" data-cf="temps">+ ${t('Temps passé', 'Time spent')}</button><button class="btn line" data-cf="rdv">+ ${t('Rendez-vous', 'Meeting')}</button><button class="btn line" data-pt="msgs">${t('Écrire au fondateur', 'Write to the founder')}</button></div>
    <div class="dgrid"><div class="col"><section class="card pad"><h2 class="s">${t('À faire', 'To do')}</h2>${faire.length ? `<ul class="todo">${faire.slice(0, 8).map(f => `<li><button data-pt="${f.k}"><span>${esc(f.l)}</span>${ico('arrow', 16)}</button></li>`).join('')}</ul>` : `<p class="empty sm">${t('Rien ne vous attend. Vous pouvez envoyer une recommandation ou proposer une mission.', 'Nothing is waiting for you. You can send a recommendation or propose an assignment.')}</p>`}</section></div>
    <div class="col"><section class="card pad"><h2 class="s">${t('Prochains rendez-vous', 'Upcoming meetings')}</h2>${proch.length ? `<ul class="todo">${proch.map(x => `<li><button data-pt="agenda"><span>${esc(cQuand(x.donnees.debut))}<br><small class="muted">${esc(x.donnees.titre)}</small></span>${cPill('rdv', x.statut)}</button></li>`).join('')}</ul>` : `<p class="empty sm">${t('Aucun rendez-vous prévu.', 'No meeting planned.')}</p>`}</section>
      <section class="card pad"><h2 class="s">${t('L’heure en ce moment', 'The time right now')}</h2><p class="sm muted">${t('En vert, les heures de bureau.', 'Office hours in green.')}</p>${cVilles(Date.now())}</section></div></div>`;
  } else if (PTAB === 'missions') {
    const autres = M.filter(x => !act.includes(x));
    h = titre(t('Mes missions', 'My assignments'), t('Le mandat, les livrables et les dates. Cochez au fur et à mesure, puis remettez votre travail.', 'The terms, deliverables and dates. Tick as you go, then submit your work.'), plus('mission', t('Proposer une mission', 'Propose an assignment')))
      + (M.length ? act.concat(autres).map(cCarteMission).join('') : cVide(t('Aucune mission pour le moment. Le fondateur vous en confiera une ici, et vous pouvez aussi en proposer.', 'No assignment yet. The founder will entrust you with one here, and you can also propose one.')));
  } else if (PTAB === 'reco') {
    h = titre(t('Mes recommandations', 'My recommendations'), t('Un constat, une proposition, un effet attendu. Vous suivez ici la réponse du fondateur.', 'A finding, a suggestion, an expected effect. You follow the founder’s reply here.'), plus('reco', t('Nouvelle recommandation', 'New recommendation'))) + (R.length ? R.map(cCarteReco).join('') : cVide(t('Aucune recommandation envoyée.', 'No recommendation sent.')));
  } else if (PTAB === 'props') {
    h = titre(t('Fiches qui attendent une décision', 'Entries awaiting a decision'), t('Donnez votre avis et une note : le fondateur les voit avant de publier. Le nom de la personne qui a envoyé la fiche n’est pas affiché.', 'Give your opinion and a note: the founder sees them before publishing. The name of the person who sent the entry is not shown.')) + propsList(P);
  } else if (PTAB === 'temps') {
    const L = [...new Set([mois, ...T.map(x => x.donnees.jour.slice(0, 7))])].sort().reverse(); if (!L.includes(CMOIS)) CMOIS = mois;
    const X = cTempsMois(CMOIS).reverse();
    h = titre(t('Temps et rapport d’activité', 'Time and activity report'), t('Notez votre temps ; le rapport du mois se prépare tout seul.', 'Log your time; the monthly report builds itself.'), plus('temps', t('Noter du temps', 'Log time')))
      + `<div class="card pad"><div class="ch"><label class="sm"><b>${t('Mois', 'Month')}</b> <select class="i" id="c-mois" style="width:auto;display:inline-block;margin:0 0 0 6px">${L.map(m => `<option value="${m}" ${m === CMOIS ? 'selected' : ''}>${esc(cMoisNom(m))}</option>`).join('')}</select></label><b>${cHeures(cSomme(X))}</b><div class="pact"><button class="btn navy" data-crap>${t('Rapport du mois (PDF)', 'Monthly report (PDF)')}</button><button class="btn line" data-ccsv>Excel</button></div></div>
      <div class="items">${X.map(x => `<div class="it"><div class="itx"><b>${cHeures(x.donnees.minutes)}</b> · ${esc(x.donnees.activite)}<br><span class="sm muted">${dShort(x.donnees.jour)}${cMission(x.donnees.mission) ? ' · ' + esc(cMission(x.donnees.mission)) : ''}</span></div><div class="acts"><button class="btn line" data-cf="temps:${x.id}">${t('Modifier', 'Edit')}</button><button class="btn red" data-csup="temps:${x.id}">${t('Retirer', 'Remove')}</button></div></div>`).join('') || `<p class="empty">${t('Aucun temps noté ce mois-ci.', 'No time logged this month.')}</p>`}</div></div>`;
  } else if (PTAB === 'agenda') {
    const passes = V.filter(x => !futurs.includes(x)).reverse().slice(0, 20);
    h = titre(t('Rendez-vous', 'Meetings'), t('Les heures s’affichent toujours dans votre fuseau.', 'Times are always shown in your own time zone.'), plus('rdv', t('Proposer un rendez-vous', 'Propose a meeting'))) + (futurs.length ? futurs.map(cLigneRdv).join('') : cVide(t('Aucun rendez-vous prévu.', 'No meeting planned.')))
      + (passes.length ? `<details><summary class="lnk">${t('Rendez-vous passés ou annulés', 'Past or cancelled meetings')} (${passes.length})</summary><div style="margin-top:10px">${passes.map(cLigneRdv).join('')}</div></details>` : '');
  } else if (PTAB === 'msgs') {
    h = titre(t('Messages avec le fondateur', 'Messages with the founder'), t('Seuls vous et le fondateur lisez cette conversation.', 'Only you and the founder read this conversation.')) + `<div class="card pad"><div class="cfil" id="c-fil">${G.map(x => `<div class="cm ${x.par === 'consultant' ? 'moi' : ''}"><span class="sm muted">${x.par === 'consultant' ? t('Vous', 'You') : t('Le fondateur', 'The founder')} · ${esc(cQuand(x.cree_le))}</span>${cPara(x.donnees.texte)}</div>`).join('') || `<p class="empty">${t('Aucun message. Écrivez le premier.', 'No message yet. Write the first one.')}</p>`}</div>
      <form id="c-msg"><label class="f">${t('Votre message', 'Your message')}<textarea class="i" name="texte" maxlength="3000" required></textarea></label><div class="row-btn"><button class="btn gold">${t('Envoyer', 'Send')}</button></div></form></div>`;
  } else if (PTAB === 'docs') {
    h = titre(t('Documents partagés', 'Shared documents'), t('Les liens vers vos documents et ceux du fondateur. Le fichier reste chez vous, dans Google Drive ou ailleurs.', 'Links to your documents and the founder’s. The file stays with you, in Google Drive or elsewhere.'), plus('doc', t('Ajouter un document', 'Add a document')))
      + `<div class="card pad"><div class="items" style="margin-top:0">${D.map(x => `<div class="it"><div class="itx"><b>${esc(x.donnees.titre)}</b><br><span class="sm muted">${x.par === 'fondateur' ? t('du fondateur', 'from the founder') : t('de vous', 'from you')} · ${fmtD(x.cree_le)}${x.donnees.note ? ' · ' + esc(x.donnees.note) : ''}${cMission(x.donnees.mission) ? ' · ' + esc(cMission(x.donnees.mission)) : ''}</span></div><div class="acts">${cLien(x.donnees.lien, t('Ouvrir', 'Open'))}${x.par === 'consultant' ? `<button class="btn red" data-csup="doc:${x.id}">${t('Retirer', 'Remove')}</button>` : ''}</div></div>`).join('') || `<p class="empty">${t('Aucun document partagé.', 'No shared document.')}</p>`}</div></div>
      <div class="card pad"><h2 class="s">${t('Modèles prêts à remplir', 'Ready-to-fill templates')}</h2><p class="sm muted">${t('Ils s’ouvrent dans Word, Google Docs ou LibreOffice.', 'They open in Word, Google Docs or LibreOffice.')}</p><div class="cmod">${C_MOD.map((m, i) => `<button type="button" data-cmod="${i}"><b>${esc(t(m[0], m[1]))}</b><span class="sm muted">${esc(t(m[2], m[3]))}</span></button>`).join('')}</div></div>
      <div class="card pad"><h2 class="s">${t('Chiffres officiels pour vos analyses', 'Official figures for your analyses')}</h2><ul class="cgl">${C_SRC.map(([u, fr, en]) => `<li><a href="${u}" target="_blank" rel="noopener noreferrer">${esc(t(fr, en))}</a></li>`).join('')}</ul></div>`;
  } else h = cVide(t('Chargement…', 'Loading…'));
  $('#pp').innerHTML = tabs + `<div id="c-vue">${h}</div>`;
  { const on = document.querySelector('.ctabs .on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - 60; }
  if (PTAB === 'site') { const x = await cChiffres(); if (TAB === 'poste' && PTAB === 'site' && $('#c-vue')) $('#c-vue').innerHTML = x; }
  if (PTAB === 'msgs') {
    const f = $('#c-fil'); f.scrollTop = f.scrollHeight;
    $('#c-msg').onsubmit = e => { e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; cEnvoi({genre: 'msg', texte: e.target.texte.value}).then(ok => { if (!ok) b.disabled = false; }); };
    // Lu : le compteur s'efface aussitôt
    if (nonLus) api('equipe/consultant', {genre: 'msg', op: 'lu'}).then(r => { if (r.s === 200 && PST && PST.elements) PST.elements.forEach(x => { if (x.genre === 'msg' && x.par === 'fondateur') x.statut = 'lu'; }); const o = document.querySelector('.ctabs [data-pt="msgs"]'); if (r.s === 200 && o) o.textContent = 'Messages'; });
  }
  if ($('#c-mois')) $('#c-mois').onchange = e => { CMOIS = e.target.value; pConsultant(); };
  const trouve = id => (PST.elements || []).find(x => x.id === +id);
  $('#pp').onchange = e => { const c = e.target.closest('[data-cliv]'); if (!c) return; const id = c.dataset.cliv.split(':')[0];
    cEnvoi({genre: 'mission', op: 'livrables', id: +id, faits: [...document.querySelectorAll(`[data-cliv^="${id}:"]`)].filter(z => z.checked).map(z => +z.dataset.cliv.split(':')[1])}); };
  $('#pp').onclick = e => { const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
    if (s.cf) { const [k, id] = s.cf.split(':'); cSaisies[k](id ? trouve(id) : null); }
    if (s.cop) { const [op, id] = s.cop.split(':'); b.disabled = true; cEnvoi({genre: trouve(id).genre, op, id: +id}).then(ok => { if (!ok) b.disabled = false; }); }
    if (s.csup && confirm(t('Retirer cet élément ?', 'Remove this item?'))) { const [genre, id] = s.csup.split(':'); cEnvoi({genre, op: 'supprimer', id: +id}); }
    if ('charte' in s) cEnvoi({genre: 'charte'});
    if (s.cmod) cModele(+s.cmod);
    if ('crap' in s) cRapport(CMOIS);
    if ('ccsv' in s) { const q = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
      cTelecharge(`${t('temps', 'time')}-${CMOIS}.csv`, 'text/csv;charset=utf-8', [[t('Jour', 'Day'), 'Minutes', t('Activité', 'Activity'), t('Mission', 'Assignment')], ...cTempsMois(CMOIS).map(x => [x.donnees.jour, x.donnees.minutes, x.donnees.activite, cMission(x.donnees.mission)])].map(l => l.map(q).join(';')).join('\r\n')); }
    if (s.ics) { const x = trouve(s.ics), d = x.donnees, z = ms => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, ''), q = v => String(v || '').replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
      cTelecharge(slugOf(d.titre) + '.ics', 'text/calendar;charset=utf-8', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SYX Africa//FR', 'BEGIN:VEVENT', `UID:syx-rdv-${x.id}@syxafrica.com`, `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(d.debut)}`, `DTEND:${z(d.debut + d.duree * 6e4)}`, `SUMMARY:${q(d.titre)}`, `DESCRIPTION:${q([d.note, d.lien].filter(Boolean).join('\n'))}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')); }
  };
}
