/* Espace fondateur SYX Africa : onglet « Citations et images ».
   1. Citations en image : chaque citation de l'accueil (data/citations.json) mise en page en image,
      aux formats des réseaux (carré, portrait, statut WhatsApp, paysage), à télécharger, partager ou copier.
      Rien n'est publié : l'image est fabriquée dans le navigateur.
   2. Images du site : chaque photo des pages, et les aperçus de partage. « Changer » recadre et allège la photo
      dans le navigateur, puis la publie (api/admin/images, qui met à jour data/images.json dans GitHub). */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const ico = id => `<svg class="i"><use href="#${id}"/></svg>`;
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };

/* Polices de l'image : Lora (italique) pour la citation, Archivo (déjà chargée) pour le reste */
const fl = document.createElement('link'); fl.rel = 'stylesheet';
fl.href = 'https://fonts.googleapis.com/css2?family=Lora:ital,wght@1,500;1,600&display=swap';
const flReady = new Promise(r => { fl.onload = fl.onerror = r; setTimeout(r, 3000); });
document.head.appendChild(fl);
const SERIF = '"Lora", Georgia, "Times New Roman", serif', SANS = '"Archivo", "Arial Narrow", system-ui, sans-serif';
const fontsReady = Promise.race([
  flReady.then(() => Promise.all(['italic 500 40px "Lora"', 'italic 600 40px "Lora"', '800 30px "Archivo"', '700 30px "Archivo"', '500 30px "Archivo"'].map(f => document.fonts.load(f).catch(() => {})))),
  new Promise(r => setTimeout(r, 5000))
]);

/* Styles propres à l'onglet */
const css = document.createElement('style');
css.textContent = `
.qx{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(300px,1fr);gap:18px;align-items:start}
.qx-prev{padding:18px;display:grid;place-items:center;background:repeating-conic-gradient(var(--tint) 0 25%,var(--card) 0 50%) 0 0/22px 22px;position:sticky;top:20px}
.qx-prev canvas{display:block;max-width:100%;max-height:72vh;width:auto;height:auto;border-radius:10px;box-shadow:0 18px 40px -18px rgba(16,38,83,.55)}
.qx-side{padding:18px;display:grid;gap:16px}
.qx-side .lb{display:block;font-size:12px;text-transform:uppercase;letter-spacing:.1em;font-weight:800;color:var(--soft);margin-bottom:7px}
.qx-side select,.qx-side input[type=text],.imx input[type=text],.imx input[type=password]{width:100%;font:inherit;font-size:14px;padding:9px 11px;border-radius:10px;border:1px solid var(--rule);background:var(--card);color:var(--ink)}
.qx-nav{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}
.qx-nav .btn{padding:7px 12px;font-size:13px}
.qx-f{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.qx-f button{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;align-items:center;text-align:left;padding:9px 11px;border-radius:12px;border:1px solid var(--rule);background:var(--card);color:var(--ink);cursor:pointer;font:inherit}
.qx-f button i{grid-row:span 2;display:block;border:2px solid currentColor;border-radius:3px;color:var(--soft)}
.qx-f button b{font-size:13.5px}.qx-f button small{font-size:11.5px;color:var(--soft)}
.qx-f button.on{border-color:var(--navy);box-shadow:inset 0 0 0 1px var(--navy);background:var(--blue-soft)}
.qx-f button.on i{color:var(--navy)}
html.dark .qx-f button.on{border-color:var(--gold);box-shadow:inset 0 0 0 1px var(--gold);background:#18243d}
.qx-th{display:flex;gap:10px;flex-wrap:wrap}
.qx-th button{display:flex;align-items:center;gap:8px;padding:6px 12px 6px 6px;border-radius:999px;border:1px solid var(--rule);background:var(--card);color:var(--ink);cursor:pointer;font:600 13px system-ui,sans-serif}
.qx-th button span{width:26px;height:26px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)}
.qx-th button.on{border-color:var(--navy);box-shadow:inset 0 0 0 1px var(--navy)}
html.dark .qx-th button.on{border-color:var(--gold);box-shadow:inset 0 0 0 1px var(--gold)}
.qx-row{display:flex;gap:14px;flex-wrap:wrap;align-items:center}
.qx-ck{display:flex;gap:8px;align-items:center;font-size:14px;cursor:pointer}
.qx-acts{display:flex;gap:8px;flex-wrap:wrap}
.qx-acts .btn.navy{background:var(--navy);color:#fff}
html.dark .qx-acts .btn.navy{background:var(--gold);color:var(--navy2)}
.qx-msg{min-height:20px;margin:0}
.qx-all{margin-top:16px;padding:0;overflow:hidden}
.qx-all summary{cursor:pointer;padding:14px 18px;font-weight:700;list-style:none;display:flex;justify-content:space-between;gap:10px;align-items:center}
.qx-all summary::-webkit-details-marker{display:none}
.qx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;padding:4px 18px 18px}
.qx-grid button{padding:0;border:2px solid transparent;border-radius:10px;background:none;cursor:pointer;overflow:hidden;line-height:0}
.qx-grid button.on{border-color:var(--gold)}
.qx-grid canvas{width:100%;height:auto;border-radius:8px}
.im-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px}
.im-c{overflow:hidden;display:flex;flex-direction:column}
.im-c .ph{position:relative;aspect-ratio:16/9;background:var(--tint)}
.im-c .ph img{width:100%;height:100%;object-fit:cover;display:block}
.im-c .ph .pill{position:absolute;left:10px;top:10px;box-shadow:0 2px 8px rgba(0,0,0,.15)}
.im-c .bd{padding:12px 14px 14px;display:flex;flex-direction:column;gap:4px;flex:1}
.im-c h3{font-size:16px}
.im-c .bd p{margin:0;font-size:13px;color:var(--soft)}
.im-c .ac{display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;padding-top:10px}
.im-c .ac .btn{padding:7px 11px;font-size:13px}
.im-h{font-size:13px;text-transform:uppercase;letter-spacing:.1em;font-weight:800;color:var(--soft);margin:22px 0 10px}
.imx{border:0;border-radius:18px;padding:0;width:min(860px,94vw);max-height:94vh;background:var(--card);color:var(--ink);box-shadow:0 30px 80px -20px rgba(0,0,0,.5)}
.imx::backdrop{background:rgba(10,26,61,.6)}
.imx .hd{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:16px 20px;border-bottom:1px solid var(--rule)}
.imx .hd h3{font-size:19px}
.imx .bdy{padding:16px 20px;display:grid;gap:14px}
.imx .crop{position:relative;border-radius:12px;overflow:hidden;background:#111;touch-action:none;cursor:grab;line-height:0}
.imx .crop:active{cursor:grabbing}
.imx .crop canvas{width:100%;height:auto}
.imx .crop .g{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,transparent calc(33.33% - .5px),rgba(255,255,255,.35) 0 calc(33.33% + .5px),transparent 0 calc(66.66% - .5px),rgba(255,255,255,.35) 0 calc(66.66% + .5px),transparent 0),linear-gradient(transparent calc(33.33% - .5px),rgba(255,255,255,.35) 0 calc(33.33% + .5px),transparent 0 calc(66.66% - .5px),rgba(255,255,255,.35) 0 calc(66.66% + .5px),transparent 0)}
.imx .zr{display:flex;gap:12px;align-items:center;font-size:13px;color:var(--soft)}
.imx .zr input{flex:1}
.imx .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.imx .two label{font-size:13px;font-weight:650;display:grid;gap:4px}
.imx .ft{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center;padding:14px 20px;border-top:1px solid var(--rule)}
#im-msg{margin:0 0 14px;padding:12px 16px;font-size:14px}#im-msg.okm{background:var(--okbg);color:var(--ok);border-color:transparent}#im-msg.err{margin-top:0}
.imx .x{border:0;background:none;font-size:26px;line-height:1;cursor:pointer;color:var(--soft)}
@media (max-width:980px){.qx{grid-template-columns:1fr}.qx-prev{position:static}}
@media (max-width:560px){.imx .two{grid-template-columns:1fr}.qx-f{grid-template-columns:1fr}}
`;
document.head.appendChild(css);

