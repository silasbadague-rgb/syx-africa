/* Espace fondateur, « Membres et équipe » > « Rapports et tâches » : ce que l'équipe vous envoie (rapports, cahiers des charges)
   et ce que vous lui confiez (tâches, cahiers des charges). Chargé par admin/index.html, dont il utilise les outils (MEM, madmin, esc, dd…).
   Les documents sont dessinés par ../espace/document.js, le même moteur que dans l'espace des membres. */
'use strict';
const B_ST = {envoye: ['warn', 'à lire'], valide: ['ok', 'validé'], a_revoir: ['info', 'à compléter par la personne'], propose: ['info', 'en attente de sa réponse'], accepte: ['ok', 'accepté'], a_faire: ['', 'à faire'], en_cours: ['info', 'en cours'], faite: ['ok', 'terminée']};
let BVUE = 'lire';
const bTous = () => MEM.bureau || [];
const bMembres = () => (MEM.equipe || []).filter(x => x.poste || (x.taches || []).length);
const bureauAttente = () => bTous().filter(x => x.par === 'membre' && x.statut === 'envoye').length + bTous().filter(x => x.par === 'fondateur' && x.genre === 'cahier' && x.statut === 'a_revoir').length;
const bPill = x => { const p = x.par === 'fondateur' && x.genre === 'cahier' && x.statut === 'a_revoir' ? ['warn', 'un changement est demandé'] : B_ST[x.statut] || ['', x.statut]; return `<span class="pill ${p[0]}">${p[1]}</span>`; };
const bErr = j => ({champs: 'Il manque le titre.', 'pas-membre': 'Cette personne n\'a plus d\'accès à l\'espace de l\'équipe.', introuvable: 'Cet élément a changé entre-temps. Actualisez la page.'})[j.erreur] || 'Action impossible : ' + (j.detail || j.erreur || '');
const bAct = async (body, fin) => { const [s, j] = await madmin({quoi: 'bureau', ...body}); if (s !== 200) { alert(bErr(j)); return false; } if (fin) fin(j); await loadMem(true); return true; };
const bDlg = html => { const old = $('#dlg-u'); if (old) old.remove(); const d = document.createElement('dialog'); d.id = 'dlg-u'; d.className = 'card kdlg bdg'; d.innerHTML = html; document.body.append(d); d.showModal(); d.onclose = () => d.remove(); d.querySelectorAll('[data-x]').forEach(b => b.onclick = () => d.close()); return d; };

async function bLire(n) {
  const [s, j] = await madmin({quoi: 'bureau', op: 'lire', id: n}); if (s !== 200) return alert(bErr(j));
  const x = j.element, m = bTous().find(z => z.id === n) || {}, d = {...x.donnees, genre: x.genre, auteur: x.par === 'fondateur' ? 'Silas Badagué Yingmon' : fullName(m)};
  const g = bDlg(`<div class="bdh"><h3>${esc(d.titre)}</h3><button class="btn line" data-p="pdf">PDF</button><button class="btn line" data-p="word">Word</button><button class="btn line" data-x>Fermer</button></div><p class="meta">${x.par === 'fondateur' ? 'Pour' : 'De'} ${esc(fullName(m))} · ${dd(x.maj)} ${bPill(x)}</p>
    ${x.par === 'membre' && d.message ? `<div class="bms"><b>Son message</b>${esc(d.message)}</div>` : ''}${x.par === 'fondateur' && d.message ? `<div class="bms"><b>Sa réponse</b>${esc(d.message)}</div>` : ''}
    <div class="bpg"><canvas width="1000"></canvas><div class="bpp">${SYXDoc.html(d)}</div></div>
    ${x.reponse ? `<p class="ktx"><b>Votre réponse :</b> ${esc(x.reponse)}</p>` : ''}${x.par === 'membre' && x.statut === 'envoye' ? `<div class="dec bdc"><textarea id="b-r" rows="3" maxlength="3000" placeholder="Votre réponse (facultatif)" aria-label="Votre réponse"></textarea><button class="btn ok" data-d="valider">Valider</button><button class="btn line" data-d="reprendre">Demander un complément</button></div>` : ''}`);
  SYXDoc.polices().then(() => SYXDoc.apercu(g.querySelector('canvas'), d));
  g.onclick = async e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.p) { const l = b.textContent; b.disabled = true; b.textContent = 'Préparation…'; try { await SYXDoc[b.dataset.p](d); } catch (err) { alert('Le fichier n\'a pas pu être préparé. Vérifiez votre connexion.'); } b.disabled = false; b.textContent = l; }
    if (b.dataset.d) { b.disabled = true; if (!await bAct({op: 'decider', id: n, decision: b.dataset.d, message: $('#b-r').value}, () => g.close())) b.disabled = false; } };
}

