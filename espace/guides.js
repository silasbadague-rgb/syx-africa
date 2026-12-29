/* Guides des postes : la lecture, commune à l'espace des membres (/espace) et à celui du fondateur (admin/guides.js).
   SYXGuides.html(texte, esc, t) met le texte en page ; SYXGuides.copier(e, t) gère les boutons « Copier ». */
window.SYXGuides = (() => {
  'use strict';
  // Un lien [mot](https://…) ; les autres adresses restent du texte, pour pouvoir être copiées telles quelles
  const ligne = (s, esc) => esc(s).replace(/« /g, '«\u00a0').replace(/ ([»:?!;])/g, '\u00a0$1').replace(/\[([^\]]+)\]\((https:\/\/[^\s)<]+)\)/g, (_, m, u) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${m}</a>`);
  function html(texte, esc, t) {
    const out = []; let puces = [], para = [], bloc = null;
    const vider = () => { if (para.length) out.push(`<p>${para.map(s => ligne(s, esc)).join('<br>')}</p>`); if (puces.length) out.push(`<ul>${puces.map(s => `<li>${ligne(s, esc)}</li>`).join('')}</ul>`); para = []; puces = []; };
    const fermer = () => { out.push(`<div class="gmo"><div><b>${esc(bloc.nom)}</b><button type="button" class="btn line" data-gc>${t('Copier', 'Copy')}</button></div><pre>${esc(bloc.L.join('\n').trim())}</pre></div>`); bloc = null; };
    String(texte).split('\n').forEach(l => {
      if (bloc) return l.trim() === '<<<' ? fermer() : bloc.L.push(l);
      if (l.startsWith('>>>')) { vider(); bloc = {nom: l.slice(3).trim() || t('À copier', 'To copy'), L: []}; }
      else if (l.startsWith('## ')) { vider(); out.push(`<h3>${esc(l.slice(3))}</h3>`); }
      else if (l.startsWith('- ')) { if (para.length) vider(); puces.push(l.slice(2)); }
      else if (!l.trim()) vider();
      else { if (puces.length) vider(); para.push(l); }
    });
    if (bloc) fermer(); vider();
    return `<div class="gtx">${out.join('')}</div>`;
  }
  // Le texte à coller dans WhatsApp ou un e-mail, sans les signes de mise en page
  const brut = texte => String(texte).replace(/^>>> ?(.*)$/gm, '$1 :').replace(/^<<<\n?/gm, '').replace(/^## (.*)$/gm, '*$1*').replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '$1 ($2)');
  const versPresse = (txt, b, t) => (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { const o = b.textContent; b.textContent = t('Copié ✓', 'Copied ✓'); setTimeout(() => b.textContent = o, 1500); }).catch(() => prompt(t('Copiez ce texte :', 'Copy this text:'), txt));
  const copier = (e, t) => { const b = e.target.closest('[data-gc]'); if (!b) return false; versPresse(b.closest('.gmo').querySelector('pre').textContent, b, t); return true; };

  /* Dans /espace : la liste des guides reçus, un seul ouvert à la fois */
  let ouvert = null;
  async function membre(el, {api, esc, t, erreur}) {
    el.innerHTML = `<div class="card pad empty">${t('Chargement…', 'Loading…')}</div>`;
    let r; try { r = await api('equipe/guides'); } catch (e) { r = {s: 0, j: {}}; }
    if (!el.isConnected) return;
    if (r.s !== 200) { el.innerHTML = `<div class="card pad empty">${erreur(r.j)}</div>`; return; }
    const G = r.j.guides;
    if (!G.length) { el.innerHTML = `<div class="card pad empty">${t('Aucun guide pour le moment.', 'No guide yet.')}</div>`; return; }
    if (!G.some(g => g.cle === ouvert)) ouvert = G[0].cle;
    const dessine = () => { const g = G.find(x => x.cle === ouvert);
      el.innerHTML = `${G.length > 1 ? `<div class="tch" role="group" aria-label="${t('Mes guides', 'My guides')}">${G.map(x => `<button type="button" class="${x === g ? 'on' : ''}" aria-pressed="${x === g}" data-g="${x.cle}">${esc(x.titre)}</button>`).join('')}</div>` : ''}<article class="card pad"><h2 class="s">${esc(g.titre)}</h2>${html(g.texte, esc, t)}</article>`; };
    el.onclick = e => { if (copier(e, t)) return; const b = e.target.closest('[data-g]'); if (b) { ouvert = b.dataset.g; dessine(); } };
    dessine();
  }
  const css = document.createElement('style');
  css.textContent = `.gtx{max-width:72ch;line-height:1.6;overflow-wrap:anywhere}.gtx h3{font-size:18px;margin:24px 0 6px}.gtx p{margin:0 0 10px}.gtx ul{margin:0 0 10px;padding-left:22px}.gtx li{margin:4px 0}.gtx a{color:var(--blue,#2457c5);text-decoration:underline}html.dark .gtx a,html.sombre .gtx a{color:#7eaaff}
.gmo{border:1px solid var(--rule);border-radius:14px;margin:10px 0;overflow:hidden}.gmo>div{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 8px 8px 14px;background:var(--tint)}.gmo pre{margin:0;padding:12px 14px;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:14.5px}`;
  document.head.append(css);
  return {html, brut, copier, versPresse, membre};
})();