/* ============ 1. Citations en image ============ */
const FMTS = {
  carre: [1080, 1080, 'Carré', 'Instagram, Facebook'],
  portrait: [1080, 1350, 'Portrait', 'Instagram, Facebook'],
  story: [1080, 1920, 'Statut WhatsApp', 'Story Instagram'],
  paysage: [1200, 630, 'Paysage', 'LinkedIn, X, Facebook']
};
const THEMES = {
  ivoire: {nom: 'Ivoire', swatch: 'linear-gradient(135deg,#fdf8ec,#f3e3bd)', bg: ['#fdf9ef', '#f2e1b8'], glow: 'rgba(255,255,255,.85)', ink: '#102653', soft: '#6b5a32', author: '#102653',
    rule: '#DDA52B', mark: 'rgba(221,165,43,.24)', frame: 'rgba(184,134,30,.42)', ring: 'rgba(221,165,43,.16)', bar: '#DDA52B', pillBg: '#102653', pillInk: '#f3d48a', logoBg: '#102653', logoFg: '#ffffff', url: '#8a6410'},
  nuit: {nom: 'Bleu nuit', swatch: 'linear-gradient(135deg,#1d3f86,#0a1a3d)', bg: ['#17336f', '#0a1a3d'], glow: 'rgba(59,123,234,.28)', ink: '#ffffff', soft: '#c7d2e6', author: '#f3d48a',
    rule: '#DDA52B', mark: 'rgba(221,165,43,.2)', frame: 'rgba(221,165,43,.42)', ring: 'rgba(221,165,43,.13)', bar: '#DDA52B', pillBg: '#DDA52B', pillInk: '#102653', logoBg: '#ffffff', logoFg: '#102653', url: '#DDA52B'},
  or: {nom: 'Or', swatch: 'linear-gradient(135deg,#f0c55e,#c8921d)', bg: ['#f0c55e', '#c8921d'], glow: 'rgba(255,248,225,.55)', ink: '#102653', soft: '#4a3812', author: '#102653',
    rule: '#102653', mark: 'rgba(255,255,255,.34)', frame: 'rgba(16,38,83,.32)', ring: 'rgba(255,255,255,.2)', bar: '#102653', pillBg: '#102653', pillInk: '#f3d48a', logoBg: '#102653', logoFg: '#ffffff', url: '#102653'}
};
const T = {
  fr: {tag: 'CITATION DU JOUR', sub: 'Bourses · Emplois · Formations'},
  en: {tag: 'QUOTE OF THE DAY', sub: 'Scholarships · Jobs · Courses'}
};

