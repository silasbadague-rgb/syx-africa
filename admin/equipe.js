/* Espace fondateur, rubrique « Vie de l'équipe » : le même code que dans l'espace des membres
   (../espace/commun.js), avec la clé du fondateur. Il publie, modère, choisit qui participe et confie l'animation. */
'use strict';
let ACOM = null, ECRIRE = null;
const acom = () => ACOM || (ACOM = SYXCommun({t: fr => fr, esc, fondateur: true, poste: posteL, api: async b => { const [s, j] = await madmin({...b, quoi: 'fil'}); return {s, j}; },
  fichier: (id, n, corps) => fetch(`../api/admin/fichier?id=${id}&n=${n}`, {headers: {'x-cle-admin': getKey(), ...(corps === undefined ? {} : {'content-type': 'text/plain'})}, ...(corps === undefined ? {} : {method: 'POST', body: corps})}),
  photo: async image => { const [s, j] = await madmin({quoi: 'photo', image}); if (s !== 200) return null; MEM.vie = {...MEM.vie, photo: j.photo}; return j; }, maPhoto: () => (MEM.vie || {}).photo,
  oterPhotoDe: id => madmin({quoi: 'photo', compte_id: id}), ecrireA: id => { ECRIRE = id; location.hash = '#discussions/messages'; },
  courrier: n => navCntSet('messages', n), engVus: () => navCntSet('engagements', 0),
  lu: g => { const x = (MEM.fil || {})[g]; if (x) x.nouveaux = 0; navCntSet('discussions', filAttente()); }}));
const filDe = g => (MEM.fil || {})[g] || {};
const filAttente = () => ['equipe', 'ambassadeurs'].reduce((n, g) => n + (filDe(g).nouveaux || 0) + (filDe(g).signales || 0), 0);
function mDiscussions() {
  $('#mpane').onclick = $('#mpane').onsubmit = null; $('#mpane').innerHTML = '<div id="acm"></div>';
  acom().discussions($('#acm'), ['equipe', 'ambassadeurs'].map(cle => ({cle, anime: true, nouveaux: filDe(cle).nouveaux || 0})));
}
function mVie(quoi) {
  $('#mpane').onclick = $('#mpane').onsubmit = null; $('#mpane').innerHTML = '<div id="acm"></div>';
  if (quoi === 'messages') { const q = ECRIRE; ECRIRE = null; return acom().messages($('#acm'), q); }
  acom()[quoi]($('#acm'));
}
