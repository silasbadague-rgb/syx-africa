/* Espace fondateur, « Vie de l'équipe », « Guides des postes » : lire, corriger, et choisir à qui partager chaque guide.
   Les textes d'origine sont dans functions/api/equipe/_guides.js ; la mise en page est dans ../espace/guides.js. */
'use strict';
let GU = null, GU_CLE = 'bienvenue', GU_EDIT = false, GU_BROUILLON = null; // le texte en cours, gardé si « Actualiser » redessine la page
const guT = fr => fr;
const guApi = async body => { try { const r = await fetch('../api/admin/guides', {method: body ? 'POST' : 'GET', cache: 'no-store', headers: {'content-type': 'application/json', 'x-cle-admin': getKey()}, ...(body ? {body: JSON.stringify(body)} : {})}); return [r.status, await r.json().catch(() => ({}))]; } catch (e) { return [0, {}]; } };
const guRecoit = (g, x) => g.comptes.includes(x.compte_id) || g.postes.some(p => x.poste === p || (x.taches || []).includes(p));
async function guLire() { const [s, j] = await guApi(); if (s === 200) GU = j; return s === 200; }

async function mGuides() {
  const p = $('#mpane'); p.onclick = p.onsubmit = null;
  if (!GU) { p.innerHTML = '<div class="card empty" style="padding:22px">Chargement…</div>'; const ok = await guLire(); if (MTAB !== 'guides') return; if (!ok) { p.innerHTML = '<div class="card empty" style="padding:22px">Les guides ne répondent pas. Touchez « Actualiser ».</div>'; return; } }
  guDessine();
}
function guDessine() {
  const g = GU.guides.find(x => x.cle === GU_CLE), E = MEM.equipe || [], P = MEM.postes || {}, ont = E.filter(x => guRecoit(g, x));
  const n = x => E.filter(e => guRecoit(x, e)).length;
  $('#mpane').innerHTML = `<div class="gli" role="group" aria-label="Guides">${GU.guides.map(x => `<button type="button" class="card${x === g ? ' on' : ''}" aria-pressed="${x === g}" data-gu="${x.cle}"><b>${esc(x.titre)}</b><span>${n(x) ? `partagé avec ${plural(n(x), 'personne', 'personnes')}` : x.postes.length ? 'partagé, personne à ce poste' : 'pas encore partagé'}</span></button>`).join('')}</div>
    <form class="card mc" id="gu-p"><h3>Partager « ${esc(g.titre)} »</h3><p class="meta">${esc(g.pour)}</p>
      <h4 class="eqh">Avec un poste</h4><p class="meta">Toute personne qui a ce poste le reçoit, y compris celles que vous ajouterez plus tard.</p>
      <div class="rubs">${Object.entries(P).map(([k, x]) => `<label><input type="checkbox" name="poste" value="${k}" ${g.postes.includes(k) ? 'checked' : ''}> ${esc(x.label)}</label>`).join('')}</div>
      ${E.length ? `<h4 class="eqh">Ou avec une personne</h4><div class="rubs">${E.map(x => `<label><input type="checkbox" name="compte" value="${x.compte_id}" ${g.comptes.includes(x.compte_id) ? 'checked' : ''}> ${esc(fullName(x) || x.email)}</label>`).join('')}</div>` : '<p class="meta">Personne n\'est encore dans l\'équipe. Vous pouvez déjà choisir les postes, ou copier le texte du guide pour l\'envoyer par WhatsApp.</p>'}
      ${GU.email ? '<p><label class="sm"><input type="checkbox" name="prevenir"> Prévenir par e-mail les personnes qui le reçoivent pour la première fois</label></p>' : ''}
      <p class="meta">${ont.length ? `Aujourd'hui, le lisent dans leur espace : ${ont.map(x => esc(fullName(x) || x.email)).join(', ')}.` : 'Aujourd\'hui, personne ne le voit.'}</p>
      <div class="dec"><button class="btn gold">Enregistrer le partage</button><button type="button" class="btn line" data-gt>Copier le texte du guide</button></div></form>
    <div class="card mc"><div class="guh"><h3>${esc(g.titre)}</h3>${g.change ? '<span class="pill info">modifié par vous</span>' : ''}<button type="button" class="btn line" data-ge>${GU_EDIT ? 'Annuler' : 'Modifier le texte'}</button></div>
      ${GU_EDIT ? `<form id="gu-e"><p class="meta">Une ligne qui commence par ## est un titre, et par - une puce. Un lien s'écrit [mot](https://adresse). Un texte à copier va entre une ligne &gt;&gt;&gt; et une ligne &lt;&lt;&lt;.</p><textarea name="texte" aria-label="Texte du guide" maxlength="30000" required>${esc(GU_BROUILLON ?? g.texte)}</textarea><div class="dec"><button class="btn gold">Enregistrer le texte</button>${g.change ? '<button type="button" class="btn line" data-go>Remettre le texte d\'origine</button>' : ''}</div></form>` : SYXGuides.html(g.texte, esc, guT)}</div>`;
  const envoi = async (b, body, ok) => { b.disabled = true; const [s, j] = await guApi({...body, guide: g.cle}); b.disabled = false; if (s !== 200) { alert('Rien n\'a été enregistré. Vérifiez votre connexion, puis réessayez.'); return; } GU_EDIT = false; GU_BROUILLON = null; toast(ok(j)); await guLire(); if (MTAB === 'guides') guDessine(); };
  const quitter = () => { if (GU_BROUILLON !== null && GU_BROUILLON !== g.texte && !confirm('Votre texte n\'est pas enregistré. L\'abandonner ?')) return false; GU_BROUILLON = null; return true; };
  $('#gu-p').onsubmit = e => { e.preventDefault(); if (!quitter()) return; const f = e.target, v = q => [...f.querySelectorAll(`[name=${q}]:checked`)].map(x => x.value);
    envoi(e.submitter || f.querySelector('.btn.gold'), {quoi: 'partager', postes: v('poste'), comptes: v('compte').map(Number), prevenir: !!v('prevenir').length}, j => `Partage enregistré : ${plural(j.personnes, 'personne', 'personnes')}${j.envois ? `, ${plural(j.envois, 'e-mail envoyé', 'e-mails envoyés')}` : ''}`); };
  if ($('#gu-e')) $('#gu-e').oninput = e => { GU_BROUILLON = e.target.value; };
  if ($('#gu-e')) $('#gu-e').onsubmit = e => { e.preventDefault(); envoi(e.target.querySelector('.btn.gold'), {quoi: 'texte', texte: e.target.texte.value}, () => 'Guide enregistré'); };
  $('#mpane').onclick = e => { if (SYXGuides.copier(e, guT)) return; const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.gu) { if (!quitter()) return; GU_CLE = b.dataset.gu; GU_EDIT = false; guDessine(); if (innerWidth < 861) $('#gu-p').scrollIntoView(); }
    if ('ge' in b.dataset) { if (!quitter()) return; GU_EDIT = !GU_EDIT; guDessine(); }
    if ('gt' in b.dataset) SYXGuides.versPresse(`*${g.titre}*\n\n${SYXGuides.brut(g.texte)}`, b, guT);
    if ('go' in b.dataset && confirm('Remettre le texte d\'origine ? Vos changements seront perdus.')) envoi(b, {quoi: 'texte', texte: ''}, () => 'Texte d\'origine remis'); };
}
{ const c = document.createElement('style'); c.textContent = `.gli{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;margin-bottom:14px}.gli button{font:inherit;color:inherit;text-align:left;padding:12px 14px;cursor:pointer}.gli button.on{border-color:var(--blue);background:var(--blue-soft)}html.dark .gli button.on{background:#18243d}.gli b,.gli span{display:block}.gli span{font-size:13px;color:var(--soft)}
.guh{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px}.guh h3{margin:0 auto 0 0}#gu-p{scroll-margin-top:150px}#gu-e textarea{width:100%;min-height:60vh;font:inherit;font-size:15px;line-height:1.5;color:inherit;background:var(--tint);border:1px solid var(--rule);border-radius:12px;padding:12px}
@media (max-width:640px){.gli{grid-template-columns:repeat(2,minmax(0,1fr))}}`; document.head.append(c); }
