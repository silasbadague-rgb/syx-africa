/* Espace fondateur, « Membres et équipe » > « Discussions » et « Vie de l'équipe » : le même code que dans l'espace des membres
   (../espace/commun.js), avec la clé du fondateur. Il publie, modère, choisit qui participe et confie l'animation. */
'use strict';
let ACOM = null, EVUE = 'calendrier';
const acom = () => ACOM || (ACOM = SYXCommun({t: fr => fr, esc, fondateur: true, poste: posteL, api: async b => { const [s, j] = await madmin({quoi: 'fil', ...b}); return {s, j}; },
  lu: g => { const x = (MEM.fil || {})[g]; if (x) x.nouveaux = 0; navCntSet('discussions', filAttente()); }}));
const filDe = g => (MEM.fil || {})[g] || {};
const filAttente = () => ['equipe', 'ambassadeurs'].reduce((n, g) => n + (filDe(g).nouveaux || 0) + (filDe(g).signales || 0), 0);
function mDiscussions() {
  $('#mpane').onclick = $('#mpane').onsubmit = null; $('#mpane').innerHTML = '<div id="acm"></div>';
  acom().discussions($('#acm'), ['equipe', 'ambassadeurs'].map(cle => ({cle, anime: true, nouveaux: filDe(cle).nouveaux || 0})));
}
function mVie() {
  $('#mpane').onsubmit = null; $('#mpane').innerHTML = `<div class="kch" role="group" aria-label="Affichage">${[['calendrier', 'Calendrier'], ['equipe', 'Annuaire, documents et engagement']].map(([k, l]) => `<button type="button" class="btn line ${k === EVUE ? 'on' : ''}" aria-pressed="${k === EVUE}" data-evu="${k}">${l}</button>`).join('')}</div><div id="acm"></div>`;
  $('#mpane').onclick = e => { const b = e.target.closest('[data-evu]'); if (b) { EVUE = b.dataset.evu; mVie(); } };
  acom()[EVUE]($('#acm'));
}