/* Typographie : guillemets, espaces fines insécables et apostrophes courbes */
const prep = (t, lang) => {
  t = String(t || '').trim().replace(/^[«“"]\s*|\s*[»”"]$/g, '').replace(/'/g, '’');
  if (lang === 'fr') return '«\u202F' + t.replace(/\s*([!?;:])/g, '\u202F$1') + '\u202F»';
  return '“' + t + '”';
};

/* Le logo SYX Africa (logo-syx-africa.svg), redessiné pour rester net à toute taille */
const drawLogo = (c, x, y, size, bg, fg) => {
  c.save(); c.translate(x, y); c.scale(size / 100, size / 100);
  c.fillStyle = bg; c.beginPath(); c.arc(50, 50, 48, 0, Math.PI * 2); c.fill();
  c.translate(22, 22); c.scale(.56, .56);
  c.strokeStyle = fg; c.fillStyle = fg; c.lineWidth = 17; c.lineCap = 'butt';
  c.beginPath(); c.moveTo(6, 94); c.lineTo(78, 22); c.stroke();
  c.beginPath(); c.moveTo(58, 6); c.lineTo(94, 6); c.lineTo(94, 42); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(6, 6); c.lineTo(94, 94); c.stroke();
  c.restore();
};
const spaced = (c, text, x, y, sp) => { for (const ch of text) { c.fillText(ch, x, y); x += c.measureText(ch).width + sp; } return x; };
const spacedW = (c, text, sp) => [...text].reduce((w, ch) => w + c.measureText(ch).width + sp, 0) - sp;

/* Coupe en lignes (seulement aux espaces ordinaires), puis équilibre les lignes pour éviter un mot seul à la fin */
const wrap = (c, text, maxW) => {
  const words = text.split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (cur && c.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  return lines;
};
const balanced = (c, text, maxW) => {
  const base = wrap(c, text, maxW); if (base.length < 2) return base;
  let lo = maxW * .55, hi = maxW, best = base;
  for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2, l = wrap(c, text, mid); if (l.length <= base.length) { best = l; hi = mid; } else lo = mid; }
  return best;
};

function drawQuote(c, W, H, q, o) {
  const th = THEMES[o.theme] || THEMES.ivoire, L = o.lang === 'en' ? 'en' : 'fr', tr = T[L];
  const u = Math.sqrt(W * H) / 1080, land = W / H > 1.4, tall = H / W > 1.5;
  const P = (land ? 64 : 84) * u;
  c.save();
  c.textBaseline = 'alphabetic';
  /* Fond, lueur, anneau (rappel de l'en-tête de l'espace) et barre latérale (rappel du bloc de l'accueil) */
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, th.bg[0]); g.addColorStop(1, th.bg[1]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const r = c.createRadialGradient(W * .88, H * .06, 0, W * .88, H * .06, Math.max(W, H) * .75);
  r.addColorStop(0, th.glow); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, W, H);
  c.strokeStyle = th.ring; c.lineWidth = 70 * u; c.beginPath(); c.arc(W - 40 * u, H + 30 * u, 300 * u, 0, Math.PI * 2); c.stroke();
  c.fillStyle = th.bar; c.fillRect(0, 0, 16 * u, H);
  const fi = 34 * u; c.strokeStyle = th.frame; c.lineWidth = 2 * u;
  c.beginPath(); c.roundRect ? c.roundRect(fi + 10 * u, fi, W - 2 * fi - 10 * u, H - 2 * fi, 22 * u) : c.rect(fi + 10 * u, fi, W - 2 * fi - 10 * u, H - 2 * fi); c.stroke();
  /* Grand guillemet décoratif */
  c.fillStyle = th.mark; c.font = `italic 600 ${(land ? 220 : 280) * u}px ${SERIF}`; c.textAlign = 'right';
  c.fillText(L === 'fr' ? '»' : '”', W - P + 4 * u, P + (L === 'fr' ? (land ? 118 : 150) : (land ? 200 : 255)) * u); c.textAlign = 'left';

  const left = P + 14 * u, right = W - P;
  /* En-tête : « Citation du jour » */
  let top = P + 6 * u;
  if (o.tag) {
    c.font = `800 ${21 * u}px ${SANS}`; const sp = 3.2 * u, tw = spacedW(c, tr.tag, sp), ph = 46 * u, pw = tw + 44 * u;
    c.fillStyle = th.pillBg; c.beginPath(); c.roundRect ? c.roundRect(left, top, pw, ph, ph / 2) : c.rect(left, top, pw, ph); c.fill();
    c.fillStyle = th.pillInk; spaced(c, tr.tag, left + 22 * u, top + ph / 2 + 7.5 * u, sp);
    top += ph;
  }
  /* Pied : logo, nom, adresse */
  const fh = 66 * u, fy = H - P - fh;
  c.strokeStyle = th.frame; c.lineWidth = 1.5 * u; c.beginPath(); c.moveTo(left, fy - 26 * u); c.lineTo(right, fy - 26 * u); c.stroke();
  drawLogo(c, left, fy, fh, th.logoBg, th.logoFg);
  c.fillStyle = th.ink; c.font = `800 ${31 * u}px ${SANS}`; c.fillText('SYX Africa', left + fh + 18 * u, fy + 30 * u);
  c.fillStyle = th.soft; c.font = `500 ${19 * u}px ${SANS}`; c.fillText(tr.sub, left + fh + 18 * u, fy + 58 * u);
  if (o.url) { c.font = `700 ${21 * u}px ${SANS}`; c.fillStyle = th.url; c.textAlign = 'right'; c.fillText(o.url, right, fy + 44 * u); c.textAlign = 'left'; }

  /* La citation, à la plus grande taille qui tient */
  const text = prep(L === 'en' ? q.texte_en || q.texte_fr : q.texte_fr, L);
  const auteur = (L === 'en' ? q.auteur_en || q.auteur_fr : q.auteur_fr) || '', ctx = ((L === 'en' ? q.contexte_en || q.contexte_fr : q.contexte_fr) || '').replace(/'/g, '’');
  const zoneT = top + (o.tag ? 44 : land ? 24 : 70) * u, zoneB = fy - 26 * u - (land ? 34 : 50) * u, maxW = right - left - (land ? 0 : 6 * u);
  const aS = (tall ? 38 : land ? 27 : 34) * u, cS = (tall ? 26 : land ? 19 : 23) * u;
  c.font = `700 ${aS}px ${SANS}`; const aLines = wrap(c, auteur, maxW);
  c.font = `italic 500 ${cS}px ${SERIF}`; const cLines = ctx ? wrap(c, ctx, maxW) : [];
  const tail = (land ? 26 : 38) * u + 5 * u + (land ? 20 : 28) * u + aLines.length * aS * 1.2 + (cLines.length ? 8 * u + cLines.length * cS * 1.35 : 0);
  let size = (tall ? 84 : land ? 58 : 74) * u, lines, lh;
  for (; size > 22 * u; size -= 2 * u) {
    c.font = `italic 500 ${size}px ${SERIF}`; lines = balanced(c, text, maxW); lh = size * 1.32;
    if (lines.length * lh + tail <= zoneB - zoneT) break;
  }
  const block = lines.length * lh + tail;
  let y = zoneT + Math.max(0, (zoneB - zoneT - block) * .46) + size * .95;
  c.fillStyle = th.ink; c.font = `italic 500 ${size}px ${SERIF}`;
  lines.forEach(l => { c.fillText(l, left, y); y += lh; });
  y += (land ? 26 : 38) * u - lh + size * .3;
  c.fillStyle = th.rule; c.fillRect(left, y, 76 * u, 5 * u); y += 5 * u + (land ? 20 : 28) * u;
  c.fillStyle = th.author; c.font = `700 ${aS}px ${SANS}`;
  aLines.forEach(l => { y += aS; c.fillText(l, left, y); y += aS * .2; });
  if (cLines.length) { y += 8 * u; c.fillStyle = th.soft; c.font = `italic 500 ${cS}px ${SERIF}`; cLines.forEach(l => { y += cS; c.fillText(l, left, y); y += cS * .35; }); }
  c.restore();
}

const slug = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const defUrl = () => { const h = location.hostname.replace(/^www\./, ''); return !h || h === 'localhost' || /^[\d.]+$/.test(h) ? 'syxafrica.com' : h; };
let Q = [], S = Object.assign({i: null, fmt: 'carre', theme: 'ivoire', lang: 'fr', tag: true, url: defUrl()}, store('syx-qx') || {});
const save = () => store('syx-qx', {fmt: S.fmt, theme: S.theme, lang: S.lang, tag: S.tag, url: S.url});

function quoteUI() {
  const box = $('#qx-box'); if (!box) return;
  if (!Q.length) { box.innerHTML = '<div class="card empty">Aucune citation trouvée dans data/citations.json.</div>'; return; }
  if (S.i == null || S.i >= Q.length) S.i = dayNo() % Q.length;
  const today = dayNo() % Q.length;
  box.innerHTML = `<div class="qx">
   <div class="card qx-prev"><canvas id="qx-c" aria-label="Aperçu de l'image"></canvas></div>
   <div class="card qx-side">
    <div><label class="lb" for="qx-q">Citation</label><select id="qx-q">${Q.map((q, i) => `<option value="${i}">${esc(q.auteur_fr)} · ${esc(q.texte_fr.slice(0, 60))}${q.texte_fr.length > 60 ? '…' : ''}${i === today ? '  (aujourd’hui sur le site)' : ''}</option>`).join('')}</select>
     <div class="qx-nav"><button class="btn line" type="button" data-qn="-1">‹ Précédente</button><button class="btn line" type="button" data-qn="0">Citation du jour</button><button class="btn line" type="button" data-qn="1">Suivante ›</button></div></div>
    <div><span class="lb">Format</span><div class="qx-f" id="qx-f">${Object.entries(FMTS).map(([k, [w, h, n, use]]) => { const s = 22 / Math.max(w, h); return `<button type="button" data-f="${k}"><i style="width:${Math.round(w * s)}px;height:${Math.round(h * s)}px"></i><b>${n}</b><small>${w} × ${h} · ${use}</small></button>`; }).join('')}</div></div>
    <div><span class="lb">Style</span><div class="qx-th" id="qx-th">${Object.entries(THEMES).map(([k, t]) => `<button type="button" data-th="${k}"><span style="background:${t.swatch}"></span>${t.nom}</button>`).join('')}</div></div>
    <div class="qx-row"><div><span class="lb">Langue</span><div class="seg" id="qx-l"><button type="button" data-l="fr">Français</button><button type="button" data-l="en">English</button></div></div>
     <label class="qx-ck" style="margin-top:18px"><input type="checkbox" id="qx-tag"> Afficher « Citation du jour »</label></div>
    <div><label class="lb" for="qx-url">Adresse écrite en bas de l'image</label><input type="text" id="qx-url" maxlength="40" placeholder="Laisser vide pour ne rien écrire"></div>
    <div class="qx-acts"><button class="btn gold" type="button" id="qx-dl">${ico('i-files')}Télécharger l'image</button><button class="btn navy" type="button" id="qx-sh">${ico('i-msg')}Partager</button><button class="btn line" type="button" id="qx-cp">Copier</button></div>
    <p class="muted sm qx-msg" id="qx-msg">L'image est fabriquée ici, sur votre appareil. Rien n'est publié.</p>
   </div></div>
   <details class="card qx-all" id="qx-all"><summary><span>Toutes les citations, dans ce format et ce style <span class="pill">${Q.length}</span></span>${ico('i-chev')}</summary><div class="qx-grid" id="qx-grid"></div></details>`;
  $('#qx-q').onchange = e => { S.i = +e.target.value; redraw(); };
  box.querySelectorAll('[data-qn]').forEach(b => b.onclick = () => { const n = +b.dataset.qn; S.i = n ? (S.i + n + Q.length) % Q.length : dayNo() % Q.length; redraw(); });
  box.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { S.fmt = b.dataset.f; save(); redraw(true); });
  box.querySelectorAll('[data-th]').forEach(b => b.onclick = () => { S.theme = b.dataset.th; save(); redraw(true); });
  box.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { S.lang = b.dataset.l; save(); redraw(true); });
  $('#qx-tag').onchange = e => { S.tag = e.target.checked; save(); redraw(true); };
  $('#qx-url').oninput = e => { S.url = e.target.value.trim(); save(); redraw(); clearTimeout(gT); gT = setTimeout(grid, 500); };
  $('#qx-all').ontoggle = () => { if ($('#qx-all').open) grid(); };
  $('#qx-dl').onclick = download; $('#qx-sh').onclick = share; $('#qx-cp').onclick = copy;
  if (!(navigator.canShare && window.File)) $('#qx-sh').title = 'Sur téléphone, ouvre WhatsApp, Facebook… Sur ordinateur, téléchargez l\'image.';
  redraw(true);
}
let gT;
const opts = () => ({theme: S.theme, lang: S.lang, tag: S.tag, url: S.url});
const render = (i, scale = 1) => { const [w, h] = FMTS[S.fmt]; const cv = document.createElement('canvas'); cv.width = Math.round(w * scale); cv.height = Math.round(h * scale); const c = cv.getContext('2d'); c.scale(scale, scale); drawQuote(c, w, h, Q[i], opts()); return cv; };
function redraw(all) {
  fontsReady.then(() => {
    const [w, h] = FMTS[S.fmt], cv = $('#qx-c'); if (!cv) return;
    cv.width = w; cv.height = h; drawQuote(cv.getContext('2d'), w, h, Q[S.i], opts());
    $('#qx-q').value = S.i;
    document.querySelectorAll('#qx-f [data-f]').forEach(b => b.classList.toggle('on', b.dataset.f === S.fmt));
    document.querySelectorAll('#qx-th [data-th]').forEach(b => b.classList.toggle('on', b.dataset.th === S.theme));
    document.querySelectorAll('#qx-l [data-l]').forEach(b => b.classList.toggle('on', b.dataset.l === S.lang));
    $('#qx-tag').checked = S.tag; if (document.activeElement !== $('#qx-url')) $('#qx-url').value = S.url;
    if (all) grid(); else document.querySelectorAll('#qx-grid button').forEach(b => b.classList.toggle('on', +b.dataset.i === S.i));
  });
}
function grid() {
  const el = $('#qx-grid'); if (!el || !$('#qx-all').open) return;
  fontsReady.then(() => {
    el.innerHTML = ''; const sc = 300 / FMTS[S.fmt][0];
    Q.forEach((q, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.title = q.auteur_fr; b.className = i === S.i ? 'on' : ''; b.appendChild(render(i, sc));
      b.onclick = () => { S.i = i; redraw(); $('#qx-c').scrollIntoView({block: 'nearest', behavior: 'smooth'}); }; el.appendChild(b); });
  });
}
const msg = (t, bad) => { const m = $('#qx-msg'); if (m) { m.textContent = t; m.style.color = bad ? 'var(--bad)' : ''; } };
const fileName = () => `SYX-citation-${slug(Q[S.i].auteur_fr) || 'citation'}-${S.fmt}-${S.lang}.png`;
const blob = () => fontsReady.then(() => new Promise(r => render(S.i).toBlob(r, 'image/png')));
function download() {
  blob().then(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = fileName(); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); msg('Image téléchargée : ' + fileName()); });
}
function share() {
  blob().then(b => {
    const f = new File([b], fileName(), {type: 'image/png'});
    if (navigator.canShare && navigator.canShare({files: [f]})) navigator.share({files: [f], title: 'SYX Africa'}).then(() => msg('Image partagée.')).catch(e => { if (e.name !== 'AbortError') msg('Le partage n\'a pas marché. Téléchargez l\'image.', true); });
    else { download(); msg('Ce navigateur ne sait pas partager une image : elle a été téléchargée. Sur téléphone, « Partager » ouvre directement WhatsApp.'); }
  });
}
function copy() {
  if (!(navigator.clipboard && window.ClipboardItem)) { msg('Ce navigateur ne sait pas copier une image. Téléchargez-la.', true); return; }
  navigator.clipboard.write([new ClipboardItem({'image/png': blob()})]).then(() => msg('Image copiée : collez-la dans WhatsApp Web, un e-mail ou un document.')).catch(() => msg('La copie a été refusée par le navigateur. Téléchargez l\'image.', true));
}

