/* Espace fondateur, « Membres et équipe » > « Consultants » : les places, puis le travail de chaque consultant.
   Chargé par admin/index.html, dont il utilise les outils (MEM, act, esc, dd…). Les décisions passent par /api/admin/action (quoi : consultant). */
'use strict';
const K_ST = {
  mission: {proposee: ['warn', 'proposée, à décider'], a_faire: ['info', 'à commencer'], en_cours: ['info', 'en cours'], a_reprendre: ['warn', 'à compléter'], remise: ['warn', 'remise, à valider'], validee: ['ok', 'validée'], annulee: ['', 'arrêtée']},
  reco: {envoyee: ['warn', 'à lire'], discussion: ['info', 'à discuter'], acceptee: ['info', 'acceptée'], refusee: ['', 'non retenue'], faite: ['ok', 'mise en place']},
  rdv: {propose: ['warn', 'à confirmer'], confirme: ['ok', 'confirmé'], annule: ['', 'annulé']}
};
const K_TYPE = {recommandation: 'Recommandation', risque: 'Risque à surveiller', idee: 'Idée'};
const K_DOM = {strategie: 'Stratégie', contenus: 'Contenus', site: 'Site et utilisation', partenariats: 'Partenariats', communication: 'Communication', organisation: 'Organisation de l\'équipe', autre: 'Autre'};
let KSEL = null, KVUE = 'decider';
const kTous = () => MEM.consultants || [];
const kPlaces = () => (MEM.equipe || []).filter(x => x.poste === 'consultant');
/* Ce qui attend le fondateur : mission proposée ou remise, recommandation non lue, rendez-vous à confirmer, message non lu */
const kAttend = x => (x.genre === 'mission' && ['proposee', 'remise'].includes(x.statut)) || (x.genre === 'reco' && x.statut === 'envoyee') || (x.genre === 'rdv' && x.par === 'consultant' && x.statut === 'propose' && x.donnees.debut > Date.now()) || (x.genre === 'msg' && x.par === 'consultant' && x.statut === 'nouveau');
const consultantsAttente = () => { const ids = kPlaces().map(x => x.compte_id); return kTous().filter(x => ids.includes(x.compte_id) && kAttend(x)).length; };
const kH = min => Math.floor(min / 60) + ' h' + (min % 60 ? ' ' + String(min % 60).padStart(2, '0') : '');
const kQuand = ms => new Date(ms).toLocaleString('fr-FR', {weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
const kJour = s => s ? dd(new Date(s + 'T12:00:00').getTime()) : '';
const kPill = (g, s) => { const p = K_ST[g][s] || ['', s]; return `<span class="pill ${p[0]}">${p[1]}</span>`; };
const kTxt = s => s ? `<p class="ktx">${esc(s)}</p>` : '';
const kLien = (u, l = 'Ouvrir le document') => /^https?:\/\//i.test(u || '') ? `<a class="btn line" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${l}</a>` : '';
const kLiv = d => String(d.livrables || '').split('\n').map(s => s.replace(/^[-•*\s]+/, '').trim()).filter(Boolean);
const K_INVIT = () => `Bonjour,\n\nJe vous propose de rejoindre SYX Africa comme consultant.\n\n1. Créez votre compte ici : ${location.origin}/espace/\n2. Envoyez-moi l'adresse e-mail utilisée.\n3. Je vous ouvre votre espace de travail.\n\nMerci !`;
const kErr = j => ({lien: 'Le lien doit commencer par https://', champs: 'Remplissez les champs obligatoires.', commencee: 'Cette mission a déjà commencé : utilisez « Arrêter la mission ».', 'compte-inconnu': 'Aucun compte avec cet e-mail. La personne doit d\'abord créer son compte : envoyez-lui l\'invitation.', introuvable: 'Cet élément a changé entre-temps. Actualisez la page.'})[j.erreur] || 'Action impossible : ' + (j.detail || j.erreur || '');
const kAct = async (body, fin) => { const [s, j] = await madmin(body); if (s !== 200) { alert(kErr(j)); return false; } if (fin) fin(); if (window.SYXVert) SYXVert.fait(); await loadMem(true); return true; };

function kSaisie(titre, champs, val, envoyer) {
  const old = $('#dlg-k'); if (old) old.remove();
  const d = document.createElement('dialog'); d.id = 'dlg-k'; d.className = 'card kdlg'; d.setAttribute('aria-labelledby', 'dlg-k-t');
  d.innerHTML = `<form><h3 id="dlg-k-t">${esc(titre)}</h3>${champs.map(([n, l, g, o = {}]) => { const v = val[n] ?? '', rq = o.requis ? 'required' : ''; return `<label>${esc(l)}${g === 'texte' ? `<textarea name="${n}" rows="${o.rows || 3}" maxlength="${o.max || 3000}" ${rq}>${esc(v)}</textarea>` : g === 'choix' ? `<select name="${n}">${o.opts.map(([k, x]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${x}</option>`).join('')}</select>` : `<input name="${n}" type="${g}" value="${esc(v)}" ${o.max ? `maxlength="${o.max}"` : ''} ${o.attr || ''} ${rq}>`}</label>`; }).join('')}
    <div class="dec"><button class="btn gold">Envoyer</button><button type="button" class="btn line" data-x>Fermer</button></div></form>`;
  document.body.append(d); d.showModal(); d.querySelector('[data-x]').onclick = () => d.close(); d.onclose = () => d.remove();
  d.querySelector('form').onsubmit = async e => { e.preventDefault(); const b = d.querySelector('.btn.gold'); b.disabled = true; if (!await kAct({quoi: 'consultant', compte_id: KSEL, ...envoyer(Object.fromEntries(new FormData(e.target)))}, () => d.close())) b.disabled = false; };
}
const K_SAISIE = {
  mission: x => kSaisie(x ? 'Modifier la mission' : 'Confier une mission', [['titre', 'Titre de la mission', 'text', {requis: 1, max: 160}], ['mandat', 'Objectif et contexte : ce que vous attendez', 'texte', {rows: 5, max: 4000}], ['livrables', 'Livrables, un par ligne (rapport, liste, présentation…)', 'texte', {max: 2000}],
    ['debut', 'Début', 'date'], ['echeance', 'À remettre le', 'date'], ['jours', 'Jours de travail prévus', 'number', {attr: 'min="1" max="366"'}], ['priorite', 'Priorité', 'choix', {opts: [['normale', 'Normale'], ['haute', 'Haute'], ['basse', 'Basse']]}]], x ? x.donnees : {}, f => ({genre: 'mission', ...(x ? {id: x.id} : {}), ...f})),
  rdv: x => kSaisie(x ? 'Changer le rendez-vous' : 'Proposer un rendez-vous', [['titre', 'Sujet', 'text', {requis: 1, max: 160}], ['quand', 'Date et heure, chez vous', 'datetime-local', {requis: 1}], ['duree', 'Durée en minutes', 'number', {attr: 'min="10" max="600"'}], ['lien', 'Lien de la visio (facultatif)', 'url', {max: 500}], ['note', 'Points à aborder', 'texte', {max: 1000}]],
    x ? {...x.donnees, quand: new Date(x.donnees.debut - new Date(x.donnees.debut).getTimezoneOffset() * 6e4).toISOString().slice(0, 16)} : {duree: 30}, f => ({genre: 'rdv', ...(x ? {id: x.id} : {}), titre: f.titre, debut: new Date(f.quand).getTime(), duree: f.duree, lien: f.lien, note: f.note})),
  doc: () => kSaisie('Partager un document', [['titre', 'Nom du document', 'text', {requis: 1, max: 160}], ['lien', 'Lien (Google Drive, site…)', 'url', {requis: 1, max: 500}], ['note', 'À quoi il sert', 'text', {max: 300}]], {}, f => ({genre: 'doc', ...f}))
};
const kDec = (x, L) => `<div class="dec"><textarea placeholder="Votre réponse (facultatif)" data-kmsg="${x.id}" aria-label="Votre réponse"></textarea>${L.map(([k, l, c]) => `<button class="btn ${c}" data-kd="${k}:${x.id}">${l}</button>`).join('')}</div>`;
const kRep = x => x.reponse ? `<p class="ktx"><b>Votre réponse :</b> ${esc(x.reponse)}</p>` : '';
const K_CARTE = {
  mission: (x, actif) => { const d = x.donnees, L = kLiv(d), F = (d.faits || []).filter(i => i < L.length), T = kTous().filter(z => z.genre === 'temps' && z.donnees.mission === x.id).reduce((s, z) => s + z.donnees.minutes, 0), cours = ['a_faire', 'en_cours', 'a_reprendre'].includes(x.statut);
    return `<div class="card mc"><div class="meta">Mission ${kPill('mission', x.statut)}${cours && d.echeance && d.echeance < kIso() ? ' <span class="pill bad">en retard</span>' : ''}</div><h3>${esc(d.titre)}</h3><div class="meta">${[d.debut && 'du ' + kJour(d.debut), d.echeance && 'à remettre le ' + kJour(d.echeance), d.jours && d.jours + ' jours prévus', T && kH(T) + ' notées'].filter(Boolean).join(' · ')}</div>${kTxt(d.mandat)}
      ${L.length ? `<ul class="klv">${L.map((l, i) => `<li class="${F.includes(i) ? 'ok' : ''}">${esc(l)}</li>`).join('')}</ul>` : ''}${d.rapport ? `<details ${x.statut === 'remise' ? 'open' : ''}><summary><b>Le rapport remis${d.remis_le ? ' le ' + dd(d.remis_le) : ''}</b></summary>${kTxt(d.rapport)}${kLien(d.lien)}</details>` : ''}${kRep(x)}
      ${!actif ? '' : x.statut === 'proposee' ? kDec(x, [['accepter', 'Accepter', 'ok'], ['refuser', 'Refuser', 'no']]) : x.statut === 'remise' ? kDec(x, [['valider', 'Valider le travail', 'ok'], ['reprendre', 'Demander un complément', 'line']]) : cours ? `<div class="dec"><button class="btn line" data-kf="mission:${x.id}">Modifier</button><button class="btn no" data-kd="annuler:${x.id}">Arrêter la mission</button></div>` : ''}</div>`; },
  reco: (x, actif) => { const d = x.donnees; return `<div class="card mc"><div class="meta">${K_TYPE[d.type] || ''} · ${K_DOM[d.domaine] || ''} ${kPill('reco', x.statut)}</div><h3>${esc(d.titre)}</h3><div class="meta">${dd(x.cree_le)} · effet ${esc(d.impact)} · effort ${esc(d.effort)}</div>${d.constat ? '<b class="sm">Constat</b>' + kTxt(d.constat) : ''}<b class="sm">Proposition</b>${kTxt(d.proposition)}${kLien(d.lien, 'Ouvrir le lien')}${kRep(x)}
      ${!actif ? '' : x.statut === 'envoyee' ? kDec(x, [['accepter', 'Accepter', 'ok'], ['discuter', 'En discuter', 'line'], ['refuser', 'Ne pas retenir', 'no']]) : x.statut === 'discussion' ? kDec(x, [['accepter', 'Accepter', 'ok'], ['refuser', 'Ne pas retenir', 'no']]) : x.statut === 'acceptee' ? kDec(x, [['faite', 'C\'est mis en place', 'ok']]) : ''}</div>`; },
  rdv: (x, actif) => { const d = x.donnees, futur = d.debut > Date.now(); return `<div class="card mc"><div class="meta">Rendez-vous ${kPill('rdv', x.statut)}</div><h3>${esc(d.titre)}</h3><div class="meta">${esc(kQuand(d.debut))}, à votre heure · ${d.duree} min${x.par === 'fondateur' && x.statut === 'propose' ? ' · en attente de sa réponse' : ''}</div>${kTxt(d.note)}${kRep(x)}
      ${actif && futur && x.statut !== 'annule' ? (x.par === 'consultant' && x.statut === 'propose' ? kDec(x, [['confirmer', 'Confirmer', 'ok'], ['annuler', 'Décliner', 'no']]) : `<div class="dec">${kLien(d.lien, 'Rejoindre')}<button class="btn no" data-kd="annuler:${x.id}">Annuler</button></div>`) + `<div class="dec"><button class="btn line" data-kf="rdv:${x.id}">Changer l'heure ou le lien</button></div>` : ''}</div>`; }
};
const kIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const kVide = s => `<div class="card empty" style="padding:22px">${s}</div>`;

function mConsultants() {
  const max = MEM.max_consultants || 3, P = kPlaces(), A = kTous(), ids = P.map(x => x.compte_id);
  const anciens = [...new Map(A.filter(x => !ids.includes(x.compte_id)).map(x => [x.compte_id, x])).values()];
  if (KSEL == null || ![...ids, ...anciens.map(x => x.compte_id)].includes(KSEL)) KSEL = ids[0] ?? null;
  const de = id => A.filter(x => x.compte_id === id);
  const place = x => { const L = de(x.compte_id), n = L.filter(kAttend).length, m = L.filter(z => z.genre === 'temps' && z.donnees.jour.slice(0, 7) === kIso().slice(0, 7)).reduce((s, z) => s + z.donnees.minutes, 0);
    return `<div class="card mc kpl ${x.compte_id === KSEL ? 'on' : ''}"><div class="meta">Consultant depuis le ${dd(x.ajoute_le)}</div><h3>${esc(fullName(x) || x.email)}</h3><div class="meta">${esc(x.email)}</div>
      <p class="sm">Missions en cours : ${L.filter(z => z.genre === 'mission' && ['a_faire', 'en_cours', 'a_reprendre', 'remise'].includes(z.statut)).length} · Recommandations : ${L.filter(z => z.genre === 'reco').length} · ${kH(m)} ce mois-ci${L.some(z => z.genre === 'charte') ? ' · règles acceptées' : ''}</p>
      <div class="dec"><button class="btn gold" data-ks="${x.compte_id}">Voir son travail${n ? ` (${n})` : ''}</button><button class="btn no" data-kx="${x.compte_id}">Retirer l'accès</button></div></div>`; };
  const libre = i => `<form class="card mc kpl vide" data-kl><div class="meta">Place ${i + 1} sur ${max}</div><h3>Place libre</h3><p class="sm">La personne crée d'abord son compte, puis vous entrez son e-mail ici.</p>
      <div class="mf"><input type="email" required placeholder="E-mail de la personne" aria-label="E-mail de la personne"></div><div class="dec"><button class="btn gold">Donner le poste</button><button type="button" class="btn line" data-ki>Copier l'invitation</button></div></form>`;
  const L = KSEL == null ? [] : de(KSEL), actif = ids.includes(KSEL), g = k => L.filter(x => x.genre === k), att = L.filter(kAttend), nm = g('msg').filter(x => x.par === 'consultant' && x.statut === 'nouveau').length;
  const vues = [['decider', 'À décider', att.filter(x => x.genre !== 'msg').length], ['mission', 'Missions', 0], ['reco', 'Recommandations', 0], ['rdv', 'Rendez-vous', 0], ['msg', 'Messages', nm], ['temps', 'Temps', 0], ['doc', 'Documents', 0]];
  const cartes = X => X.map(x => K_CARTE[x.genre](x, actif)).join('');
  const T = g('temps').sort((a, b) => b.donnees.jour.localeCompare(a.donnees.jour)), titreM = id => { const m = g('mission').find(x => x.id === id); return m ? m.donnees.titre : ''; };
  const corps = () => ({
    decider: () => cartes(att.filter(x => x.genre !== 'msg')) || kVide('Rien n\'attend votre décision.'),
    mission: () => (actif ? '<p><button class="btn gold" data-kf="mission">+ Confier une mission</button></p>' : '') + (cartes(g('mission')) || kVide('Aucune mission.')),
    reco: () => cartes(g('reco')) || kVide('Aucune recommandation reçue.'),
    rdv: () => (actif ? '<p><button class="btn gold" data-kf="rdv">+ Proposer un rendez-vous</button></p>' : '') + (cartes(g('rdv').sort((a, b) => b.donnees.debut - a.donnees.debut)) || kVide('Aucun rendez-vous.')),
    msg: () => `<div class="card mc"><div class="kfil">${g('msg').reverse().map(x => `<div class="${x.par === 'fondateur' ? 'moi' : ''}"><span class="muted sm">${x.par === 'fondateur' ? 'Vous' : esc(x.prenom || '')} · ${esc(kQuand(x.cree_le))}${x.par === 'fondateur' && x.statut === 'lu' ? ' · lu' : ''}</span>${kTxt(x.donnees.texte)}</div>`).join('') || '<p class="muted">Aucun message.</p>'}</div>${actif ? '<form id="k-msg" class="dec"><textarea name="texte" required maxlength="3000" rows="3" placeholder="Votre message" aria-label="Votre message"></textarea><button class="btn gold">Envoyer</button></form>' : ''}</div>`,
    temps: () => T.length ? `<div class="card" style="padding:6px 10px"><div class="tw"><table class="mt"><tr><th>Jour</th><th>Durée</th><th>Activité</th><th>Mission</th></tr>${T.map(x => `<tr><td>${kJour(x.donnees.jour)}</td><td>${kH(x.donnees.minutes)}</td><td>${esc(x.donnees.activite)}</td><td>${esc(titreM(x.donnees.mission))}</td></tr>`).join('')}</table></div></div>` : kVide('Aucun temps noté.'),
    doc: () => (actif ? '<p><button class="btn gold" data-kf="doc">+ Partager un document</button></p>' : '') + (g('doc').length ? `<div class="card" style="padding:6px 10px"><div class="tw"><table class="mt">${g('doc').map(x => `<tr><td><b>${esc(x.donnees.titre)}</b><br><span class="muted sm">${x.par === 'fondateur' ? 'de vous' : 'du consultant'} · ${dd(x.cree_le)}${x.donnees.note ? ' · ' + esc(x.donnees.note) : ''}</span></td><td class="eqb">${kLien(x.donnees.lien, 'Ouvrir')}${actif && x.par === 'fondateur' ? ` <button class="btn no" data-kr="${x.id}">Retirer</button>` : ''}</td></tr>`).join('')}</table></div></div>` : kVide('Aucun document partagé.'))
  })[KVUE]();
  const qui = P.find(x => x.compte_id === KSEL) || anciens.find(x => x.compte_id === KSEL);
  $('#mpane').innerHTML = `<div class="kgr">${P.map(place).join('')}${Array.from({length: Math.max(0, max - P.length)}, (_, i) => libre(P.length + i)).join('')}</div>
    <p class="muted sm" style="margin:0 0 16px">Un consultant vous conseille. Il ne publie rien et ne voit ni vos revenus, ni vos membres, ni leurs coordonnées.</p>
    ${qui ? `<h2 class="kh">${esc(fullName(qui) || qui.email)}${actif ? '' : ' <span class="pill">accès retiré</span>'}</h2><div class="kch" role="group" aria-label="Son travail">${vues.map(([k, l, n]) => `<button type="button" class="btn line ${k === KVUE ? 'on' : ''}" aria-pressed="${k === KVUE}" data-kv="${k}">${l}${n ? ` (${n})` : ''}</button>`).join('')}</div>${corps()}` : ''}
    ${anciens.length ? `<p class="sm muted" style="margin-top:18px">Anciens consultants : ${anciens.map(x => `<button class="btn line" data-ks="${x.compte_id}">${esc(fullName(x))}</button>`).join(' ')}</p>` : ''}`;
  const fil = document.querySelector('.kfil'); if (fil) fil.scrollTop = fil.scrollHeight;
  if (KVUE === 'msg' && nm && actif) madmin({quoi: 'consultant', genre: 'msg', op: 'lu', compte_id: KSEL}).then(([s]) => { if (s === 200) { L.forEach(x => { if (x.genre === 'msg' && x.par === 'consultant') x.statut = 'lu'; }); navCntSet('consultants', consultantsAttente()); } });
  $('#mpane').onsubmit = async e => { e.preventDefault(); const b = e.target.querySelector('.btn.gold');
    if (e.target.id === 'k-msg') { b.disabled = true; if (!await kAct({quoi: 'consultant', genre: 'msg', compte_id: KSEL, texte: e.target.texte.value})) b.disabled = false; return; }
    if (e.target.matches('[data-kl]')) {
      const email = e.target.querySelector('input').value.trim(), deja = (MEM.equipe || []).find(x => x.email.toLowerCase() === email.toLowerCase());
      if (deja && !confirm(`${fullName(deja) || email} a déjà un accès${deja.poste && MEM.postes[deja.poste] ? ' : ' + MEM.postes[deja.poste].label : ''}. Le poste de consultant le remplace. Continuer ?`)) return;
      b.disabled = true; if (!await kAct({quoi: 'equipe', email, poste: 'consultant', role: 'contributeur', mode: 'validation', rubriques: [], taches: ['consultant']})) b.disabled = false; else toast('Poste donné. La personne est prévenue par e-mail.');
    } };
  $('#mpane').onclick = e => { const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
    if (s.ks) { KSEL = +s.ks; KVUE = 'decider'; mConsultants(); const t = document.querySelector('.kh'); if (t) t.scrollIntoView({block: 'start', behavior: 'smooth'}); }
    if (s.kv) { KVUE = s.kv; mConsultants(); }
    if (s.kf) { const [k, id] = s.kf.split(':'); K_SAISIE[k](id ? L.find(x => x.id === +id) : null); }
    if (s.kd) { const [decision, id] = s.kd.split(':'), m = document.querySelector(`[data-kmsg="${id}"]`); if (decision === 'annuler' && !confirm('Confirmer ? La personne est prévenue par e-mail.')) return; b.disabled = true; kAct({quoi: 'consultant', op: 'decider', id: +id, decision, message: m ? m.value : ''}).then(ok => { if (!ok) b.disabled = false; }); }
    if (s.kr && confirm('Retirer ce document ?')) kAct({quoi: 'consultant', op: 'supprimer', id: +s.kr});
    if (s.kx && confirm('Retirer l\'accès de ce consultant ?\n\nSa place se libère tout de suite. Son travail reste ici, dans « Anciens consultants ».')) kAct({quoi: 'equipe', decision: 'retirer', id: +s.kx});
    if ('ki' in s) navigator.clipboard.writeText(K_INVIT()).then(() => { b.textContent = 'Copié ✓'; setTimeout(() => b.textContent = 'Copier l\'invitation', 1500); }).catch(() => prompt('Copiez ce texte :', K_INVIT())); };
}