const B_PARTIES = [['Mission', 'Ce que vous attendez de la personne, en deux ou trois phrases'], ['Objectifs', 'Un objectif par ligne, avec une date si possible'], ['Responsabilités', 'Une par ligne'], ['Livrables', 'Ce qui doit être remis, un par ligne'], ['Calendrier', 'Les étapes et leurs dates'], ['Moyens et accès', 'Les outils, les personnes à contacter'], ['Règles à respecter', 'Confidentialité, sources, validation avant publication']];
async function bSaisie(genre, n) {
  let d = {}; if (n) { const [s, j] = await madmin({quoi: 'bureau', op: 'lire', id: n}); if (s !== 200) return alert(bErr(j)); d = j.element.donnees; }
  const M = bMembres(), qui = n ? '' : `<label>Pour<select name="compte_id" required>${M.map(x => `<option value="${x.compte_id}">${esc(fullName(x) || x.email)}${x.poste ? ' · ' + esc(posteL(x.poste)) : ''}</option>`).join('')}</select></label>`;
  if (!n && !M.length) return alert('Aucun membre dans votre équipe pour le moment. Donnez d\'abord un accès dans « Équipe et accès ».');
  const parts = d.parties && d.parties.length ? d.parties.map(p => [p.t, '', p.x]) : B_PARTIES;
  const g = bDlg(`<form><h3>${genre === 'tache' ? 'Confier une tâche' : n ? 'Modifier le cahier des charges' : 'Préparer un cahier des charges'}</h3>${qui}<label>Titre<input name="titre" required maxlength="160" value="${esc(d.titre || (genre === 'cahier' ? 'Cahier des charges du poste' : ''))}"></label>
    ${genre === 'tache' ? `<label>Ce que vous attendez<textarea name="detail" rows="4" maxlength="4000">${esc(d.detail || '')}</textarea></label><label>Étapes, une par ligne (facultatif)<textarea name="etapes" rows="3">${esc((d.etapes || []).map(e => e.t).join('\n'))}</textarea></label><label>Pour le<input type="date" name="echeance" value="${esc(d.echeance || '')}"></label><label>Priorité<select name="priorite">${[['normale', 'Normale'], ['haute', 'Haute'], ['basse', 'Basse']].map(([k, l]) => `<option value="${k}" ${k === d.priorite ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`
      : `<div class="mf"><label>Du<input type="date" name="debut" value="${esc(d.debut || '')}"></label><label>Au<input type="date" name="fin" value="${esc(d.fin || '')}"></label><label>Couleur<select name="couleur">${Object.entries(SYXDoc.PAL).map(([k, p]) => `<option value="${k}" ${k === (d.couleur || 'terre') ? 'selected' : ''}>${p.n[0]}</option>`).join('')}</select></label></div>${parts.map(([l, aide, x]) => `<label data-part>${esc(l)}<textarea rows="3" maxlength="15000" data-t="${esc(l)}" placeholder="${esc(aide)}">${esc(x || '')}</textarea></label>`).join('')}<p class="sm muted">Une partie laissée vide n'apparaît pas. Commencez une ligne par un tiret pour faire une liste.</p>`}
    <div class="dec"><button class="btn gold">Envoyer</button><button type="button" class="btn line" data-x>Fermer</button></div></form>`);
  g.querySelector('form').onsubmit = async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)), b = g.querySelector('.btn.gold'), base = {genre, ...(n ? {id: n} : {compte_id: +f.compte_id}), titre: f.titre}; b.disabled = true;
    const anc = d.etapes || [], corps = genre === 'tache' ? {...base, detail: f.detail, echeance: f.echeance, priorite: f.priorite, etapes: f.etapes.split('\n').map(s => s.trim()).filter(Boolean).map(s => ({t: s, f: anc.some(a => a.t === s && a.f)}))}
      : {...d, ...base, message: '', modele: 'poste', debut: f.debut, fin: f.fin, couleur: f.couleur, couverture: 'motifs', fonction: 'Fondateur de SYX Africa', destinataire: n ? d.destinataire : fullName(M.find(x => x.compte_id === +f.compte_id) || {}), date: kIso(), sommaire: true, parties: [...g.querySelectorAll('[data-part] textarea')].filter(z => z.value.trim()).map(z => ({t: z.dataset.t, x: z.value}))};
    if (!await bAct(corps, () => g.close())) b.disabled = false; else toast('Envoyé. La personne est prévenue par e-mail.'); };
}

function mBureau() {
  const T = bTous(), lire = T.filter(x => (x.par === 'membre' && x.statut === 'envoye') || (x.par === 'fondateur' && x.genre === 'cahier' && x.statut === 'a_revoir'));
  const vues = [['lire', 'À lire', lire.length], ['docs', 'Tous les documents', 0], ['taches', 'Tâches confiées', 0]];
  const doc = x => `<div class="card mc"><div class="meta">${x.genre === 'rapport' ? 'Rapport' : 'Cahier des charges'} · ${esc(fullName(x))} · ${dd(x.maj)} ${bPill(x)}</div><h3>${esc(x.donnees.titre)}</h3>${x.donnees.message ? `<p class="ktx">${x.par === 'membre' ? 'Son message' : 'Sa réponse'} : ${esc(x.donnees.message)}</p>` : ''}<div class="dec"><button class="btn gold" data-bl="${x.id}">Ouvrir</button>${x.par === 'fondateur' ? `<button class="btn line" data-bm="cahier:${x.id}">Modifier</button><button class="btn no" data-br="${x.id}">Retirer</button>` : ''}</div></div>`;
  const tache = x => { const d = x.donnees, E = d.etapes || [], f = E.filter(e => e.f).length; return `<div class="card mc"><div class="meta">${esc(fullName(x))} ${bPill(x)}${d.echeance && x.statut !== 'faite' && d.echeance < kIso() ? ' <span class="pill bad">en retard</span>' : ''}</div><h3>${esc(d.titre)}</h3><div class="meta">${[d.echeance && 'pour le ' + kJour(d.echeance), E.length && `${f} étape${f > 1 ? 's' : ''} sur ${E.length}`].filter(Boolean).join(' · ')}</div>${kTxt(d.detail)}<div class="dec">${x.statut !== 'faite' ? `<button class="btn line" data-bm="tache:${x.id}">Modifier</button>` : ''}<button class="btn no" data-br="${x.id}">Retirer</button></div></div>`; };
  const vide = s => `<div class="card empty" style="padding:22px">${s}</div>`;
  $('#mpane').innerHTML = `<div class="dec" style="margin:0 0 16px"><button class="btn gold" data-bm="tache">+ Confier une tâche</button><button class="btn line" data-bm="cahier">+ Préparer un cahier des charges</button></div>
    <div class="kch" role="group" aria-label="Affichage">${vues.map(([k, l, n]) => `<button type="button" class="btn line ${k === BVUE ? 'on' : ''}" aria-pressed="${k === BVUE}" data-bv="${k}">${l}${n ? ` (${n})` : ''}</button>`).join('')}</div>
    ${BVUE === 'lire' ? lire.map(doc).join('') || vide('Rien à lire pour le moment.') : BVUE === 'docs' ? T.filter(x => x.genre !== 'tache').map(doc).join('') || vide('Aucun document pour le moment. Les rapports envoyés par votre équipe arrivent ici.') : T.filter(x => x.genre === 'tache').map(tache).join('') || vide('Vous n\'avez confié aucune tâche.')}
    <p class="muted sm" style="margin-top:14px">Les notes, les brouillons et les tâches personnelles de vos membres ne s'affichent pas ici.</p>`;
  $('#mpane').onsubmit = null;
  $('#mpane').onclick = e => { const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
    if (s.bv) { BVUE = s.bv; mBureau(); }
    if (s.bl) bLire(+s.bl);
    if (s.bm) { const [g, n] = s.bm.split(':'); bSaisie(g, n ? +n : 0); }
    if (s.br && confirm('Retirer cet élément ? Il disparaît aussi de l\'espace de la personne.')) bAct({op: 'supprimer', id: +s.br}); };
}
{ const c = document.createElement('style'); c.textContent = `.bdg{max-width:820px!important;width:calc(100% - 24px)}.bdh{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.bdh h3{margin-right:auto;min-width:0;overflow-wrap:anywhere}.bms{background:var(--gold-soft);color:#102653;border-radius:12px;padding:12px 16px;margin:12px 0;white-space:pre-wrap}.bms b{display:block}html.dark .bms{background:#2b220f;color:var(--ink)}
.bpg{max-width:640px;margin:16px auto}.bpg canvas{display:block;width:100%;border-radius:6px;box-shadow:0 4px 18px rgba(16,38,83,.22)}.bpp{background:#fff;border-radius:6px;box-shadow:0 4px 18px rgba(16,38,83,.22);padding:28px 30px;margin-top:14px}.bdc{position:sticky;bottom:-23px;background:var(--card);padding:12px 0}
.dx{font:14px/1.6 system-ui,sans-serif;color:#1b2438;overflow-wrap:anywhere}.dx h3{color:var(--dx);font:760 20px/1.25 var(--disp);margin:22px 0 8px}.dx h3:first-child{margin-top:0}.dx p{margin:0 0 9px}.dx .dl{display:flex;gap:9px;margin-bottom:5px}.dx .dl i{font-style:normal;font-weight:700;color:var(--dx)}.dx .dt{overflow-x:auto}.dx table{border-collapse:collapse;width:100%;font-size:12.5px}.dx th{overflow-wrap:normal;white-space:nowrap;background:var(--dx);color:#fff;text-align:left;padding:6px 8px}.dx td{border-bottom:1px solid #dfe4ec;padding:6px 8px;vertical-align:top}`; document.head.append(c); }