/* ============ 2. Images du site ============ */
const SLOTS = [
  ['accueil', 'Accueil', 'La grande photo en haut de la page d\'accueil.', 'img/hero-afrique-1200.webp', 1200, 675, '', 'page'],
  ['formations', 'Formations', 'En haut de la page Formations gratuites.', 'img/etudier-1200.webp', 1200, 675, 'formations', 'page'],
  ['emplois', 'Stages et emplois', 'En haut de la page Stages et emplois.', 'img/forum-emploi-1200.webp', 1200, 675, 'emplois', 'page'],
  ['agriculture', 'Agriculture', 'En haut de la page Agriculture.', 'img/agriculture-1200.webp?v=3', 1200, 675, 'agriculture', 'page'],
  ['eligibilite', 'Suis-je éligible ?', 'En haut de la page du test d\'éligibilité.', 'img/groupe-ordinateur-1200.webp', 1200, 675, 'eligibilite', 'page'],
  ['filieres', 'Filières et orientation', 'Sur la page Filières, à côté du test d\'orientation.', 'img/eleve-orientation-1200.webp', 1200, 750, 'filieres', 'page'],
  ['organisations', 'Organisations et entreprises', 'En haut de la page pour les écoles, entreprises et institutions.', 'img/forum-emploi-1200.webp', 1200, 675, 'organisations', 'page'],
  ['apropos', 'À propos', 'En haut de la page À propos.', 'img/campus-1200.webp', 1200, 675, 'apropos', 'page'],
  ['partage', 'Lien du site', 'Ce que WhatsApp, Facebook et LinkedIn montrent quand on partage un lien vers une page.', 'img/partage-dore.jpg', 1200, 630, '', 'partage'],
  ['partage-bourse', 'Lien d\'une bourse', 'L\'aperçu montré quand un jeune partage une bourse.', 'img/partage-bourse.jpg', 1200, 630, '', 'partage'],
  ['partage-emploi', 'Lien d\'un emploi', 'L\'aperçu montré quand un jeune partage un stage ou un emploi.', 'img/partage-emploi.jpg', 1200, 630, '', 'partage'],
  ['partage-formation', 'Lien d\'une formation', 'L\'aperçu montré quand un jeune partage une formation.', 'img/partage-formation.jpg', 1200, 630, '', 'partage']
];
let IMGS = [], local = {};
const cur = k => IMGS.find(x => x && x.cle === k && x.grand);
const fmtD = s => { const d = new Date(String(s).slice(0, 10) + 'T12:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('fr-FR', {day: 'numeric', month: 'long', year: 'numeric'}); };
function imgsUI() {
  const el = $('#im-box'); if (!el) return;
  const card = ([k, n, where, def, w, h, hash, kind]) => {
    const o = cur(k), src = local[k] || (o ? '../' + o.grand : '../' + def);
    return `<div class="card im-c"><div class="ph"><img src="${esc(src)}" alt="" loading="lazy">${o ? `<span class="pill ok">Changée${o.change_le ? ' le ' + esc(fmtD(o.change_le)) : ''}</span>` : '<span class="pill">Photo d\'origine</span>'}</div>
     <div class="bd"><h3>${esc(n)}</h3><p>${esc(where)}</p>${o && o.credit ? `<p>Photo : ${esc(o.credit)}</p>` : ''}<p>${w} × ${h} pixels${kind === 'page' ? ', allégée pour les téléphones' : ', en JPEG pour WhatsApp'}</p>
     <div class="ac"><label class="btn gold">${ico('i-edit')}Changer<input type="file" accept="image/*" data-chg="${k}" hidden></label>
      ${kind === 'page' ? `<a class="btn line" href="../#${hash}" target="_blank" rel="noopener">${ico('i-ext')}Voir</a>` : ''}
      <a class="btn line" href="${esc(src)}" download>${ico('i-files')}Télécharger</a>
      ${o ? `<button class="btn line" type="button" data-orig="${k}">Remettre l'origine</button>` : ''}</div></div></div>`;
  };
  el.innerHTML = `<div class="im-grid">${SLOTS.filter(s => s[7] === 'page').map(card).join('')}</div>
    <p class="im-h">Aperçus de partage sur WhatsApp et les réseaux</p><div class="im-grid">${SLOTS.filter(s => s[7] === 'partage').map(card).join('')}</div>
    <p class="muted sm" style="margin-top:14px">Les logos des sponsors et des employeurs se changent dans leur fiche : <a href="contenus.html#/collections/sponsors/entries/sponsors">Sponsors</a> · <a href="contenus.html#/collections/employeurs/entries/employeurs">Employeurs</a>. L'aperçu « Lien du site » sert aux liens d'offres partagés depuis le site ; celui de la simple adresse du site reste img/partage-dore.jpg.</p>`;
  el.querySelectorAll('[data-chg]').forEach(i => i.onchange = () => { const f = i.files[0]; i.value = ''; if (f) openEditor(i.dataset.chg, f); });
  el.querySelectorAll('[data-orig]').forEach(b => b.onclick = () => revert(b.dataset.orig));
}
const KK = 'syx-fondateur-cle';
const getKey = () => { try { return localStorage.getItem(KK) || ''; } catch (e) { return ''; } };
/* Chaque réponse est lue comme du texte : une page d'erreur de Cloudflare (pas du JSON) est signalée telle quelle */
const api = body => fetch('../api/admin/images', {method: 'POST', headers: {'content-type': 'application/json', 'x-cle-admin': getKey()}, body: JSON.stringify(body)})
  .then(r => r.text().then(t => { let j; try { j = JSON.parse(t); } catch (e) { const m = t.match(/Error (\d{4})|<title>([^<]{0,90})/i); j = {brut: m ? (m[1] ? 'erreur Cloudflare ' + m[1] : m[2].trim()) : 'réponse illisible'}; } return [r.status, j]; }))
  .catch(e => [0, {brut: String(e && e.message || e)}]);
const why = (st, j) => st === 401 ? 'La clé de votre espace n\'est pas la bonne.' : j.etat === 'sans-cle' ? 'La clé ADMIN_KEY n\'est pas encore réglée dans Cloudflare.'
  : j.etat === 'sans-github' ? 'La publication n\'est pas encore branchée (GITHUB_TOKEN dans Cloudflare). En attendant, passez par l\'éditeur : <a href="contenus.html#/collections/images/entries/images">Images du site</a>.'
  : j.etat === 'sans-base' ? 'La base Cloudflare n\'est pas liée.' : j.erreur === 'image trop lourde' ? 'L\'image est trop lourde.' : j.erreur === 'image illisible' ? 'L\'image n\'a pas pu être lue par le serveur. Réessayez avec une photo JPEG.'
  : st === 0 ? 'La connexion a coupé pendant l\'envoi. Réessayez' + (j.brut ? ' (' + esc(j.brut) + ')' : '') + '.'
  : /GitHub 40[134]/.test(j.detail || '') ? 'GitHub refuse la publication : le jeton GITHUB_TOKEN réglé dans Cloudflare n\'a pas le droit d\'écrire dans le dépôt (' + esc(j.detail) + '). Il faut un jeton avec l\'accès « Contents : Read and write ».'
  : 'La publication a échoué (' + esc(j.detail || j.brut || ('code ' + st)) + '). Réessayez dans un instant ; si ça recommence, envoyez ce message à Claude.';
function revert(k) {
  const s = SLOTS.find(x => x[0] === k);
  if (!confirm(`Remettre la photo d'origine pour « ${s[1]} » ?`)) return;
  api({quoi: 'origine', cle: k}).then(([st, j]) => {
    if (j.ok) { IMGS = j.liste || IMGS.filter(x => x.cle !== k); delete local[k]; imgsUI(); toast('Photo d\'origine remise. Le site se met à jour d\'ici une à deux minutes.'); }
    else toast(why(st, j), true);
  });
}
const toast = (t, bad) => { const p = $('#im-msg'); if (!p) return; p.innerHTML = t; p.className = 'card ' + (bad ? 'err' : 'okm'); p.hidden = false; p.scrollIntoView({block: 'nearest', behavior: 'smooth'}); };

/* Éditeur : recadrage au bon format (glisser pour déplacer, curseur ou molette pour zoomer), puis publication */
let ED = null;
function openEditor(k, file) {
  const s = SLOTS.find(x => x[0] === k), [, n, , , W, H, , kind] = s;
  const heic = /hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
  if (file.size > 40 * 1024 * 1024) { toast('Cette photo est trop lourde (plus de 40 Mo). Choisissez-en une plus légère.', true); return; }
  const im = new Image(); im.onload = () => start();
  im.onerror = () => toast(heic ? 'Ce navigateur ne sait pas ouvrir les photos HEIC de l\'iPhone. Ouvrez votre espace dans Safari, ou réglez l\'iPhone sur « Le plus compatible » (Réglages › Appareil photo › Formats), ou envoyez-vous la photo en JPEG.'
    : 'Cette photo n\'a pas pu être ouverte (' + esc(file.name) + '). Si elle vient de Google Photos ou d\'un autre nuage, téléchargez-la d\'abord sur l\'appareil, ou essayez une photo JPEG ou PNG.', true);
  im.src = URL.createObjectURL(file);
  let d = $('#imx'); if (!d) { d = document.createElement('dialog'); d.id = 'imx'; d.className = 'imx'; document.body.appendChild(d); }
  function start() {
    ED = {k, im, W, H, kind, z: 1, cx: .5, cy: .5};
    d.innerHTML = `<div class="hd"><h3>Nouvelle image · ${esc(n)}</h3><button class="x" type="button" data-x aria-label="Fermer">×</button></div>
     <div class="bdy"><div class="crop" id="imx-crop"><canvas id="imx-c"></canvas><div class="g"></div></div>
      <div class="zr"><span>Zoom</span><input type="range" id="imx-z" min="1" max="3" step="0.01" value="1"><span id="imx-q"></span></div>
      <p class="muted sm" style="margin:0">Glissez la photo pour choisir ce qui reste dans le cadre. Le cadre est exactement celui du site (${W} × ${H}).</p>
      <div class="two"><label>Ce que montre la photo (français)<input type="text" id="imx-af" maxlength="200" placeholder="Ex. : Des étudiantes révisent ensemble à la bibliothèque"></label>
       <label>In English (optional)<input type="text" id="imx-ae" maxlength="200" placeholder="Ex.: Students studying together in the library"></label></div>
      ${kind === 'page' ? `<label style="font-size:13px;font-weight:650;display:grid;gap:4px">Nom du photographe (facultatif)<input type="text" id="imx-cr" maxlength="120" placeholder="Ex. : Aïcha Mahamat"><span class="muted sm" style="font-weight:400">S'il est rempli, « Photo : ce nom » s'affiche en petit en bas de la photo. Laissé vide, rien ne s'affiche.</span></label>` : ''}
      ${getKey() ? '' : '<label style="font-size:13px;font-weight:650;display:grid;gap:4px">Clé de votre espace (ADMIN_KEY)<input type="password" id="imx-k" autocomplete="current-password"></label>'}
     </div>
     <div class="ft"><span class="muted sm" id="imx-s">La phrase de description aide les malvoyants et Google.</span><span style="display:flex;gap:8px"><button class="btn line" type="button" data-x>Annuler</button><button class="btn gold" type="button" id="imx-go">${ico('i-check')}Publier sur le site</button></span></div>`;
    const cv = $('#imx-c'); cv.width = Math.min(W, 1200); cv.height = Math.round(cv.width * H / W);
    d.querySelectorAll('[data-x]').forEach(b => b.onclick = () => d.close());
    d.onclose = () => { URL.revokeObjectURL(im.src); };
    $('#imx-z').oninput = e => { ED.z = +e.target.value; paint(); };
    const box = $('#imx-crop'); let drag = null;
    box.onpointerdown = e => { drag = [e.clientX, e.clientY, ED.cx, ED.cy]; box.setPointerCapture(e.pointerId); };
    box.onpointermove = e => { if (!drag) return; const r = box.getBoundingClientRect(), g = geo(r.width);
      ED.cx = drag[2] - (e.clientX - drag[0]) / g.k / im.naturalWidth; ED.cy = drag[3] - (e.clientY - drag[1]) / g.k / im.naturalHeight; paint(); };
    box.onpointerup = box.onpointercancel = () => { drag = null; };
    box.onwheel = e => { e.preventDefault(); ED.z = Math.min(3, Math.max(1, ED.z * (e.deltaY < 0 ? 1.06 : 1 / 1.06))); $('#imx-z').value = ED.z; paint(); };
    $('#imx-go').onclick = publish;
    d.showModal(); paint();
  }
}
/* Géométrie du recadrage, pour une sortie de largeur ow : partie de la photo gardée (sx, sy, sw, sh) */
function geo(ow) {
  const {im, W, H, z} = ED, iw = im.naturalWidth, ih = im.naturalHeight, oh = ow * H / W;
  const k = Math.max(ow / iw, oh / ih) * z, sw = ow / k, sh = oh / k;
  ED.cx = Math.min(1 - sw / iw / 2, Math.max(sw / iw / 2, ED.cx)); ED.cy = Math.min(1 - sh / ih / 2, Math.max(sh / ih / 2, ED.cy));
  return {k, sx: ED.cx * iw - sw / 2, sy: ED.cy * ih - sh / 2, sw, sh};
}
function paint() {
  const cv = $('#imx-c'); if (!cv || !ED) return; const g = geo(cv.width), c = cv.getContext('2d');
  c.imageSmoothingQuality = 'high'; c.drawImage(ED.im, g.sx, g.sy, g.sw, g.sh, 0, 0, cv.width, cv.height);
  const q = $('#imx-q'), full = geo(ED.W);
  q.textContent = full.sw < ED.W * .8 ? 'Photo un peu petite : elle risque d\'être floue' : ''; q.style.color = 'var(--warn)';
}
const out = (w, type, qual) => new Promise(r => { const h = Math.round(w * ED.H / ED.W), cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = geo(w), c = cv.getContext('2d');
  c.imageSmoothingQuality = 'high'; c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.drawImage(ED.im, g.sx, g.sy, g.sw, g.sh, 0, 0, w, h); cv.toBlob(r, type, qual); });
const b64 = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(String(f.result).split(',')[1]); f.readAsDataURL(b); });
async function publish() {
  const st = $('#imx-s'), go = $('#imx-go'), kin = $('#imx-k');
  if (kin) { if (!kin.value.trim()) { st.textContent = 'Tapez la clé de votre espace.'; st.style.color = 'var(--bad)'; kin.focus(); return; } try { localStorage.setItem(KK, kin.value.trim()); } catch (e) {} }
  go.disabled = true; st.style.color = ''; st.textContent = 'Préparation de l\'image…';
  let grand, petit;
  if (ED.kind === 'page') {
    grand = await out(ED.W, 'image/webp', .82); petit = await out(720, 'image/webp', .8);
    if (!grand || grand.type !== 'image/webp') { grand = await out(ED.W, 'image/jpeg', .85); petit = await out(720, 'image/jpeg', .82); }
  } else grand = await out(ED.W, 'image/jpeg', .86);
  st.textContent = `Publication… (${Math.round((grand.size + (petit ? petit.size : 0)) / 1024)} ko)`;
  const body = {quoi: 'remplacer', cle: ED.k, grand: await b64(grand), alt_fr: $('#imx-af').value.trim(), alt_en: $('#imx-ae').value.trim()};
  if ($('#imx-cr')) body.credit = $('#imx-cr').value.trim();
  if (petit) body.petit = await b64(petit);
  const [code, j] = await api(body);
  go.disabled = false;
  if (j.ok) {
    IMGS = j.liste || IMGS; local[ED.k] = URL.createObjectURL(grand); $('#imx').close(); imgsUI();
    toast(`Image publiée. Le site se met à jour d'ici une à deux minutes.${j.commit ? ` <a href="${esc(j.commit)}" target="_blank" rel="noopener">Voir la modification</a>` : ''}`);
  } else { st.innerHTML = why(code, j); st.style.color = 'var(--bad)'; if (code === 401) try { localStorage.removeItem(KK); } catch (e) {} }
}

/* Chargement */
Promise.all(['citations', 'images'].map(f => fetch(`../data/${f}.json`, {cache: 'no-cache'}).then(r => r.ok ? r.json() : null).catch(() => null))).then(([c, i]) => {
  Q = (c && Array.isArray(c.liste) ? c.liste : []).filter(q => q && q.texte_fr);
  IMGS = i && Array.isArray(i.liste) ? i.liste : [];
  quoteUI(); imgsUI();
  /* On vérifie tout de suite que la publication est possible, pour prévenir avant le choix d'une photo */
  if (getKey()) api({quoi: 'etat'}).then(([st, j]) => {
    if (j.etat === 'ok') return;
    if (j.etat === 'github-refuse' || j.etat === 'github-lecture') toast('La publication des images ne marchera pas encore : GitHub refuse le jeton GITHUB_TOKEN réglé dans Cloudflare' + (j.detail ? ' (' + esc(j.detail) + ')' : '') + '. Il faut un jeton qui a l\'accès « Contents : Read and write » au dépôt syx-africa. En attendant, passez par l\'éditeur : <a href="contenus.html#/collections/images/entries/images">Images du site</a>.', true);
    else if (st && st !== 400) toast(why(st, j), true);
  });
});
})();
