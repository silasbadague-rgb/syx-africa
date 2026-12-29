/* L'espace de travail d'un membre de l'équipe : tâches, notes, rapports et cahiers des charges (rubriques de /espace).
   Chargé par espace/index.html, dont il utilise les outils (t, esc, api, head, ico…). Les documents sont dessinés par document.js.
   Tout est gardé dans le compte (/api/equipe/bureau) : la personne retrouve son travail sur tous ses appareils. */
window.SYXBureau = (() => {
  'use strict';
  let B = [], PRET = false, ED = null, minuteur = null;
  const de = g => B.filter(x => x.genre === g), id = n => B.find(x => x.id === +n);
  const ERRB = {conflit: ['Ce document a été modifié sur un autre appareil.', 'This document was changed on another device.'], vide: ['Écrivez au moins une partie avant d’envoyer.', 'Write at least one section before sending.'], texte: ['Expliquez en quelques mots.', 'Please explain in a few words.'], 'trop-gros': ['Ce document est trop long pour être enregistré.', 'This document is too long to be saved.'], introuvable: ['Cet élément n’existe plus. Actualisez la page.', 'This item no longer exists. Refresh the page.'], acces: ['Cette action n’est pas possible sur cet élément.', 'This action is not possible on this item.']};
  const err = j => ERRB[j.erreur] ? t(...ERRB[j.erreur]) : errText(j);
  const charger = async () => { const r = await api('equipe/bureau').catch(() => ({s: 0, j: {}})); if (r.s === 200) { B = r.j.elements; PRET = true; } return PRET; };
  const envoyer = async b => { const r = await api('equipe/bureau', b).catch(() => ({s: 0, j: {}})); if (r.s !== 200) { alert(err(r.j)); return false; } await charger(); return r.j; };
  const nom = () => [ME.compte.prenom, ME.compte.nom].filter(Boolean).join(' '), poste = () => { const e = ME.equipe; return e.poste ? (lang === 'en' ? tacheL(e.poste) : e.poste_label) : t('Membre de l’équipe SYX Africa', 'SYX Africa team member'); };
  const relance = () => { if (TAB !== 'accueil' || !document.querySelector('dialog[open]')) render(); };
  const indispo = titre => { $('#pane').innerHTML = head(titre, '') + `<div class="card pad empty"><p>${t('Vos documents n’ont pas pu être chargés. Vérifiez votre connexion.', 'Your documents could not be loaded. Check your connection.')}</p><button class="btn gold" id="b-re">${t('Réessayer', 'Try again')}</button></div>`; $('#b-re').onclick = async () => { await charger(); render(); }; };
  const dialogue = (html, cls = 'bdlg') => { const v = $('#dlg-b'); if (v) v.remove(); const d = document.createElement('dialog'); d.id = 'dlg-b'; d.className = cls === 'ldoc' ? 'ldoc' : 'card pad dout ' + cls; d.innerHTML = html; document.body.append(d); d.showModal(); d.onclose = () => d.remove(); d.querySelectorAll('[data-x]').forEach(b => b.onclick = () => d.close()); return d; };

  /* ===== Tâches ===== */
  const ST = {a_faire: ['À faire', 'To do', 'var(--slate)'], en_cours: ['En cours', 'In progress', 'var(--blue)'], faite: ['Terminées', 'Done', 'var(--green)']};
  const PR = {haute: ['bad', 'Priorité haute', 'High priority'], basse: ['', 'Priorité basse', 'Low priority']};
  const ouvertes = () => de('tache').filter(x => x.statut !== 'faite');
  const tri = L => L.sort((a, b) => (a.donnees.echeance || '9999').localeCompare(b.donnees.echeance || '9999') || ({haute: 0, normale: 1, basse: 2})[a.donnees.priorite] - ({haute: 0, normale: 1, basse: 2})[b.donnees.priorite] || b.cree_le - a.cree_le);
  const quand = d => { const n = daysLeft(d); return `<span class="pill ${n < 0 ? 'bad' : n < 3 ? 'warn' : ''}">${n < 0 ? t('en retard', 'overdue') : inDays(n)}</span>`; };
  const carte = x => { const d = x.donnees, E = d.etapes || [], f = E.filter(e => e.f).length;
    return `<div class="kt ${x.statut}" draggable="true" data-t="${x.id}" tabindex="0" role="button"><b>${esc(d.titre)}</b><div class="ot">${x.par === 'fondateur' ? `<span class="pill info">${t('Confiée par le fondateur', 'From the founder')}</span>` : ''}${PR[d.priorite] ? `<span class="pill ${PR[d.priorite][0]}">${t(...PR[d.priorite].slice(1))}</span>` : ''}${d.echeance && x.statut !== 'faite' ? quand(d.echeance) : ''}</div>${E.length ? `<div class="prog" role="img" aria-label="${f} / ${E.length}"><i style="width:${f / E.length * 100}%"></i></div>` : ''}
      <div class="ka">${x.statut === 'a_faire' ? `<button class="btn line sm" data-s="en_cours:${x.id}">${t('Commencer', 'Start')}</button>` : ''}${x.statut !== 'faite' ? `<button class="btn line sm" data-s="faite:${x.id}">${ico('check', 15)} ${t('Terminer', 'Done')}</button>` : `<button class="btn line sm" data-s="a_faire:${x.id}">${t('Rouvrir', 'Reopen')}</button>`}</div></div>`; };
  function taches() {
    if (!PRET) return indispo(t('Tâches', 'Tasks'));
    const T = de('tache');
    $('#pane').innerHTML = head(t('Tâches', 'Tasks'), t('Ce que vous avez à faire, ce qui avance, ce qui est terminé.', 'What you have to do, what is moving, what is done.'), `<button class="btn gold" id="t-n">${ico('plus', 16)} ${t('Nouvelle tâche', 'New task')}</button>`)
      + `<form class="qadd" id="t-q"><input class="i" name="titre" maxlength="200" required placeholder="${t('Ajouter vite une tâche, puis Entrée', 'Quickly add a task, then Enter')}" aria-label="${t('Titre de la tâche', 'Task title')}"><button class="btn navy">${t('Ajouter', 'Add')}</button></form>
      <div class="kb">${Object.entries(ST).map(([k, s]) => { const all = tri(T.filter(x => x.statut === k)), L = k === 'faite' ? all.sort((a, b) => b.maj - a.maj).slice(0, 30) : all; return `<section class="kc" data-col="${k}" style="--k:${s[2]}"><h2><i></i>${t(s[0], s[1])}<span>${all.length}</span></h2>${L.map(carte).join('') || `<p class="empty sm">${k === 'a_faire' ? t('Rien à faire pour le moment.', 'Nothing to do for now.') : k === 'en_cours' ? t('Aucune tâche commencée.', 'No task started.') : t('Vos tâches terminées s’affichent ici.', 'Your finished tasks appear here.')}</p>`}</section>`; }).join('')}</div>
      <p class="sm muted" style="margin-top:14px">${t('Le fondateur voit l’avancement des tâches qu’il vous confie. Celles que vous ajoutez vous-même ne lui sont pas montrées.', 'The founder sees the progress of the tasks he gives you. The ones you add yourself are not shown to him.')}</p>`;
    $('#t-n').onclick = () => fTache(null);
    $('#t-q').onsubmit = async e => { e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; if (await envoyer({genre: 'tache', titre: e.target.titre.value})) { render(); $('#t-q input').focus(); } else b.disabled = false; };
    const statut = async (n, s) => { const x = id(n); if (x && x.statut !== s && await envoyer({genre: 'tache', op: 'statut', id: x.id, statut: s})) render(); };
    const K = document.querySelector('.kb');
    K.onclick = e => { const b = e.target.closest('[data-s]'); if (b) { b.disabled = true; const [s, n] = b.dataset.s.split(':'); return statut(n, s); } const c = e.target.closest('[data-t]'); if (c) fTache(id(c.dataset.t)); };
    K.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.kt')) { e.preventDefault(); fTache(id(e.target.dataset.t)); } };
    K.ondragstart = e => { const c = e.target.closest && e.target.closest('.kt'); if (c) { e.dataTransfer.setData('text/plain', c.dataset.t); e.dataTransfer.effectAllowed = 'move'; } };
    K.querySelectorAll('.kc').forEach(c => { c.ondragover = e => { e.preventDefault(); c.classList.add('drop'); }; c.ondragleave = e => { if (!c.contains(e.relatedTarget)) c.classList.remove('drop'); }; c.ondrop = e => { e.preventDefault(); c.classList.remove('drop'); statut(e.dataTransfer.getData('text/plain'), c.dataset.col); }; });
  }
  function fTache(x) {
    const d = x ? x.donnees : {}, E = d.etapes || [];
    if (x && x.par === 'fondateur') {
      const g = dialogue(`<span class="pill info">${t('Confiée par le fondateur', 'From the founder')}</span><h2 class="s" style="margin-top:8px">${esc(d.titre)}</h2>${d.echeance ? `<p class="sm muted">${t('Pour le', 'Due on')} ${fmtIso(d.echeance)}</p>` : ''}${d.detail ? `<p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(d.detail)}</p>` : ''}
        ${E.length ? `<b class="sm">${t('Étapes', 'Steps')}</b><ul class="etp">${E.map((e, i) => `<li><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-e="${i}" ${e.f ? 'checked' : ''}> <span>${esc(e.t)}</span></label></li>`).join('')}</ul>` : ''}<div class="row-btn"><button class="btn gold" data-f>${x.statut === 'faite' ? t('Rouvrir', 'Reopen') : t('Marquer comme terminée', 'Mark as done')}</button><button class="btn line" data-x>${t('Fermer', 'Close')}</button></div>`);
      g.onchange = async () => { if (await envoyer({genre: 'tache', op: 'etapes', id: x.id, faites: [...g.querySelectorAll('[data-e]')].filter(z => z.checked).map(z => +z.dataset.e)})) relance(); };
      g.querySelector('[data-f]').onclick = async () => { if (await envoyer({genre: 'tache', op: 'statut', id: x.id, statut: x.statut === 'faite' ? 'a_faire' : 'faite'})) { g.close(); render(); } };
      return;
    }
    const ligne = e => `<li><input type="checkbox" ${e.f ? 'checked' : ''} aria-label="${t('Étape faite', 'Step done')}"><input class="i" maxlength="200" value="${esc(e.t || '')}" placeholder="${t('Une étape', 'A step')}" aria-label="${t('Étape', 'Step')}"><button type="button" class="btn red ic" data-r aria-label="${t('Retirer l’étape', 'Remove the step')}">${ico('trash', 16)}</button></li>`;
    const g = dialogue(`<form><h2 class="s">${x ? t('Modifier la tâche', 'Edit the task') : t('Nouvelle tâche', 'New task')}</h2>
      <label class="f">${t('Titre', 'Title')}<input class="i" name="titre" required maxlength="200" value="${esc(d.titre || '')}"></label><label class="f">${t('Détail (facultatif)', 'Details (optional)')}<textarea class="i" name="detail" maxlength="4000">${esc(d.detail || '')}</textarea></label>
      <div class="grid2"><label class="f">${t('Pour le', 'Due on')}<input class="i" type="date" name="echeance" value="${esc(d.echeance || '')}"></label><label class="f">${t('Priorité', 'Priority')}<select class="i" name="priorite">${[['normale', t('Normale', 'Normal')], ['haute', t('Haute', 'High')], ['basse', t('Basse', 'Low')]].map(([k, l]) => `<option value="${k}" ${k === d.priorite ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
      <div class="f" style="margin-top:14px"><b class="sm">${t('Étapes', 'Steps')}</b><ul class="etp" id="etp">${E.map(ligne).join('')}</ul><button type="button" class="btn line sm" id="etp-n" style="margin-top:8px">${ico('plus', 15)} ${t('Ajouter une étape', 'Add a step')}</button></div>
      <div class="row-btn"><button class="btn gold">${t('Enregistrer', 'Save')}</button><button type="button" class="btn line" data-x>${t('Annuler', 'Cancel')}</button>${x ? `<button type="button" class="btn red fin" data-del>${t('Supprimer', 'Delete')}</button>` : ''}</div></form>`);
    g.querySelector('#etp-n').onclick = () => { g.querySelector('#etp').insertAdjacentHTML('beforeend', ligne({})); const L = g.querySelectorAll('#etp .i'); L[L.length - 1].focus(); };
    g.querySelector('#etp').onclick = e => { const b = e.target.closest('[data-r]'); if (b) b.closest('li').remove(); };
    g.querySelector('#etp').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); g.querySelector('#etp-n').click(); } };
    if (x) g.querySelector('[data-del]').onclick = async () => { if (confirm(t('Supprimer cette tâche ?', 'Delete this task?')) && await envoyer({genre: 'tache', op: 'supprimer', id: x.id})) { g.close(); render(); } };
    g.querySelector('form').onsubmit = async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), b = g.querySelector('.btn.gold'); b.disabled = true;
      if (await envoyer({genre: 'tache', ...(x ? {id: x.id, maj: x.maj} : {}), ...f, etapes: [...g.querySelectorAll('#etp li')].map(l => ({f: l.children[0].checked, t: l.children[1].value}))})) { g.close(); render(); } else b.disabled = false; };
  }

  /* ===== Notes ===== */
  const NC = [['blanc', 'Blanc', 'White'], ['or', 'Jaune', 'Yellow'], ['bleu', 'Bleu', 'Blue'], ['vert', 'Vert', 'Green'], ['rose', 'Rose', 'Pink'], ['violet', 'Violet', 'Purple']];
  let NQ = '';
  function notes() {
    if (!PRET) return indispo('Notes');
    const N = de('note').sort((a, b) => (b.donnees.epingle ? 1 : 0) - (a.donnees.epingle ? 1 : 0) || b.maj - a.maj);
    $('#pane').innerHTML = head('Notes', t('Vos idées, vos comptes rendus, vos numéros à garder. Vos notes ne sont pas montrées au fondateur.', 'Your ideas, minutes and things to remember. Your notes are not shown to the founder.'), `<button class="btn gold" id="n-n">${ico('plus', 16)} ${t('Nouvelle note', 'New note')}</button>`)
      + (N.length ? `<input class="i" id="n-q" type="search" value="${esc(NQ)}" placeholder="${t('Chercher dans mes notes', 'Search my notes')}" aria-label="${t('Chercher dans mes notes', 'Search my notes')}" style="margin:0 0 16px;background:var(--card)"><div class="nts" id="n-l"></div>` : `<div class="card pad emptybox">${ico('note', 38)}<h2 class="s">${t('Aucune note pour le moment', 'No note yet')}</h2><p class="muted">${t('Écrivez ici ce que vous ne voulez pas oublier.', 'Write here what you do not want to forget.')}</p><button class="btn gold" id="n-n2">${t('Écrire ma première note', 'Write my first note')}</button></div>`);
    const draw = () => { const q = NQ.toLowerCase(), L = N.filter(x => !q || (x.donnees.titre + ' ' + x.donnees.texte).toLowerCase().includes(q)); $('#n-l').innerHTML = L.map(x => `<button type="button" class="nt n-${esc(x.donnees.couleur)}" data-n="${x.id}">${x.donnees.titre || x.donnees.epingle ? `<b><span>${esc(x.donnees.titre)}</span>${x.donnees.epingle ? ico('pin', 17) : ''}</b>` : ''}<p>${esc(x.donnees.texte)}</p><small>${fmtD(x.maj)}</small></button>`).join('') || `<p class="empty">${t('Aucune note ne correspond.', 'No matching note.')}</p>`; };
    if (N.length) { draw(); $('#n-q').oninput = e => { NQ = e.target.value; draw(); }; $('#n-l').onclick = e => { const b = e.target.closest('[data-n]'); if (b) fNote(id(b.dataset.n)); }; }
    $('#n-n').onclick = () => fNote(null); if ($('#n-n2')) $('#n-n2').onclick = () => fNote(null);
  }
  function fNote(x) {
    const d = x ? x.donnees : {couleur: 'blanc'}; let c = d.couleur;
    const g = dialogue(`<form><h2 class="s">${x ? t('Modifier la note', 'Edit the note') : t('Nouvelle note', 'New note')}</h2><label class="f">${t('Titre', 'Title')}<input class="i" name="titre" maxlength="160" value="${esc(d.titre || '')}"></label><label class="f">${t('Texte', 'Text')}<textarea class="i gd" name="texte" maxlength="20000">${esc(d.texte || '')}</textarea></label>
      <div class="pal" role="group" aria-label="${t('Couleur', 'Colour')}">${NC.map(([k, fr, en]) => `<button type="button" class="n-${k}" data-c="${k}" aria-pressed="${k === c}" title="${t(fr, en)}" aria-label="${t(fr, en)}"></button>`).join('')}</div><label class="chkl"><input type="checkbox" name="epingle" ${d.epingle ? 'checked' : ''}> <span>${t('Garder en haut de la liste', 'Keep at the top of the list')}</span></label>
      <div class="row-btn"><button class="btn gold">${t('Enregistrer', 'Save')}</button><button type="button" class="btn line" data-x>${t('Annuler', 'Cancel')}</button>${x ? `<button type="button" class="btn red fin" data-del>${t('Supprimer', 'Delete')}</button>` : ''}</div></form>`);
    g.querySelector('.pal').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; c = b.dataset.c; g.querySelectorAll('[data-c]').forEach(z => z.setAttribute('aria-pressed', z === b)); };
    if (x) g.querySelector('[data-del]').onclick = async () => { if (confirm(t('Supprimer cette note ?', 'Delete this note?')) && await envoyer({genre: 'note', op: 'supprimer', id: x.id})) { g.close(); render(); } };
    g.querySelector('form').onsubmit = async e => { e.preventDefault(); const f = e.target, b = g.querySelector('.btn.gold'); if (!f.titre.value.trim() && !f.texte.value.trim()) return f.texte.focus(); b.disabled = true; if (await envoyer({genre: 'note', ...(x ? {id: x.id, maj: x.maj} : {}), titre: f.titre.value, texte: f.texte.value, couleur: c, epingle: f.epingle.checked})) { g.close(); render(); } else b.disabled = false; };
  }

  /* ===== Rapports et cahiers des charges ===== */
  const P = (fr, en, ifr, ien) => ({fr, en, ifr, ien});
  const PARTIES = {
    resume: P('Résumé', 'Summary', 'L’essentiel en cinq lignes : ce qui a été fait, ce qui reste, ce que vous demandez.', 'The essentials in five lines: what was done, what remains, what you need.'),
    fait: P('Ce qui a été fait', 'What was done', 'Les actions terminées, une par ligne. Commencez une ligne par un tiret pour faire une liste.', 'Finished actions, one per line. Start a line with a dash to make a list.'),
    resultats: P('Résultats', 'Results', 'Des faits et des chiffres, avec leur source.', 'Facts and figures, with their source.'),
    difficultes: P('Difficultés rencontrées', 'Difficulties', 'Ce qui a bloqué, et comment vous l’avez réglé ou ce qu’il faudrait.', 'What got in the way, and how you solved it or what is needed.'),
    besoins: P('Besoins et décisions attendues', 'Needs and decisions expected', 'Ce que vous attendez du fondateur ou de l’équipe.', 'What you expect from the founder or the team.'),
    suite: P('Prochaines étapes', 'Next steps', 'Ce que vous ferez ensuite, avec une date.', 'What you will do next, with a date.'),
    contexte: P('Contexte', 'Background', 'La situation de départ et la raison de ce travail.', 'The starting point and the reason for this work.'),
    constats: P('Constats', 'Findings', 'Ce que vous avez observé, avec les sources.', 'What you observed, with sources.'),
    recos: P('Recommandations', 'Recommendations', 'Par ordre de priorité, avec une action concrète pour chacune.', 'In order of priority, each with a concrete action.')
  };
  const MOD = {
    rapport: [
      ['mensuel', 'Rapport du mois', 'Monthly report', 'Le bilan de votre mois', 'Your month in review', 'motifs', 'bleu', ['resume', 'fait', 'resultats', 'difficultes', 'besoins', 'suite'], 'mois'],
      ['hebdo', 'Point de la semaine', 'Weekly update', 'Court, en trois parties', 'Short, in three sections', 'bandeau', 'vert', ['fait', 'difficultes', 'suite'], 'semaine'],
      ['mission', 'Rapport de mission', 'Mission report', 'Rendre compte d’un travail terminé', 'Report on completed work', 'motifs', 'nuit', ['resume', 'contexte', 'fait', 'constats', 'recos', 'suite']],
      ['reunion', 'Compte rendu de réunion', 'Meeting minutes', 'Garder la trace des décisions', 'Keep a record of decisions', 'sobre', 'bleu', [P('Participants', 'Participants', 'Qui était présent, et qui était absent.', 'Who attended and who did not.'), P('Points abordés', 'Points discussed', 'Un point par ligne.', 'One point per line.'), P('Décisions prises', 'Decisions made', 'Ce qui a été décidé, en phrases courtes.', 'What was decided, in short sentences.'), P('Actions à mener', 'Action items', 'Quoi, qui, pour quand.', 'What, who, by when.')]],
      ['synthese', 'Note de synthèse', 'Briefing note', 'Aider à décider en deux pages', 'Help a decision in two pages', 'sobre', 'terre', [P('Le problème', 'The problem', 'En quelques lignes.', 'In a few lines.'), P('Les options', 'The options', 'Pour chacune, ses avantages et ses limites.', 'For each, its pros and cons.'), P('L’option conseillée', 'The recommended option', 'Laquelle, et pourquoi.', 'Which one, and why.'), P('Ce qu’il faut décider', 'What needs to be decided', 'La question précise posée au fondateur.', 'The precise question for the founder.')]],
      ['bilan', 'Bilan d’une action', 'Activity review', 'Une campagne, un événement, un partenariat', 'A campaign, an event, a partnership', 'motifs', 'terre', ['contexte', P('Objectifs de départ', 'Initial goals', 'Ce que l’on voulait obtenir.', 'What we wanted to achieve.'), 'resultats', P('Ce que nous avons appris', 'What we learned', 'Ce qui a marché, ce que l’on fera autrement.', 'What worked, what we will do differently.'), 'suite']],
      ['libre', 'Document libre', 'Blank document', 'Vous choisissez vos parties', 'You choose your sections', 'bandeau', 'violet', [P('', '', 'Écrivez ce que vous voulez.', 'Write whatever you like.')]]
    ],
    cahier: [
      ['projet', 'Cahier des charges d’un projet', 'Project specifications', 'Tout fixer avant de commencer', 'Agree on everything before starting', 'motifs', 'terre', ['contexte', P('Objectifs', 'Objectives', 'Ce que le projet doit permettre, de façon mesurable.', 'What the project must achieve, in measurable terms.'), P('Public visé', 'Target audience', 'Pour qui, dans quels pays.', 'For whom, in which countries.'), P('Travail attendu', 'Scope of work', 'Ce qui est compris, et ce qui ne l’est pas.', 'What is included, and what is not.'), P('Livrables', 'Deliverables', 'Ce qui doit être remis, un par ligne.', 'What must be delivered, one per line.'), P('Calendrier', 'Timeline', 'Les étapes et leurs dates.', 'The steps and their dates.'), P('Moyens et budget', 'Resources and budget', 'Personnes, outils, dépenses prévues.', 'People, tools, planned expenses.'), P('Risques', 'Risks', 'Ce qui peut mal tourner, et la réponse prévue.', 'What could go wrong, and the planned response.'), P('Critères de réussite', 'Success criteria', 'Comment on saura que c’est réussi.', 'How we will know it succeeded.')]],
      ['poste', 'Fiche de mon poste', 'My role description', 'Vos responsabilités et vos objectifs', 'Your responsibilities and goals', 'bandeau', 'bleu', [P('Mission du poste', 'Purpose of the role', 'En deux ou trois phrases.', 'In two or three sentences.'), P('Responsabilités', 'Responsibilities', 'Une par ligne.', 'One per line.'), P('Objectifs de la période', 'Goals for the period', 'Trois à cinq objectifs, avec une date.', 'Three to five goals, with a date.'), P('Rythme de travail', 'Working rhythm', 'Disponibilité, réunions, rapports à rendre.', 'Availability, meetings, reports due.'), P('Outils et accès', 'Tools and access', 'Ce dont vous avez besoin.', 'What you need.'), P('Règles à respecter', 'Rules to follow', 'Confidentialité, sources, validation avant publication.', 'Confidentiality, sources, approval before publishing.')]],
      ['libre', 'Cahier libre', 'Blank specifications', 'Vous choisissez vos parties', 'You choose your sections', 'sobre', 'vert', [P('', '', 'Écrivez ce que vous voulez.', 'Write whatever you like.')]]
    ]
  };
  const partiesDe = m => m[7].map(p => typeof p === 'string' ? PARTIES[p] : p);
  const DS = {brouillon: ['', 'Brouillon', 'Draft'], envoye: ['info', 'Envoyé, en attente de lecture', 'Sent, waiting to be read'], valide: ['ok', 'Validé par le fondateur', 'Approved by the founder'], a_revoir: ['warn', 'À compléter', 'Needs more work'], propose: ['warn', 'À lire et à accepter', 'To read and accept'], accepte: ['ok', 'Accepté', 'Accepted']};
  const pill = x => { const s = x.par === 'fondateur' && x.statut === 'a_revoir' ? ['info', 'Changement demandé', 'Change requested'] : DS[x.statut] || DS.brouillon; return `<span class="pill ${s[0]}">${t(s[1], s[2])}</span>`; };
  const complet = (d, x) => ({...d, genre: x.genre, auteur: x.par === 'fondateur' ? 'Silas Badagué Yingmon' : nom()});
  const dessine = racine => SYXDoc.polices().then(() => racine.querySelectorAll('canvas[data-cv]').forEach(c => { const k = c.dataset.cv, d = c._d || (k && id(k) ? complet(id(k).donnees, id(k)) : null); if (d) SYXDoc.apercu(c, d); }));
  const modifiable = x => x.par === 'membre' && ['brouillon', 'a_revoir'].includes(x.statut);

  function documents(genre) {
    const R = genre === 'rapport', titre = R ? t('Rapports', 'Reports') : t('Cahier des charges', 'Specifications');
    if (!PRET) return indispo(titre);
    if (ED && ED.genre === genre) return editeur();
    const L = de(genre), M = MOD[genre];
    const ligne = x => { const d = x.donnees, mod = modifiable(x), F = x.par === 'fondateur';
      return `<article class="card dc"><canvas width="252" data-cv="${x.id}" data-voir="${x.id}"></canvas><div><div class="ot">${pill(x)}${F ? `<span class="pill">${t('Du fondateur', 'From the founder')}</span>` : ''}</div><h3>${esc(d.titre)}</h3><p class="sm muted">${mod ? t('Modifié le ', 'Edited on ') : ''}${fmtD(x.maj)}${d.debut && d.fin ? ' · ' + dShort(d.debut) + t(' au ', ' to ') + dShort(d.fin) : ''}</p>
        ${x.reponse ? `<div class="repf" style="margin:12px 0 0"><b class="sm">${t('Réponse du fondateur', 'Founder’s reply')}</b><p>${esc(x.reponse)}</p></div>` : ''}${F && d.message && x.statut === 'a_revoir' ? `<p class="sm" style="margin-top:8px"><b>${t('Votre demande :', 'Your request:')}</b> ${esc(d.message)}</p>` : ''}
        <div class="row-btn">${F && ['propose', 'a_revoir'].includes(x.statut) ? `<button class="btn gold" data-lire="${x.id}">${t('Lire et répondre', 'Read and reply')}</button>` : mod ? `<button class="btn gold" data-mod="${x.id}">${x.statut === 'a_revoir' ? t('Compléter', 'Complete') : t('Continuer', 'Continue')}</button>` : `<button class="btn line" data-voir="${x.id}">${ico('eye', 16)} ${t('Lire', 'Read')}</button>`}<button class="btn line" data-pdf="${x.id}">PDF</button><button class="btn line" data-word="${x.id}">Word</button><button class="btn line" data-cop="${x.id}">${t('Dupliquer', 'Duplicate')}</button>${mod ? `<button class="btn red" data-del="${x.id}">${t('Supprimer', 'Delete')}</button>` : ''}</div></div></article>`; };
    $('#pane').innerHTML = head(titre, R ? t('Choisissez un modèle, écrivez, puis envoyez-le au fondateur ou téléchargez-le en PDF ou en Word.', 'Choose a template, write, then send it to the founder or download it as PDF or Word.') : t('Fixez par écrit les objectifs, les livrables et les dates, avant de commencer un travail.', 'Put the goals, deliverables and dates in writing before starting any work.'))
      + (L.length ? `<h2 class="s" style="margin:0 0 12px">${R ? t('Mes rapports', 'My reports') : t('Mes documents', 'My documents')}</h2><div class="dcs">${L.map(ligne).join('')}</div>` : '')
      + `<h2 class="s" style="margin:${L.length ? '30px' : '0'} 0 12px">${t('Commencer un nouveau document', 'Start a new document')}</h2><div class="mdl">${M.map((m, i) => `<button type="button" data-m="${i}"><canvas width="186" data-cv="" data-mi="${i}"></canvas><div><b>${t(m[1], m[2])}</b><span>${t(m[3], m[4])}</span></div></button>`).join('')}</div>`;
    const pane = $('#pane'); pane.querySelectorAll('[data-mi]').forEach(c => { const m = M[+c.dataset.mi]; c._d = {genre, titre: t(m[1], m[2]), couverture: m[5], couleur: m[6], langue: lang, auteur: nom(), fonction: poste()}; }); dessine(pane);
    pane.querySelectorAll('.dcs, .mdl').forEach(z => z.onclick = async e => { const b = e.target.closest('[data-m],[data-mod],[data-voir],[data-lire],[data-pdf],[data-word],[data-cop],[data-del]'); if (!b) return; const s = b.dataset;
      if (s.m) return nouveau(genre, M[+s.m]);
      if (s.mod) return ouvrir(id(s.mod));
      if (s.voir || s.lire) return lire(id(s.voir || s.lire));
      if (s.pdf || s.word) { const x = id(s.pdf || s.word); return telecharger(b, s.pdf ? 'pdf' : 'word', complet(x.donnees, x)); }
      if (s.cop) { const x = id(s.cop); if (await envoyer({...x.donnees, genre, message: '', titre: (x.donnees.titre + t(' (copie)', ' (copy)')).slice(0, 160)})) render(); }
      if (s.del && confirm(t('Supprimer ce document ? Il ne pourra pas être récupéré.', 'Delete this document? It cannot be recovered.')) && await envoyer({genre, op: 'supprimer', id: +s.del})) render(); });
  }
  async function telecharger(b, quoi, d) { const l = b.innerHTML; b.disabled = true; b.textContent = t('Préparation…', 'Preparing…');
    if (quoi === 'pdf' && SYXDoc.illisible(d)) alert(t('Une partie du texte utilise des lettres que le PDF ne sait pas afficher (arabe, par exemple). Elles n’y seront pas : prenez plutôt la version Word.', 'Part of the text uses letters the PDF cannot show (Arabic, for example). They will be missing: use the Word version instead.'));
    try { await SYXDoc[quoi](d); } catch (e) { alert(t('Le fichier n’a pas pu être préparé. Vérifiez votre connexion et réessayez.', 'The file could not be prepared. Check your connection and try again.')); } b.disabled = false; b.innerHTML = l; }
  function lire(x) {
    const d = complet(x.donnees, x), rep = x.par === 'fondateur' && ['propose', 'a_revoir'].includes(x.statut);
    const g = dialogue(`<header><b>${esc(d.titre)}</b><button class="btn line" data-p="pdf">PDF</button><button class="btn line" data-p="word">Word</button><button class="btn navy" data-x>${t('Fermer', 'Close')}</button></header><div class="cps"><canvas width="1050" data-cv="${x.id}"></canvas><div class="pge">${SYXDoc.html(d)}</div>
      ${rep ? `<form class="card pad" style="margin-top:14px"><h2 class="s">${t('Votre réponse', 'Your reply')}</h2><label class="f">${t('Un commentaire ou une question (facultatif si vous acceptez)', 'A comment or a question (optional if you accept)')}<textarea class="i" name="message" maxlength="3000"></textarea></label><div class="row-btn"><button class="btn gold" value="accepter">${t('J’accepte', 'I accept')}</button><button class="btn line" value="demander">${t('Demander un changement', 'Request a change')}</button></div></form>` : ''}</div>`, 'ldoc');
    dessine(g); g.querySelectorAll('[data-p]').forEach(b => b.onclick = () => telecharger(b, b.dataset.p, d));
    if (rep) g.querySelector('form').onsubmit = async e => { e.preventDefault(); if (await envoyer({genre: 'cahier', op: e.submitter ? e.submitter.value : 'accepter', id: x.id, message: e.target.message.value})) { g.close(); render(); } };
  }

  /* --- Rédaction --- */
  const iso = d => jourIso(d);
  const dates = k => { const n = maintenant(); if (k === 'mois') return [iso(new Date(n.getFullYear(), n.getMonth(), 1)), iso(new Date(n.getFullYear(), n.getMonth() + 1, 0))]; if (k === 'semaine') { const j = (n.getDay() + 6) % 7, a = new Date(n.getFullYear(), n.getMonth(), n.getDate() - j); return [iso(a), iso(new Date(a.getFullYear(), a.getMonth(), a.getDate() + 6))]; } return ['', '']; };
  function nouveau(genre, m, plus = {}) {
    const [debut, fin] = dates(m[8]), libre = m[0] === 'libre';
    ED = {genre, id: null, maj: null, sale: false, d: {modele: m[0], titre: libre ? '' : t(m[1], m[2]) + (m[8] === 'mois' ? ', ' + new Date(debut + 'T12:00:00').toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', {month: 'long', year: 'numeric'}) : ''), sous_titre: '', fonction: poste(), destinataire: t('Silas Badagué Yingmon, fondateur', 'Silas Badagué Yingmon, founder'), lieu: ME.compte.ville || '', date: iso(), debut, fin, confidentiel: false, sommaire: true, langue: lang, couverture: m[5], couleur: m[6], message: '', parties: partiesDe(m).map(p => ({t: t(p.fr, p.en), x: ''})), annexes: [], ...plus}};
    render(); scrollTo(0, 0);
  }
  const ouvrir = x => { ED = {genre: x.genre, id: x.id, maj: x.maj, sale: false, reponse: x.statut === 'a_revoir' ? x.reponse : '', d: JSON.parse(JSON.stringify(x.donnees))}; render(); scrollTo(0, 0); };
  const indice = (titre, i) => { const m = MOD[ED.genre].find(z => z[0] === ED.d.modele), L = m ? partiesDe(m) : [], p = L.find(z => z.fr === titre || z.en === titre) || (ED.d.modele === 'libre' && !i ? L[0] : null); return p ? t(p.ifr, p.ien) : ''; };
  const etat = s => { const e = $('#ed-e'); if (e) e.textContent = s; };
  const secours = on => { try { on ? localStorage.setItem('syx-bureau-secours', JSON.stringify({...ED, qui: ME.compte.email, le: Date.now()})) : localStorage.removeItem('syx-bureau-secours'); } catch (e) {} };
  let enCours = null;
  // Enregistrement tout seul, quelques secondes après la dernière frappe
  async function garder(op) {
    clearTimeout(minuteur); while (enCours) await enCours; const E = ED; if (!E || (!E.sale && !op)) return true;
    if (!E.d.titre.trim()) { etat(t('Donnez un titre pour enregistrer', 'Add a title to save')); if (op) $('[name=titre]').focus(); return false; }
    E.sale = false; etat(t('Enregistrement…', 'Saving…')); let fini; enCours = new Promise(ok => fini = ok);
    const r = await api('equipe/bureau', {...E.d, genre: E.genre, ...(E.id ? {id: E.id, maj: E.maj} : {}), ...(op ? {op} : {})}).catch(() => ({s: 0, j: {}})); enCours = null; fini();
    if (r.s === 200) { E.id = r.j.id; E.maj = r.j.maj; const x = id(E.id), st = op === 'envoyer' ? 'envoye' : x ? x.statut : 'brouillon', y = {...(x || {genre: E.genre, par: 'membre', cree_le: Date.now()}), id: E.id, maj: E.maj, statut: st, donnees: JSON.parse(JSON.stringify(E.d))}; B = [y, ...B.filter(z => z.id !== E.id)]; if (!E.sale) secours(false);
      etat(t('Enregistré à ', 'Saved at ') + new Date().toLocaleTimeString(lang === 'en' ? 'en-GB' : 'fr-FR', {hour: '2-digit', minute: '2-digit'})); return true; }
    E.sale = true; secours(true);
    if (r.j.erreur === 'conflit') { if (ED === E && confirm(t('Ce document a été modifié sur un autre appareil.\n\nOK : reprendre la version la plus récente.\nAnnuler : garder ce qui est écrit ici.', 'This document was changed on another device.\n\nOK: load the latest version.\nCancel: keep what is written here.'))) { await charger(); secours(false); ED = null; const x = id(E.id); if (x && modifiable(x)) ouvrir(x); else render(); return false; } E.maj = r.j.maj; return garder(op); }
    etat(r.s ? err(r.j) : t('Pas de connexion : gardé sur cet appareil', 'No connection: kept on this device')); if (op) alert(r.s ? err(r.j) : t('Pas de connexion. Réessayez dans un moment.', 'No connection. Try again in a moment.')); return false;
  }
  const touche = () => { if (!ED) return; ED.sale = true; etat(t('Modifications en cours…', 'Editing…')); clearTimeout(minuteur); minuteur = setTimeout(() => garder(), 2500); clearTimeout(touche.v); touche.v = setTimeout(vue, 350); };
  const vue = () => { const v = $('#ed-v'); if (!v || !ED) return; const d = complet(ED.d, {genre: ED.genre, par: 'membre'}); SYXDoc.apercu(v.querySelector('canvas'), d); v.querySelector('.pge').innerHTML = SYXDoc.html(d); document.querySelectorAll('.sty canvas').forEach(c => SYXDoc.apercu(c, {...d, couverture: c.dataset.k})); };
  const enTexte = a => [a.c.join(' | '), ...a.l.map(r => r.join(' | '))].join('\n');
  const enTableau = s => { const L = s.split('\n').map(l => l.trim()).filter(Boolean).map(l => l.replace(/^\||\|$/g, '').split(/\s*[|;\t]\s*/).slice(0, 8)); return {c: L[0] || [''], l: L.slice(1)}; };

  function editeur() {
    const {d, genre} = ED, R = genre === 'rapport', cons = ME.equipe.poste === 'consultant';
    const ch = (n, l, o = {}) => `<label class="f">${l}${o.aide ? `<small>${o.aide}</small>` : ''}<input class="i" name="${n}" type="${o.type || 'text'}" maxlength="${o.max || 160}" value="${esc(d[n] || '')}" ${o.requis ? 'required' : ''}></label>`;
    $('#pane').innerHTML = `<div class="edb"><button class="btn line" id="ed-r">${t('Fermer', 'Close')}</button><span class="et" id="ed-e" role="status">${ED.id ? t('Enregistré', 'Saved') : t('S’enregistre tout seul', 'Saves by itself')}</span><button class="btn line voir" id="ed-a">${ico('eye', 16)} ${t('Aperçu', 'Preview')}</button><button class="btn line" id="ed-p">PDF</button><button class="btn line" id="ed-w">Word</button><button class="btn gold" id="ed-s">${ico('send', 16)} ${t('Envoyer', 'Send')}</button></div>
    ${ED.reponse ? `<div class="repf"><b>${t('Le fondateur demande un complément', 'The founder asks for more')}</b><p>${esc(ED.reponse)}</p></div>` : ''}
    <div class="edg"><div><form id="ed-f" onsubmit="return false">
      <section class="card pad"><h2 class="s">${t('La couverture', 'The cover')}</h2>${ch('titre', t('Titre', 'Title'), {requis: 1})}${ch('sous_titre', t('Sous-titre (facultatif)', 'Subtitle (optional)'), {max: 200})}
        <div class="grid2">${ch('debut', t('Période, du', 'Period, from'), {type: 'date'})}${ch('fin', t('au', 'to'), {type: 'date'})}${ch('fonction', t('Votre fonction', 'Your role'), {max: 100})}${ch('destinataire', t('À l’attention de', 'For the attention of'), {max: 120})}${ch('lieu', t('Lieu', 'Place'), {max: 80})}${ch('date', t('Date du document', 'Document date'), {type: 'date'})}</div>
        <div class="f" style="margin-top:16px"><b class="sm">${t('Style de la couverture', 'Cover style')}</b><div class="sty">${Object.entries(SYXDoc.COUV).map(([k, l]) => `<button type="button" data-couv="${k}" aria-pressed="${k === d.couverture}"><canvas width="234" data-k="${k}"></canvas>${t(...l)}</button>`).join('')}</div>
        <div class="clr" role="group" aria-label="${t('Couleur', 'Colour')}">${Object.entries(SYXDoc.PAL).map(([k, p]) => `<button type="button" data-coul="${k}" aria-pressed="${k === d.couleur}" style="background:${p.f}" title="${t(...p.n)}" aria-label="${t(...p.n)}"></button>`).join('')}</div></div>
        <label class="chkl"><input type="checkbox" name="confidentiel" ${d.confidentiel ? 'checked' : ''}> <span>${t('Écrire « Confidentiel » sur le document', 'Mark the document “Confidential”')}</span></label><label class="chkl"><input type="checkbox" name="sommaire" ${d.sommaire !== false ? 'checked' : ''}> <span>${t('Ajouter un sommaire (à partir de quatre parties)', 'Add a table of contents (from four sections)')}</span></label></section>
      <div class="ch" style="margin:22px 0 12px"><div><h2 class="s">${t('Votre texte', 'Your text')}</h2><p class="sm muted">${t('Changez les titres, ajoutez ou retirez des parties. Une partie sans texte n’apparaît pas dans le document.', 'Change the headings, add or remove sections. A section without text does not appear in the document.')}</p></div></div>
      <div id="ed-parts"></div><button type="button" class="btn line" id="ed-plus">${ico('plus', 16)} ${t('Ajouter une partie', 'Add a section')}</button>
      <section class="card pad" style="margin-top:20px"><h2 class="s">${t('Tableaux joints', 'Attached tables')}</h2><p class="sm muted">${t('Ils prennent les informations de la période écrite sur la couverture. Vous pouvez aussi faire votre propre tableau.', 'They use the period written on the cover. You can also make your own table.')}</p>
        <div class="row-btn"><button type="button" class="btn line" data-an="taches">+ ${t('Mes tâches', 'My tasks')}</button>${cons ? `<button type="button" class="btn line" data-an="temps">+ ${t('Temps passé', 'Time spent')}</button><button type="button" class="btn line" data-an="missions">+ Missions</button><button type="button" class="btn line" data-an="recos">+ ${t('Recommandations', 'Recommendations')}</button>` : ''}<button type="button" class="btn line" data-an="libre">+ ${t('Tableau libre', 'Own table')}</button></div><div id="ed-ann"></div></section>
      <section class="card pad"><h2 class="s">${t('Votre message au fondateur', 'Your message to the founder')}</h2><p class="sm muted">${t('Un mot personnel, une question, un commentaire. Il accompagne l’envoi et n’est pas écrit dans le document.', 'A personal word, a question, a comment. It goes with the document but is not written in it.')}</p><textarea class="i" name="message" maxlength="3000" aria-label="${t('Votre message au fondateur', 'Your message to the founder')}">${esc(d.message || '')}</textarea></section></form></div>
      <aside class="edv" id="ed-v" aria-label="${t('Aperçu', 'Preview')}"><canvas width="760"></canvas><div class="pge"></div></aside></div>`;
    const parts = () => { $('#ed-parts').innerHTML = d.parties.map((p, i) => `<section class="card prt" data-i="${i}"><div class="ph"><input class="i" data-pt="1" maxlength="160" value="${esc(p.t)}" placeholder="${t('Titre de la partie', 'Section heading')}" aria-label="${t('Titre de la partie', 'Section heading')} ${i + 1}"><button type="button" class="btn line ic" data-a="up" ${i ? '' : 'disabled'} aria-label="${t('Monter', 'Move up')}">${ico('up', 16)}</button><button type="button" class="btn line ic" data-a="down" ${i < d.parties.length - 1 ? '' : 'disabled'} aria-label="${t('Descendre', 'Move down')}">${ico('down', 16)}</button><button type="button" class="btn red ic" data-a="del" aria-label="${t('Retirer la partie', 'Remove the section')}">${ico('trash', 16)}</button></div>
        ${indice(p.t, i) ? `<p class="ind">${esc(indice(p.t, i))}</p>` : ''}<div class="ptl"><button type="button" data-a="gras"><b>${t('Gras', 'Bold')}</b></button><button type="button" data-a="puce">${t('Liste', 'List')}</button><button type="button" data-a="num">${t('Liste numérotée', 'Numbered list')}</button></div><textarea class="i" data-px="1" maxlength="15000" aria-label="${t('Texte de la partie', 'Section text')} ${i + 1}">${esc(p.x)}</textarea></section>`).join(''); };
    const ann = () => { $('#ed-ann').innerHTML = d.annexes.map((a, i) => `<div class="sub" data-j="${i}" style="margin-top:12px"><div class="ph" style="display:flex;gap:8px"><input class="i" data-at="1" maxlength="160" value="${esc(a.t)}" aria-label="${t('Titre du tableau', 'Table title')}" style="margin:0;font-weight:700;background:var(--card)"><button type="button" class="btn red ic" data-ax="${i}" aria-label="${t('Retirer le tableau', 'Remove the table')}">${ico('trash', 16)}</button></div><p class="sm muted" style="margin:8px 0 4px">${a.l.length} ${a.l.length > 1 ? t('lignes', 'rows') : t('ligne', 'row')}. ${t('Une ligne par rang, les colonnes séparées par | . La première ligne donne les titres.', 'One row per line, columns separated by | . The first line holds the headings.')}</p><textarea class="i" data-av2="1" style="font-size:13px;background:var(--card)" aria-label="${t('Contenu du tableau', 'Table content')}">${esc(enTexte(a))}</textarea></div>`).join(''); };
    parts(); ann(); SYXDoc.polices().then(vue);
    const F = $('#ed-f');
    F.oninput = e => { const x = e.target; if (x.dataset.pt) d.parties[x.closest('[data-i]').dataset.i].t = x.value; else if (x.dataset.px) d.parties[x.closest('[data-i]').dataset.i].x = x.value; else if (x.dataset.at) d.annexes[x.closest('[data-j]').dataset.j].t = x.value; else if (x.dataset.av2) Object.assign(d.annexes[x.closest('[data-j]').dataset.j], enTableau(x.value)); else if (x.name) d[x.name] = x.type === 'checkbox' ? x.checked : x.value; else return; touche(); };
    F.onclick = async e => { const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
      if (s.couv || s.coul) { const k = s.couv ? 'couverture' : 'couleur', z = s.couv ? 'couv' : 'coul'; d[k] = s[z]; F.querySelectorAll(`[data-${z}]`).forEach(y => y.setAttribute('aria-pressed', y === b)); return touche(); }
      if (b.id === 'ed-plus') { d.parties.push({t: '', x: ''}); parts(); touche(); const L = F.querySelectorAll('[data-pt]'); L[L.length - 1].focus(); return; }
      if (s.ax) { d.annexes.splice(+s.ax, 1); ann(); return touche(); }
      if (s.an) { b.disabled = true; const a = await tableau(s.an, d.debut, d.fin); b.disabled = false; if (a && d.annexes.length < 8) { const i = d.annexes.findIndex(z => s.an !== 'libre' && z.t.split(' : ')[0] === a.t.split(' : ')[0]); if (i >= 0) d.annexes[i] = a; else d.annexes.push(a); ann(); touche(); } return; }
      if (s.a) { const c = b.closest('[data-i]'), i = +c.dataset.i, x = c.querySelector('textarea');
        if (s.a === 'del') { if (!d.parties[i].x.trim() || confirm(t('Retirer cette partie et son texte ?', 'Remove this section and its text?'))) { d.parties.splice(i, 1); parts(); touche(); } return; }
        if (s.a === 'up' || s.a === 'down') { const j = i + (s.a === 'up' ? -1 : 1); [d.parties[i], d.parties[j]] = [d.parties[j], d.parties[i]]; parts(); touche(); return; }
        const A = x.selectionStart, Z = x.selectionEnd, v = x.value; let r, p1, p2;
        if (s.a === 'gras') { const m = v.slice(A, Z) || t('texte', 'text'); r = v.slice(0, A) + '**' + m + '**' + v.slice(Z); p1 = A + 2; p2 = p1 + m.length; }
        else { const a0 = v.lastIndexOf('\n', A - 1) + 1; let z0 = v.indexOf('\n', Z); if (z0 < 0) z0 = v.length; let n = 0; const m = v.slice(a0, z0).split('\n').map(l => { const q = l.replace(/^\s*([-•*]|\d{1,2}[.)])\s+/, ''); return s.a === 'puce' ? '- ' + q : ++n + '. ' + q; }).join('\n'); r = v.slice(0, a0) + m + v.slice(z0); p1 = p2 = a0 + m.length; }
        x.value = d.parties[i].x = r; x.focus(); x.setSelectionRange(p1, p2); touche(); } };
    // Entrée continue la liste commencée, comme dans un traitement de texte
    F.onkeydown = e => { const x = e.target; if (e.key !== 'Enter' || e.shiftKey || !x.dataset.px) return; const A = x.selectionStart, a0 = x.value.lastIndexOf('\n', A - 1) + 1, l = x.value.slice(a0, A), m = l.match(/^(\s*)([-•*]|(\d{1,2})[.)])\s+(.*)$/); if (!m) return; e.preventDefault(); if (!m[4].trim()) x.setRangeText('', a0, A, 'end'); else x.setRangeText('\n' + (m[3] ? (+m[3] + 1) + '. ' : '- '), A, x.selectionEnd, 'end'); x.dispatchEvent(new Event('input', {bubbles: true})); };
    const doc = () => complet(d, {genre, par: 'membre'});
    $('#ed-r').onclick = async () => { const E = ED; if (E.sale && !await garder() && !confirm(t('Fermer sans enregistrer ?', 'Close without saving?'))) return; if (E.sale) secours(false); ED = null; await charger(); render(); };
    $('#ed-p').onclick = e => { garder(); telecharger(e.currentTarget, 'pdf', doc()); }; $('#ed-w').onclick = e => { garder(); telecharger(e.currentTarget, 'word', doc()); };
    $('#ed-a').onclick = () => { const g = dialogue(`<header><b>${esc(d.titre || t('Aperçu', 'Preview'))}</b><button class="btn navy" data-x>${t('Fermer', 'Close')}</button></header><div class="cps"><canvas width="1050" data-cv=""></canvas><div class="pge">${SYXDoc.html(doc())}</div></div>`, 'ldoc'); g.querySelector('canvas')._d = doc(); dessine(g); };
    $('#ed-s').onclick = async e => { const b = e.currentTarget; if (!d.parties.some(p => p.x.trim()) && !d.annexes.some(a => a.l.length)) return alert(err({erreur: 'vide'}));
      if (!confirm(t('Envoyer ce document au fondateur ?\n\nIl reçoit un e-mail. Vous ne pourrez plus le modifier, sauf s’il demande un complément.', 'Send this document to the founder?\n\nHe gets an e-mail. You can no longer edit it unless he asks for more.'))) return; b.disabled = true; if (await garder('envoyer')) { ED = null; await charger(); render(); scrollTo(0, 0); } else b.disabled = false; };
  }
  /* Les tableaux tirés du travail de la personne */
  async function tableau(k, a, z) {
    const deb = a || '0000-01-01', fin = z || '9999-12-31', dans = ms => { const j = iso(new Date(ms)); return j >= deb && j <= fin; };
    if (k === 'libre') return {t: t('Tableau', 'Table'), c: [t('Colonne 1', 'Column 1'), t('Colonne 2', 'Column 2'), t('Colonne 3', 'Column 3')], l: [['', '', '']]};
    if (k === 'taches') { const L = de('tache').filter(x => x.statut === 'faite' ? dans(x.maj) : dans(x.cree_le) || (x.donnees.echeance && x.donnees.echeance >= deb && x.donnees.echeance <= fin)); return {t: t('Mes tâches', 'My tasks'), c: [t('Tâche', 'Task'), t('Échéance', 'Due'), t('État', 'Status')], l: tri(L).sort((x, y) => (y.statut === 'faite') - (x.statut === 'faite')).map(x => [x.donnees.titre, x.donnees.echeance ? dShort(x.donnees.echeance) : '', x.statut === 'faite' ? t('Terminée', 'Done') : t(ST[x.statut][0], ST[x.statut][1])])}; }
    if (!PST || PST.poste !== 'consultant') { const r = await api('equipe/poste?tache=consultant'); if (r.s !== 200) { alert(err(r.j)); return null; } PST = r.j; TACHE = 'consultant'; }
    return cTableaux(deb, fin)[k];
  }
  async function rapportDuMois(m) {
    const [y, n] = m.split('-').map(Number), debut = m + '-01', fin = iso(new Date(y, n, 0)), annexes = (await Promise.all(['temps', 'missions', 'recos'].map(k => tableau(k, debut, fin)))).filter(a => a && a.l.length);
    TAB = 'rapports'; history.replaceState(null, '', '#rapports'); nouveau('rapport', MOD.rapport[0], {debut, fin, titre: t('Rapport du mois, ', 'Monthly report, ') + new Date(debut + 'T12:00:00').toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', {month: 'long', year: 'numeric'}), annexes});
  }

  /* ===== Tableau de bord et menu ===== */
  const compteurs = () => ({taches: ouvertes().length, rapports: de('rapport').filter(x => x.statut === 'a_revoir').length, cahier: de('cahier').filter(x => x.par === 'fondateur' ? x.statut === 'propose' : x.statut === 'a_revoir').length});
  const accueil = () => { if (!PRET) return ''; const T = tri(ouvertes()).slice(0, 3), D = B.filter(x => modifiable(x) && ['rapport', 'cahier'].includes(x.genre)).slice(0, 3), C = de('cahier').filter(x => x.par === 'fondateur' && x.statut === 'propose'), N = de('note').slice(0, 3), l = L => L.map(s => `<p>${s}</p>`).join('');
    return `<div class="bacc"><button type="button" data-go="taches"><h3>${ico('tasks')} ${t('Mes tâches', 'My tasks')}</h3>${l(T.map(x => esc(x.donnees.titre) + (x.donnees.echeance ? ` <span class="muted">· ${daysLeft(x.donnees.echeance) < 0 ? t('en retard', 'overdue') : inDays(daysLeft(x.donnees.echeance))}</span>` : ''))) || `<p class="muted">${t('Rien à faire pour le moment.', 'Nothing to do for now.')}</p>`}</button>
      <button type="button" data-go="${C.length ? 'cahier' : 'rapports'}"><h3>${ico('doc')} ${C.length ? t('À lire et à accepter', 'To read and accept') : t('Mes documents en cours', 'My current documents')}</h3>${l((C.length ? C : D).map(x => esc(x.donnees.titre))) || `<p class="muted">${t('Préparer un rapport', 'Prepare a report')}</p>`}</button>
      <button type="button" data-go="notes"><h3>${ico('note')} ${t('Mes notes', 'My notes')}</h3>${l(N.map(x => esc(x.donnees.titre || x.donnees.texte.slice(0, 80)))) || `<p class="muted">${t('Écrire une note', 'Write a note')}</p>`}</button></div>`; };
  addEventListener('beforeunload', e => { if (ED && ED.sale) { secours(true); e.preventDefault(); e.returnValue = ''; } });
  // Un document resté sur l'appareil faute de connexion : proposé à la prochaine ouverture
  const reprendre = () => { let s = null; try { s = JSON.parse(localStorage.getItem('syx-bureau-secours') || 'null'); } catch (e) {} if (!s || !s.d || s.qui !== ME.compte.email) return; const x = s.id && id(s.id); if (s.id && (!x || !modifiable(x))) return secours(false);
    if (confirm(t(`Votre document « ${s.d.titre || 'sans titre'} » n’avait pas pu être enregistré. Le reprendre ?`, `Your document “${s.d.titre || 'untitled'}” could not be saved. Resume it?`))) { ED = {genre: s.genre, id: s.id, maj: x ? x.maj : null, sale: true, d: s.d}; TAB = s.genre === 'cahier' ? 'cahier' : 'rapports'; setTimeout(() => garder(), 500); } else { ED = s; secours(false); ED = null; } };
  return {charger: async () => { await charger(); if (PRET) reprendre(); }, compteurs, accueil, taches, notes, documents, rapportDuMois, tout: () => B.map(({genre, statut, donnees, cree_le}) => ({genre, statut, cree_le, ...donnees})),
    // Changement de rubrique : le document ouvert est enregistré, puis refermé
    quitter: () => { if (!ED) return; const E = ED, meme = TAB === (E.genre === 'cahier' ? 'cahier' : 'rapports'); garder().then(ok => { if (!ok || ED !== E) return; const ici = TAB === (E.genre === 'cahier' ? 'cahier' : 'rapports'); if (meme || !ici) { ED = null; if (ici) render(); } }); },
    fermer: async () => { await garder(); clearTimeout(minuteur); ED = null; B = []; PRET = false; }};
})();
