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
.qx-fo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.qx-fo button{display:grid;grid-template-columns:auto 1fr;gap:1px 10px;align-items:center;text-align:left;padding:8px 10px;border-radius:12px;border:1px solid var(--rule);background:var(--card);color:var(--ink);cursor:pointer;font:inherit}
.qx-fo button b{font-size:13.5px}.qx-fo button small{font-size:11.5px;color:var(--soft)}
.qx-fo button.on{border-color:var(--navy);box-shadow:inset 0 0 0 1px var(--navy);background:var(--blue-soft)}
html.dark .qx-fo button.on{border-color:var(--gold);box-shadow:inset 0 0 0 1px var(--gold);background:#18243d}
.qx-fo i{grid-row:span 2;width:26px;height:26px;border-radius:5px;border:1.5px solid var(--soft);position:relative;background:var(--tint)}
.qx-fo i::before,.qx-fo i::after{content:"";position:absolute;background:var(--soft);border-radius:2px;height:3px}
.qx-fo .fo-classique::before{left:4px;top:8px;width:14px}.qx-fo .fo-classique::after{left:4px;top:14px;width:10px}
.qx-fo .fo-centre::before{left:5px;right:5px;top:8px}.qx-fo .fo-centre::after{left:8px;right:8px;top:14px}
.qx-fo .fo-carte::before{left:4px;right:4px;top:5px;bottom:5px;height:auto;background:#fff;border:1px solid var(--soft);border-radius:3px}.qx-fo .fo-carte::after{left:8px;top:11px;width:10px}
.qx-fo .fo-magazine::before{left:4px;top:4px;width:7px;height:7px;border-radius:50%;background:var(--gold)}.qx-fo .fo-magazine::after{left:4px;top:16px;width:16px}
.qx-fo .fo-arche::before{left:5px;right:5px;top:4px;bottom:3px;height:auto;background:#fff;border:1px solid var(--soft);border-radius:9px 9px 2px 2px}.qx-fo .fo-arche::after{left:9px;right:9px;top:13px}
.qx-fo .fo-feuille::before{left:4px;right:4px;top:4px;bottom:4px;height:auto;background:#fff;border:1px solid var(--soft);border-radius:9px 1px 9px 1px}.qx-fo .fo-feuille::after{left:8px;top:11px;width:9px}
.qx-fo .fo-billet::before{left:4px;right:4px;top:4px;bottom:4px;height:auto;background:#fff;border:1px solid var(--soft);border-radius:3px}.qx-fo .fo-billet::after{left:5px;right:5px;top:15px;height:0;background:none;border-top:2px dashed var(--soft);border-radius:0}
.qx-fo .fo-voile::before{left:4px;right:4px;top:4px;bottom:4px;height:auto;background:#1b2744;border-radius:4px}.qx-fo .fo-voile::after{left:8px;top:11px;width:9px;background:#fff}
.qx-fo .fo-bandeau::before{left:0;top:0;bottom:0;width:7px;height:auto;background:var(--gold);border-radius:3px 0 0 3px}.qx-fo .fo-bandeau::after{left:11px;top:10px;width:10px}
.qx-fo .fo-cadre::before{left:2px;right:2px;top:2px;bottom:2px;height:auto;background:none;border:1.5px solid var(--gold);border-radius:1px}.qx-fo .fo-cadre::after{left:8px;right:8px;top:10px}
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
@media (max-width:560px){.imx .two{grid-template-columns:1fr}.qx-f,.qx-fo{grid-template-columns:1fr}}
`;
document.head.appendChild(css);

/* ============ 1. Citations en image ============ */
const FMTS = {
  carre: [1080, 1080, 'Carré', 'Instagram, Facebook'],
  portrait: [1080, 1350, 'Portrait', 'Instagram, Facebook'],
  story: [1080, 1920, 'Statut WhatsApp', 'Story Instagram'],
  paysage: [1200, 630, 'Paysage', 'LinkedIn, X, Facebook']
};
/* ---- Motifs : dessinés directement, aux couleurs du site (bleu nuit, or) et de la terre africaine ---- */
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const veil = (c, W, H, col) => { const g = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * .62); g.addColorStop(0, col); g.addColorStop(.6, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); c.fillStyle = g; c.fillRect(0, 0, W, H); };
/* Bande de kente : blocs de couleur, fines rayures et losanges, liserés d'or */
function kenteBand(c, x, y, w, h, u, pal) {
  const sw = 64 * u;
  for (let px = x, i = 0; px < x + w; px += sw, i++) {
    c.fillStyle = pal[i % pal.length]; c.fillRect(px, y, sw + 1, h);
    c.fillStyle = pal[(i + 2) % pal.length]; for (let k = 1; k < 6; k += 2) c.fillRect(px, y + h * k / 6, sw + 1, h / 14);
    const cx = px + sw / 2, cy = y + h / 2, r = Math.min(sw, h) * .3;
    c.fillStyle = pal[(i + 1) % pal.length]; c.beginPath(); c.moveTo(cx, cy - r); c.lineTo(cx + r, cy); c.lineTo(cx, cy + r); c.lineTo(cx - r, cy); c.closePath(); c.fill();
  }
  c.fillStyle = '#DDA52B'; c.fillRect(x, y - 4 * u, w, 4 * u); c.fillRect(x, y + h, w, 4 * u);
}
/* Bogolan : petits signes tracés à la main (points, croix, zigzags, carrés, cercles) */
function bogolan(c, W, H, u, col) {
  const s = 96 * u, r = rng(11); c.save(); c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 4 * u; c.lineCap = 'round'; c.lineJoin = 'round';
  for (let y = 0; y < H + s; y += s) for (let x = 0; x < W + s; x += s) {
    const k = Math.floor(r() * 5), cx = x + s / 2, cy = y + s / 2; c.beginPath();
    if (k === 0) { for (let d = -1; d <= 1; d++) { c.moveTo(cx + d * 22 * u + 5 * u, cy); c.arc(cx + d * 22 * u, cy, 5 * u, 0, 7); } c.fill(); }
    else if (k === 1) { c.moveTo(cx - 18 * u, cy - 18 * u); c.lineTo(cx + 18 * u, cy + 18 * u); c.moveTo(cx + 18 * u, cy - 18 * u); c.lineTo(cx - 18 * u, cy + 18 * u); c.stroke(); }
    else if (k === 2) { c.moveTo(cx - 30 * u, cy); for (let j = 0; j < 6; j++) c.lineTo(cx - 30 * u + (j + 1) * 10 * u, cy + (j % 2 ? 10 : -10) * u); c.stroke(); }
    else if (k === 3) { c.rect(cx - 18 * u, cy - 18 * u, 36 * u, 36 * u); c.rect(cx - 7 * u, cy - 7 * u, 14 * u, 14 * u); c.stroke(); }
    else { c.arc(cx, cy, 16 * u, 0, 7); c.stroke(); }
  }
  c.restore();
}
/* Wax : cercles concentriques en quinconce */
function wax(c, W, H, u, cols) {
  const s = 150 * u; c.save(); c.lineWidth = 6 * u;
  for (let y = -s / 2, row = 0; y < H + s; y += s * .87, row++) for (let x = (row % 2 ? s / 2 : 0) - s / 2; x < W + s; x += s) {
    [.43, .31, .19].forEach((f, i) => { c.strokeStyle = cols[i]; c.beginPath(); c.arc(x, y, s * f, 0, 7); c.stroke(); });
    c.fillStyle = cols[0]; c.beginPath(); c.arc(x, y, s * .07, 0, 7); c.fill();
  }
  c.restore();
}
/* Savane : soleil couchant, colline et acacia */
function savane(c, W, H, u) {
  /* L'horizon passe sous le pied de l'image : logo et adresse restent sur la colline sombre */
  const land = W / H > 1.4, gy = Math.min(H * .86, H - (land ? 64 : 84) * u - 66 * u - 40 * u), dark = '#24102b';
  const sx = W * .82, sy = gy, sr = Math.min(W, H) * (land ? .17 : .14);
  const g = c.createRadialGradient(sx, sy, 0, sx, sy, sr * 3.2); g.addColorStop(0, 'rgba(255,214,120,.9)'); g.addColorStop(.4, 'rgba(255,160,70,.35)'); g.addColorStop(1, 'rgba(255,160,70,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,224,150,.95)'; c.beginPath(); c.arc(sx, sy, sr, 0, 7); c.fill();
  c.fillStyle = dark; c.beginPath(); c.moveTo(0, gy);
  for (let x = 0; x <= W + 1; x += W / 24) c.lineTo(x, gy - Math.sin(x / W * Math.PI * 1.6 + .4) * 14 * u);
  c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
  const k = land ? .75 : .8, tx = W * .88, ty = gy - 6 * u, th = 200 * u * k;
  c.strokeStyle = dark; c.lineCap = 'round'; c.lineWidth = 10 * u * k;
  c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx - 5 * u * k, ty - th * .55); c.lineTo(tx - 60 * u * k, ty - th * .95); c.moveTo(tx - 5 * u * k, ty - th * .55); c.lineTo(tx + 48 * u * k, ty - th); c.stroke();
  c.fillStyle = dark; c.beginPath(); c.ellipse(tx - 18 * u * k, ty - th, 125 * u * k, 21 * u * k, 0, 0, 7); c.fill();
  c.beginPath(); c.ellipse(tx + 42 * u * k, ty - th - 12 * u * k, 72 * u * k, 15 * u * k, 0, 0, 7); c.fill();
}
/* Bordure en dents de scie (motif des tissus et des murs peints) */
function sawBorder(c, W, H, u, col, a) {
  const t = 16 * u; c.fillStyle = col;
  const edge = (x0, y0, x1, y1, nx, ny) => { const len = Math.hypot(x1 - x0, y1 - y0), k = Math.max(1, Math.round(len / (2 * t))), dx = (x1 - x0) / k, dy = (y1 - y0) / k;
    c.beginPath(); for (let i = 0; i < k; i++) { const ax = x0 + dx * i, ay = y0 + dy * i; c.moveTo(ax, ay); c.lineTo(ax + dx / 2 + nx * t, ay + dy / 2 + ny * t); c.lineTo(ax + dx, ay + dy); } c.fill(); };
  edge(a, a, W - a, a, 0, 1); edge(W - a, H - a, a, H - a, 0, -1); edge(a, H - a, a, a, 1, 0); edge(W - a, a, W - a, H - a, -1, 0);
  c.strokeStyle = col; c.lineWidth = 2.5 * u; c.strokeRect(a, a, W - 2 * a, H - 2 * a);
}
/* Losanges en treillis */
function lattice(c, W, H, u, col) {
  const s = 70 * u; c.save(); c.strokeStyle = col; c.lineWidth = 2 * u; c.beginPath();
  for (let x = -H; x < W + H; x += s) { c.moveTo(x, 0); c.lineTo(x + H, H); c.moveTo(x, H); c.lineTo(x + H, 0); }
  c.stroke(); c.restore();
}
/* Aube sur les dunes : ciel rosé, soleil bas, crêtes de sable */
function dunes(c, W, H, u) {
  const r = Math.min(W, H) * .1, sx = W * .76, sy = H * .6;
  const g = c.createRadialGradient(sx, sy, 0, sx, sy, r * 5); g.addColorStop(0, 'rgba(255,250,232,.95)'); g.addColorStop(.25, 'rgba(255,236,196,.55)'); g.addColorStop(1, 'rgba(255,236,196,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(sx, sy, r, 0, 7); c.fill();
  [[.68, .05, 0, '#f2cda2', '#eab985'], [.75, .06, 1.7, '#e9b57f', '#db9a5e'], [.83, .05, 3.6, '#dd9d63', '#c98045']].forEach(([y, a, p, c1, c2]) => {
    const l = c.createLinearGradient(0, H * (y - a), 0, H); l.addColorStop(0, c1); l.addColorStop(1, c2); c.fillStyle = l;
    c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 60; i++) { const x = i / 60; c.lineTo(x * W, H * (y - a * Math.sin(x * 4.4 + p) - a * .35 * Math.sin(x * 9 + p * 2))); } c.lineTo(W, H); c.closePath(); c.fill(); });
}
/* Nuit étoilée : voie lactée, étoiles et silhouette d'un baobab */
function etoiles(c, W, H, u) {
  const r = rng(29); c.save();
  for (let i = 0; i < 26; i++) { const t = i / 25, x = W * (1.05 - t * .95), y = H * (-.05 + t * .72), R = (120 + r() * 120) * u, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(120,140,235,.10)' : 'rgba(214,160,230,.10)'); g.addColorStop(1, 'rgba(120,140,235,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, 2 * R, 2 * R); }
  const n = Math.round(W * H / (4200 * u * u)); for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H * .92, b = r(); c.fillStyle = `rgba(255,255,255,${.12 + b * b * .55})`; c.beginPath(); c.arc(x, y, (.6 + b * b * 1.7) * u, 0, 7); c.fill(); }
  [[.9, .1], [.07, .3], [.94, .42]].forEach(([x, y]) => { const X = x * W, Y = y * H, k = 13 * u; c.fillStyle = 'rgba(255,240,200,.9)'; c.beginPath(); for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, q = j % 2 ? k * .16 : k; c.lineTo(X + Math.cos(a) * q, Y + Math.sin(a) * q); } c.fill(); });
  /* baobab et sol */
  const land = W / H > 1.4, gy = Math.min(H * .87, H - (land ? 64 : 84) * u - 110 * u), k = (land ? .62 : .85) * u, X = W * .86; c.fillStyle = '#060a1c'; c.strokeStyle = '#060a1c'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, gy + 14 * u); c.quadraticCurveTo(W * .5, gy - 16 * u, W, gy + 6 * u); c.lineTo(W, H); c.lineTo(0, H); c.fill();
  c.beginPath(); c.moveTo(X - 44 * k, gy + 10 * u); c.quadraticCurveTo(X - 24 * k, gy - 60 * k, X - 32 * k, gy - 170 * k); c.lineTo(X + 32 * k, gy - 170 * k); c.quadraticCurveTo(X + 24 * k, gy - 60 * k, X + 46 * k, gy + 10 * u); c.fill();
  [[-28, -110, -70], [-14, -60, -110], [2, 6, -122], [16, 62, -104], [28, 112, -66]].forEach(([a, b, d]) => { c.lineWidth = 15 * k; c.beginPath(); c.moveTo(X + a * k, gy - 160 * k); c.quadraticCurveTo(X + a * 1.2 * k, gy - 200 * k, X + b * k, gy + (d - 160) * k); c.stroke();
    [-1, 0, 1].forEach(m => { const ex = X + (b + m * 32) * k, ey = gy + (d - 192 + Math.abs(m) * 12) * k; c.lineWidth = 6 * k; c.beginPath(); c.moveTo(X + b * k, gy + (d - 160) * k); c.lineTo(ex, ey); c.stroke(); c.beginPath(); c.ellipse(ex, ey, 30 * k, 11 * k, 0, 0, 7); c.fill(); }); });
  c.restore();
}
/* Feuillage : grandes feuilles dans deux angles */
function feuille(c, x, y, l, a, col, vein) {
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * .25, -l * .3, l * .75, -l * .26, l, 0); c.bezierCurveTo(l * .75, l * .26, l * .25, l * .3, 0, 0); c.fill();
  c.strokeStyle = vein; c.lineWidth = l * .008; c.beginPath(); c.moveTo(0, 0); c.lineTo(l * .96, 0); for (let i = 1; i < 8; i++) { const p = l * i / 8.5, d = l * .17 * Math.sin(Math.PI * i / 8.6); c.moveTo(p, 0); c.lineTo(p + d * .7, -d); c.moveTo(p, 0); c.lineTo(p + d * .7, d); } c.stroke(); c.restore();
}
function feuillage(c, W, H, u) {
  const L = 430 * u, v = 'rgba(214,240,200,.2)';
  [[1.02, -.02, 2.9, .95, '#155239'], [1.03, .02, 2.35, 1.05, '#1c6b49'], [.93, -.05, 1.95, .8, '#258158'], [1.04, .1, 2.65, .72, '#2f9366'], [-.03, 1.02, -.3, .8, '#155239'], [-.03, .97, -.85, .72, '#1c6b49'], [.05, 1.04, -.62, .6, '#258158']].forEach(([x, y, a, k, col]) => feuille(c, x * W, y * H, L * k, a, col, v));
  c.save(); c.globalAlpha = .9; feuille(c, W * 1.02, H * .03, L * .55, 2.5, '#c9952a', 'rgba(255,240,200,.45)'); c.restore();
}
/* Marbre blanc veiné d'or */
function marbre(c, W, H, u) {
  const r = rng(83); c.save(); c.lineCap = 'round';
  const vein = (x, y, a, n, w, col) => { for (let i = 0; i < n; i++) { const st = (26 + r() * 34) * u, nx = x + Math.cos(a) * st, ny = y + Math.sin(a) * st; c.strokeStyle = col; c.lineWidth = Math.max(.6 * u, w * (1 - i / n) * (.6 + r() * .8)); c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); x = nx; y = ny; a += (r() - .5) * .7; if (w > 1.6 * u && r() < .13) vein(x, y, a + (r() < .5 ? -1 : 1) * (.5 + r() * .5), Math.round(n * .4), w * .45, col); } };
  c.filter = `blur(${14 * u}px)`; for (let i = 0; i < 7; i++) vein(r() * W, -20 * u, 1 + r() * 1.1, 46, 46 * u, 'rgba(120,130,150,.10)');
  c.filter = 'none'; [[.62, 0, 1.05], [1, .22, 2.35], [0, .7, .5]].forEach(([x, y, a]) => vein(x * W, y * H, a, 44, 6 * u, 'rgba(196,146,40,.75)'));
  c.restore(); veil(c, W, H, 'rgba(252,251,248,.62)');
}
/* Vagues : l'Atlantique au large */
function vagues(c, W, H, u) {
  const cols = ['rgba(255,255,255,.05)', 'rgba(90,200,215,.14)', 'rgba(60,170,200,.2)', 'rgba(20,110,150,.45)', 'rgba(8,62,98,.75)'];
  cols.forEach((col, k) => { const y0 = H * (.6 + k * .075), a = (30 - k * 2) * u, L = W / (1.3 + k * .25); c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 8 * u) c.lineTo(x, y0 + Math.sin(x / L * 6.283 + k * 1.3) * a + Math.sin(x / L * 14 + k) * a * .25); c.lineTo(W, H); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 2 * u; c.beginPath(); for (let x = 0; x <= W; x += 8 * u) c[x ? 'lineTo' : 'moveTo'](x, y0 + Math.sin(x / L * 6.283 + k * 1.3) * a + Math.sin(x / L * 14 + k) * a * .25); c.stroke(); });
}
/* Zellige : étoiles à huit branches, comme les carreaux du Maghreb */
function zellige(c, W, H, u) {
  const s = 118 * u, star = (x, y, R, q, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, d = i % 2 ? R * q : R; c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } c.closePath(); c.fill(); };
  for (let y = 0, j = 0; y < H + s; y += s, j++) for (let x = 0, i = 0; x < W + s; x += s, i++) { const col = ['#1c5fa8', '#0f7c78', '#c8921d'][(i + 2 * j) % 3];
    star(x, y, s * .5, .765, col); star(x, y, s * .36, .765, '#fbf6ea'); star(x, y, s * .25, .765, col); star(x, y, s * .1, .765, '#fbf6ea');
    c.fillStyle = '#12305f'; c.save(); c.translate(x + s / 2, y + s / 2); c.rotate(Math.PI / 4); c.fillRect(-s * .12, -s * .12, s * .24, s * .24); c.restore(); }
}
/* Éclats d'or : halos de lumière flous */
function eclats(c, W, H, u) {
  const r = rng(47); for (let i = 0; i < 60; i++) { const x = r() * W, e = r(), y = e < .5 ? r() * H * .34 : H * (.66 + r() * .34), R = (10 + r() * r() * 74) * u, al = .06 + r() * .2, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(255,214,130,${al * .7})`); g.addColorStop(.82, `rgba(246,190,84,${al})`); g.addColorStop(1, 'rgba(246,190,84,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); }
}
/* Raphia : tressage serré */
function raphia(c, W, H, u) {
  const s = 45 * u; for (let y = 0, j = 0; y < H; y += s, j++) for (let x = 0, i = 0; x < W; x += s, i++) { const h = (i + j) % 2; for (let k = 0; k < 4; k++) { c.fillStyle = ['rgba(150,98,40,.20)', 'rgba(150,98,40,.11)', 'rgba(150,98,40,.16)', 'rgba(150,98,40,.08)'][k]; if (h) c.fillRect(x + 1.5 * u, y + k * s / 4 + 1 * u, s - 3 * u, s / 4 - 2 * u); else c.fillRect(x + k * s / 4 + 1 * u, y + 1.5 * u, s / 4 - 2 * u, s - 3 * u); } }
  veil(c, W, H, 'rgba(247,236,212,.7)');
}
/* Décor des trois styles d'origine : anneau et barre latérale */
const classicDecor = (c, W, H, u, th) => { c.strokeStyle = th.ring; c.lineWidth = 70 * u; c.beginPath(); c.arc(W - 40 * u, H + 30 * u, 300 * u, 0, Math.PI * 2); c.stroke(); c.fillStyle = th.bar; c.fillRect(0, 0, 16 * u, H); };
const kenteH = (W, H, u) => Math.max(46 * u, H * .052);

const THEMES = {
  ivoire: {nom: 'Ivoire', swatch: 'linear-gradient(135deg,#fdf8ec,#f3e3bd)', bg: ['#fdf9ef', '#f2e1b8'], glow: 'rgba(255,255,255,.85)', ink: '#102653', soft: '#6b5a32', author: '#102653',
    rule: '#DDA52B', mark: 'rgba(221,165,43,.24)', frame: 'rgba(184,134,30,.42)', ring: 'rgba(221,165,43,.16)', bar: '#DDA52B', pillBg: '#102653', pillInk: '#f3d48a', logoBg: '#102653', logoFg: '#ffffff', url: '#8a6410', decor: classicDecor},
  nuit: {nom: 'Bleu nuit', swatch: 'linear-gradient(135deg,#1d3f86,#0a1a3d)', bg: ['#17336f', '#0a1a3d'], glow: 'rgba(59,123,234,.28)', ink: '#ffffff', soft: '#c7d2e6', author: '#f3d48a',
    rule: '#DDA52B', mark: 'rgba(221,165,43,.2)', frame: 'rgba(221,165,43,.42)', ring: 'rgba(221,165,43,.13)', bar: '#DDA52B', pillBg: '#DDA52B', pillInk: '#102653', logoBg: '#ffffff', logoFg: '#102653', url: '#DDA52B', decor: classicDecor},
  or: {nom: 'Or', swatch: 'linear-gradient(135deg,#f0c55e,#c8921d)', bg: ['#f0c55e', '#c8921d'], glow: 'rgba(255,248,225,.55)', ink: '#102653', soft: '#4a3812', author: '#102653',
    rule: '#102653', mark: 'rgba(255,255,255,.34)', frame: 'rgba(16,38,83,.32)', ring: 'rgba(255,255,255,.2)', bar: '#102653', pillBg: '#102653', pillInk: '#f3d48a', logoBg: '#102653', logoFg: '#ffffff', url: '#102653', decor: classicDecor},
  kente: {nom: 'Kente', swatch: 'repeating-linear-gradient(90deg,#DDA52B 0 6px,#1f8a4c 6px 12px,#c0532b 12px 18px,#102653 18px 24px)', bg: ['#14306a', '#0a1a3d'], glow: 'rgba(59,123,234,.22)', ink: '#ffffff', soft: '#c7d2e6', author: '#f3d48a',
    rule: '#DDA52B', mark: 'rgba(221,165,43,.2)', frame: 'rgba(221,165,43,.4)', pillBg: '#DDA52B', pillInk: '#102653', logoBg: '#ffffff', logoFg: '#102653', url: '#DDA52B',
    decor: (c, W, H, u) => { const h = kenteH(W, H, u), pal = ['#DDA52B', '#1f8a4c', '#c0532b', '#0a1a3d']; kenteBand(c, 0, 4 * u, W, h, u, pal); kenteBand(c, 0, H - h - 4 * u, W, h, u, pal); }, marge: (W, H, u) => kenteH(W, H, u) + 4 * u},
  bogolan: {nom: 'Bogolan', swatch: 'radial-gradient(circle,#5b3a1e 1.6px,transparent 2.4px) 0 0/7px 7px,#efe3cc', bg: ['#f5ebd8', '#e4cfa6'], glow: 'rgba(255,255,255,.55)', ink: '#3b2412', soft: '#6e4a2a', author: '#3b2412',
    rule: '#a0522d', mark: 'rgba(91,58,30,.16)', frame: 'rgba(91,58,30,.35)', pillBg: '#3b2412', pillInk: '#f3d48a', logoBg: '#102653', logoFg: '#ffffff', url: '#8a4b1f',
    decor: (c, W, H, u) => { bogolan(c, W, H, u, 'rgba(91,58,30,.15)'); veil(c, W, H, 'rgba(245,235,216,.82)'); }},
  wax: {nom: 'Wax', swatch: 'radial-gradient(circle,transparent 2.5px,#f6c35b 3px,transparent 4.5px) 0 0/10px 10px,#0f4c5c', bg: ['#115566', '#0a2f3a'], glow: 'rgba(120,200,210,.15)', ink: '#ffffff', soft: '#cde3e6', author: '#f6c35b',
    rule: '#f39c34', mark: 'rgba(246,195,91,.22)', frame: 'rgba(246,195,91,.4)', pillBg: '#f39c34', pillInk: '#0a2f3a', logoBg: '#ffffff', logoFg: '#0f4c5c', url: '#f6c35b',
    decor: (c, W, H, u) => { wax(c, W, H, u, ['rgba(246,195,91,.17)', 'rgba(243,120,52,.15)', 'rgba(255,255,255,.08)']); veil(c, W, H, 'rgba(10,47,58,.72)'); }},
  savane: {nom: 'Savane', swatch: 'linear-gradient(180deg,#2b1640,#7a2e4a 55%,#e0783a)', bg: ['#2b1640', '#6d2a4a', '#d9733a'], vertical: true, glow: 'rgba(0,0,0,0)', ink: '#ffffff', soft: '#f3d9c6', author: '#ffd27a',
    rule: '#ffb347', mark: 'rgba(255,210,122,.2)', frame: 'rgba(255,210,122,.35)', pillBg: '#ffb347', pillInk: '#2b1640', logoBg: '#ffffff', logoFg: '#2b1640', url: '#ffd27a',
    decor: savane},
  emeraude: {nom: 'Émeraude', swatch: 'linear-gradient(135deg,#14704a,#0a2e1f)', bg: ['#14704a', '#0a2e1f'], glow: 'rgba(120,220,160,.18)', ink: '#ffffff', soft: '#cfe8da', author: '#f3d48a',
    rule: '#DDA52B', mark: 'rgba(221,165,43,.2)', frame: 'rgba(221,165,43,.45)', pillBg: '#DDA52B', pillInk: '#0a2e1f', logoBg: '#ffffff', logoFg: '#0a2e1f', url: '#DDA52B',
    decor: (c, W, H, u) => sawBorder(c, W, H, u, 'rgba(221,165,43,.9)', 22 * u), marge: (W, H, u) => 22 * u},
  terre: {nom: 'Terre', swatch: 'linear-gradient(135deg,#c65a30,#7d3216)', bg: ['#c65a30', '#7d3216'], glow: 'rgba(255,220,180,.22)', ink: '#fff8ee', soft: '#f6dcc4', author: '#fff1c9',
    rule: '#f3d48a', mark: 'rgba(255,241,201,.18)', frame: 'rgba(255,241,201,.4)', pillBg: '#fff1c9', pillInk: '#7d3216', logoBg: '#fff8ee', logoFg: '#7d3216', url: '#fff1c9',
    decor: (c, W, H, u) => { lattice(c, W, H, u, 'rgba(255,241,201,.09)'); sawBorder(c, W, H, u, 'rgba(255,241,201,.8)', 22 * u); }, marge: (W, H, u) => 22 * u},
  aube: {nom: 'Aube', photo: 1, swatch: 'linear-gradient(180deg,#f7d9d0,#fbe9cf 55%,#dd9d63 56%,#c98045)', bg: ['#f3cfcb', '#fae3cd', '#fdefd6'], vertical: true, glow: 'rgba(255,255,255,.35)', ink: '#4a2424', soft: '#6b3a22', author: '#4a2424',
    rule: '#c0532b', mark: 'rgba(192,83,43,.16)', frame: 'rgba(74,36,36,.3)', pillBg: '#4a2424', pillInk: '#fbe3c4', logoBg: '#102653', logoFg: '#ffffff', url: '#4a2424', decor: dunes},
  etoiles: {nom: 'Nuit étoilée', photo: 1, swatch: 'radial-gradient(circle at 30% 30%,#fff 1px,transparent 1.6px),radial-gradient(circle at 70% 55%,#fff 1px,transparent 1.8px),linear-gradient(180deg,#0b1236,#3b2a68)', bg: ['#080d28', '#1a1c52', '#4a2f6e'], vertical: true, glow: 'rgba(0,0,0,0)', ink: '#ffffff', soft: '#d5d3ee', author: '#ffd98a',
    rule: '#f3c55f', mark: 'rgba(243,197,95,.18)', frame: 'rgba(255,255,255,.28)', pillBg: '#f3c55f', pillInk: '#0b1236', logoBg: '#ffffff', logoFg: '#0b1236', url: '#ffd98a', decor: etoiles},
  feuillage: {nom: 'Feuillage', photo: 1, swatch: 'linear-gradient(135deg,#0c3a28 45%,#2f9366 46% 78%,#c9952a 79%)', bg: ['#0f4530', '#072418'], glow: 'rgba(120,220,160,.10)', ink: '#ffffff', soft: '#cfe8da', author: '#f3d48a',
    rule: '#DDA52B', mark: 'rgba(255,255,255,0)', frame: 'rgba(221,165,43,.4)', pillBg: '#DDA52B', pillInk: '#072418', logoBg: '#ffffff', logoFg: '#0a2e1f', url: '#f3d48a',
    decor: (c, W, H, u) => { feuillage(c, W, H, u); veil(c, W, H, 'rgba(7,36,24,.55)'); }},
  marbre: {nom: 'Marbre', swatch: 'linear-gradient(120deg,#fdfdfb 40%,#c49228 41% 44%,#eceef2 45%)', bg: ['#fdfdfb', '#eceef2'], glow: 'rgba(255,255,255,.8)', ink: '#1a2233', soft: '#5b6272', author: '#1a2233',
    rule: '#c49228', mark: 'rgba(196,146,40,.2)', frame: 'rgba(196,146,40,.55)', pillBg: '#1a2233', pillInk: '#f3d48a', logoBg: '#102653', logoFg: '#ffffff', url: '#86620f', decor: marbre},
  ocean: {nom: 'Océan', photo: 1, swatch: 'linear-gradient(180deg,#0e5a86 45%,#2ba0b8 46% 70%,#083e62 71%)', bg: ['#0a3d66', '#12719a', '#0a4a74'], vertical: true, glow: 'rgba(190,240,250,.22)', ink: '#ffffff', soft: '#d6edf4', author: '#ffe2a0',
    rule: '#ffd27a', mark: 'rgba(255,255,255,.14)', frame: 'rgba(255,255,255,.35)', pillBg: '#ffffff', pillInk: '#0a3d66', logoBg: '#ffffff', logoFg: '#0a3d66', url: '#ffe2a0', decor: vagues},
  zellige: {nom: 'Zellige', swatch: 'conic-gradient(#1c5fa8 0 25%,#fbf6ea 0 50%,#0f7c78 0 75%,#c8921d 0)', bg: ['#fbf6ea', '#f4ead2'], glow: 'rgba(255,255,255,0)', ink: '#12305f', soft: '#4c5b78', author: '#12305f',
    rule: '#c8921d', mark: 'rgba(200,146,29,.2)', frame: 'rgba(18,48,95,.35)', pillBg: '#12305f', pillInk: '#f6dc9c', logoBg: '#102653', logoFg: '#ffffff', url: '#86620f',
    decor: (c, W, H, u, th, F) => { zellige(c, W, H, u); if (PLEINES.includes(F)) return; const m = 58 * u; c.fillStyle = '#fbf6ea'; c.fillRect(m, m, W - 2 * m, H - 2 * m); c.strokeStyle = '#c8921d'; c.lineWidth = 4 * u; c.strokeRect(m, m, W - 2 * m, H - 2 * m); }, marge: (W, H, u, F) => PLEINES.includes(F) ? 0 : 40 * u},
  eclats: {nom: "Éclats d'or", swatch: 'radial-gradient(circle at 35% 35%,#f6be54 4px,transparent 5px),radial-gradient(circle at 70% 65%,#b98420 5px,transparent 6px),#1b1408', bg: ['#2a1d0a', '#0e0a05'], glow: 'rgba(246,190,84,.22)', ink: '#fff8e8', soft: '#e2d1ab', author: '#f6cf7d',
    rule: '#f0b94a', mark: 'rgba(240,185,74,.18)', frame: 'rgba(240,185,74,.42)', pillBg: '#f0b94a', pillInk: '#1b1408', logoBg: '#fff8e8', logoFg: '#1b1408', url: '#f6cf7d', decor: eclats},
  raphia: {nom: 'Raphia', swatch: 'repeating-conic-gradient(#ecd9b0 0 25%,#d9bd85 0 50%) 0 0/9px 9px', bg: ['#f7ecd4', '#ecd6a8'], glow: 'rgba(255,255,255,.5)', ink: '#40260e', soft: '#6f4c24', author: '#40260e',
    rule: '#b3541e', mark: 'rgba(179,84,30,.16)', frame: 'rgba(64,38,14,.32)', pillBg: '#40260e', pillInk: '#f7dca6', logoBg: '#102653', logoFg: '#ffffff', url: '#7a4312', decor: raphia}
};
/* Formes : la même citation, dix mises en page */
const FORMES = {
  classique: ['Classique', 'Texte à gauche, cadre fin'],
  centre: ['Centrée', 'Tout au centre, ornement'],
  carte: ['Carte', 'Citation sur une carte claire'],
  magazine: ['Magazine', 'Grand guillemet, auteur en capitales'],
  arche: ['Arche', 'Texte dans une arche claire'],
  feuille: ['Feuille', 'Carte aux deux angles ronds'],
  billet: ['Billet', 'Comme un ticket à détacher'],
  voile: ['Voile', 'Panneau sombre et transparent'],
  bandeau: ['Bandeau', 'Bande de couleur à gauche'],
  cadre: ['Double cadre', 'Deux filets, coins décorés']
};
/* Formes à panneau clair ou sombre : le fond se voit tout autour */
const PLEINES = ['carte', 'arche', 'feuille', 'billet', 'voile'];
const CARD = {ink: '#102653', soft: '#6b5a32', author: '#102653', rule: '#DDA52B', mark: 'rgba(221,165,43,.24)', frame: 'rgba(184,134,30,.35)', pillBg: '#102653', pillInk: '#f3d48a', logoBg: '#102653', logoFg: '#ffffff', url: '#8a6410'};
const SOMBRE = {ink: '#ffffff', soft: '#d9dfec', author: '#f6cf7d', rule: '#f0b94a', mark: 'rgba(240,185,74,.18)', frame: 'rgba(255,255,255,.3)', pillBg: '#f0b94a', pillInk: '#0b1530', logoBg: '#ffffff', logoFg: '#0b1530', url: '#f6cf7d'};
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

const rrect = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
const ombre = (c, u, f) => { c.save(); c.shadowColor = 'rgba(0,0,0,.28)'; c.shadowBlur = 40 * u; c.shadowOffsetY = 14 * u; f(); c.restore(); };
const clair = h => { const n = parseInt(h.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 140; };
function drawQuote(c, W, H, q, o) {
  const th = THEMES[o.theme] || THEMES.ivoire, F = FORMES[o.forme] ? o.forme : 'classique', L = o.lang === 'en' ? 'en' : 'fr';
  const u = Math.sqrt(W * H) / 1080, land = W / H > 1.4;
  const P = (land ? 64 : 84) * u, M = th.marge ? th.marge(W, H, u, F) : 0;
  c.save();
  c.textBaseline = 'alphabetic';
  /* Fond, lueur, puis le motif du style */
  const g = th.vertical ? c.createLinearGradient(0, 0, 0, H) : c.createLinearGradient(0, 0, W, H);
  th.bg.forEach((col, i) => g.addColorStop(i / (th.bg.length - 1), col));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const r = c.createRadialGradient(W * .88, H * .06, 0, W * .88, H * .06, Math.max(W, H) * .75);
  r.addColorStop(0, th.glow); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, W, H);
  if (th.decor) th.decor(c, W, H, u, th, F);
  let pal = th, box = {l: P + 14 * u, r: W - P, t: P + 6 * u + M, b: H - P - M}, al = 'left';
  if (F === 'classique') {
    const fi = 34 * u; c.strokeStyle = th.frame; c.lineWidth = 2 * u;
    if (!M) { c.beginPath(); c.roundRect ? c.roundRect(fi + 10 * u, fi, W - 2 * fi - 10 * u, H - 2 * fi, 22 * u) : c.rect(fi + 10 * u, fi, W - 2 * fi - 10 * u, H - 2 * fi); c.stroke(); }
    c.fillStyle = th.mark; c.font = `italic 600 ${(land ? 220 : 280) * u}px ${SERIF}`; c.textAlign = 'right';
    c.fillText(L === 'fr' ? '»' : '”', W - P + 4 * u, P + M + (L === 'fr' ? (land ? 118 : 150) : (land ? 200 : 255)) * u); c.textAlign = 'left';
  } else if (F === 'centre') {
    al = 'center'; box = {l: P + 10 * u, r: W - P - 10 * u, t: P + 6 * u + M, b: H - P - M, orn: true};
  } else if (F === 'carte') {
    const ci = (land ? 44 : 64) * u + M, cw = W - 2 * ci, ch = H - 2 * ci, rad = 30 * u;
    c.save(); c.shadowColor = 'rgba(0,0,0,.28)'; c.shadowBlur = 40 * u; c.shadowOffsetY = 14 * u; c.fillStyle = '#fffdf8';
    c.beginPath(); c.roundRect ? c.roundRect(ci, ci, cw, ch, rad) : c.rect(ci, ci, cw, ch); c.fill(); c.restore();
    c.fillStyle = th.rule === '#102653' ? '#DDA52B' : th.rule; c.fillRect(ci, ci + rad, 9 * u, ch - 2 * rad);
    pal = CARD; const pi = (land ? 40 : 56) * u; box = {l: ci + pi + 6 * u, r: ci + cw - pi, t: ci + pi - 10 * u, b: ci + ch - pi + 10 * u};
    c.fillStyle = CARD.mark; c.font = `italic 600 ${(land ? 170 : 230) * u}px ${SERIF}`; c.textAlign = 'right';
    c.fillText(L === 'fr' ? '»' : '”', box.r + 6 * u, box.t + (L === 'fr' ? (land ? 90 : 120) : (land ? 150 : 200)) * u); c.textAlign = 'left';
  } else if (F === 'magazine') {
    box.mag = true;
  } else if (F === 'arche') {
    /* En paysage, l'arche se couche : grands arrondis à gauche et à droite */
    const ci = (land ? 34 : 58) * u + M, x = ci, y = ci, w = W - 2 * ci, h = H - 2 * ci, R = land ? h * .3 : Math.min(w / 2, h * .36);
    const path = (d) => { c.beginPath(); if (land) { rrect(c, x + d, y + d, w - 2 * d, h - 2 * d, R - d); return; } c.moveTo(x + d, y + h - d); c.lineTo(x + d, y + R); c.ellipse(x + w / 2, y + R, w / 2 - d, R - d, 0, Math.PI, 0); c.lineTo(x + w - d, y + h - d); c.closePath(); };
    ombre(c, u, () => { c.fillStyle = '#fffdf8'; path(0); c.fill(); }); c.strokeStyle = '#DDA52B'; c.lineWidth = 2.5 * u; path(15 * u); c.stroke();
    pal = CARD; al = 'center'; box = {l: x + (land ? 90 : 74) * u, r: x + w - (land ? 90 : 74) * u, t: y + (land ? 40 : R * .42) * (land ? u : 1), b: y + h - (land ? 40 : 52) * u, orn: true};
  } else if (F === 'feuille') {
    const ci = (land ? 40 : 58) * u + M, w = W - 2 * ci, h = H - 2 * ci, R = Math.min(w, h) * .2, p = (land ? 52 : 66) * u;
    ombre(c, u, () => { c.fillStyle = '#fffdf8'; rrect(c, ci, ci, w, h, [R, 14 * u, R, 14 * u]); c.fill(); }); c.strokeStyle = 'rgba(221,165,43,.8)'; c.lineWidth = 2.5 * u; rrect(c, ci + 14 * u, ci + 14 * u, w - 28 * u, h - 28 * u, [R - 14 * u, 6 * u, R - 14 * u, 6 * u]); c.stroke();
    pal = CARD; box = {l: ci + p, r: ci + w - p, t: ci + p, b: ci + h - p + 6 * u};
  } else if (F === 'billet') {
    const ci = (land ? 40 : 60) * u + M, w = W - 2 * ci, h = H - 2 * ci, p = (land ? 44 : 58) * u, n = 24 * u, b = ci + h - p + 10 * u, ny = b - 92 * u;
    ombre(c, u, () => { c.fillStyle = '#fffdf8'; c.beginPath(); const q = 22 * u; c.moveTo(ci + q, ci); c.lineTo(ci + w - q, ci); c.arcTo(ci + w, ci, ci + w, ci + q, q); c.lineTo(ci + w, ny - n); c.arc(ci + w, ny, n, -Math.PI / 2, Math.PI / 2, true); c.lineTo(ci + w, ci + h - q); c.arcTo(ci + w, ci + h, ci + w - q, ci + h, q); c.lineTo(ci + q, ci + h); c.arcTo(ci, ci + h, ci, ci + h - q, q); c.lineTo(ci, ny + n); c.arc(ci, ny, n, Math.PI / 2, -Math.PI / 2, true); c.lineTo(ci, ci + q); c.arcTo(ci, ci, ci + q, ci, q); c.closePath(); c.fill(); });
    c.save(); c.setLineDash([10 * u, 10 * u]); c.strokeStyle = '#b9a57a'; c.lineWidth = 3 * u; c.beginPath(); c.moveTo(ci + n + 14 * u, ny); c.lineTo(ci + w - n - 14 * u, ny); c.stroke(); c.restore();
    pal = CARD; box = {l: ci + p, r: ci + w - p, t: ci + p - 6 * u, b, sansTrait: true};
  } else if (F === 'voile') {
    const ci = (land ? 36 : 54) * u + M, w = W - 2 * ci, h = H - 2 * ci, p = (land ? 44 : 58) * u;
    c.fillStyle = 'rgba(8,16,40,.8)'; rrect(c, ci, ci, w, h, 34 * u); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2 * u; rrect(c, ci, ci, w, h, 34 * u); c.stroke();
    pal = SOMBRE; box = {l: ci + p, r: ci + w - p, t: ci + p - 4 * u, b: ci + h - p + 6 * u};
  } else if (F === 'bandeau') {
    const bw = (land ? 132 : 150) * u; c.fillStyle = th.rule; c.fillRect(0, 0, bw, H); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(bw, 0, 5 * u, H);
    c.fillStyle = clair(th.rule) ? '#102653' : '#ffffff'; c.font = `italic 600 ${190 * u}px ${SERIF}`; c.textAlign = 'center'; c.fillText(L === 'fr' ? '«' : '“', bw / 2 - 2 * u, P + M + (L === 'fr' ? 110 : 160) * u);
    [0, 1, 2].forEach(i => { const y = H - P - M - 14 * u - i * 34 * u; c.beginPath(); c.moveTo(bw / 2, y - 11 * u); c.lineTo(bw / 2 + 11 * u, y); c.lineTo(bw / 2, y + 11 * u); c.lineTo(bw / 2 - 11 * u, y); c.closePath(); c.fill(); }); c.textAlign = 'left';
    box.l = bw + (land ? 52 : 58) * u;
  } else if (F === 'cadre') {
    const a = 26 * u + M, b = 44 * u + M; c.strokeStyle = th.rule; c.lineWidth = 4 * u; c.strokeRect(a, a, W - 2 * a, H - 2 * a); c.lineWidth = 1.6 * u; c.strokeRect(b, b, W - 2 * b, H - 2 * b);
    [[a, a], [W - a, a], [a, H - a], [W - a, H - a]].forEach(([x, y]) => { if (!th.photo) { c.fillStyle = th.bg[y > H / 2 ? th.bg.length - 1 : 0]; c.fillRect(x - 24 * u, y - 24 * u, 48 * u, 48 * u); } [[20, th.rule], [10, th.bg[0]], [5, th.rule]].forEach(([d, col]) => { d *= u; c.fillStyle = col; c.beginPath(); c.moveTo(x, y - d); c.lineTo(x + d, y); c.lineTo(x, y + d); c.lineTo(x - d, y); c.closePath(); c.fill(); }); });
    al = 'center'; box = {l: b + 44 * u, r: W - b - 44 * u, t: b + (land ? 30 : 48) * u, b: H - b - (land ? 26 : 42) * u, orn: true};
  }
  quoteContent(c, W, H, u, q, o, pal, box, al, land);
  c.restore();
}

/* Le texte : étiquette, citation à la plus grande taille qui tient, auteur, contexte, puis le pied (logo, nom, adresse) */
function quoteContent(c, W, H, u, q, o, th, box, al, land) {
  const L = o.lang === 'en' ? 'en' : 'fr', tr = T[L], tall = H / W > 1.5, mid = (box.l + box.r) / 2, ctr = al === 'center';
  const left = box.l, right = box.r, X = ctr ? mid : left;
  let top = box.t;
  if (o.tag) {
    c.font = `800 ${21 * u}px ${SANS}`; const sp = 3.2 * u, tw = spacedW(c, tr.tag, sp), ph = 46 * u, pw = tw + 44 * u, px = ctr ? mid - pw / 2 : left;
    c.fillStyle = th.pillBg; c.beginPath(); c.roundRect ? c.roundRect(px, top, pw, ph, ph / 2) : c.rect(px, top, pw, ph); c.fill();
    c.fillStyle = th.pillInk; spaced(c, tr.tag, px + 22 * u, top + ph / 2 + 7.5 * u, sp);
    top += ph;
  }
  const fh = 66 * u, fy = box.b - fh;
  c.strokeStyle = th.frame; c.lineWidth = 1.5 * u; c.beginPath();
  if (ctr) { c.moveTo(mid - 120 * u, fy - 26 * u); c.lineTo(mid + 120 * u, fy - 26 * u); } else { c.moveTo(left, fy - 26 * u); c.lineTo(right, fy - 26 * u); }
  if (!box.sansTrait) c.stroke();
  const sub = ctr && o.url ? tr.sub + '  ·  ' + o.url : tr.sub;
  c.font = `800 ${31 * u}px ${SANS}`; const nw = c.measureText('SYX Africa').width; c.font = `500 ${19 * u}px ${SANS}`; const sw = c.measureText(sub).width;
  const gx = ctr ? mid - (fh + 18 * u + Math.max(nw, sw)) / 2 : left;
  drawLogo(c, gx, fy, fh, th.logoBg, th.logoFg);
  c.fillStyle = th.ink; c.font = `800 ${31 * u}px ${SANS}`; c.fillText('SYX Africa', gx + fh + 18 * u, fy + 30 * u);
  c.fillStyle = th.soft; c.font = `500 ${19 * u}px ${SANS}`; c.fillText(sub, gx + fh + 18 * u, fy + 58 * u);
  if (o.url && !ctr) { c.font = `700 ${21 * u}px ${SANS}`; c.fillStyle = th.url; c.textAlign = 'right'; c.fillText(o.url, right, fy + 44 * u); c.textAlign = 'left'; }

  const text = prep(L === 'en' ? q.texte_en || q.texte_fr : q.texte_fr, L);
  let auteur = (L === 'en' ? q.auteur_en || q.auteur_fr : q.auteur_fr) || '';
  const ctx = ((L === 'en' ? q.contexte_en || q.contexte_fr : q.contexte_fr) || '').replace(/'/g, '’');
  const magH = box.mag ? (land ? 120 : 190) * u : 0;
  if (box.mag) auteur = auteur.toUpperCase();
  const ornH = box.orn ? (land ? 30 : 46) * u : 0;
  const zoneT = top + (o.tag ? 44 : land ? 24 : 70) * u + magH + ornH, zoneB = fy - 26 * u - (land ? 34 : 50) * u, maxW = right - left - (land ? 0 : 6 * u);
  const aS = (tall ? 38 : land ? 27 : 34) * u * (box.mag ? .82 : 1), cS = (tall ? 26 : land ? 19 : 23) * u, aSp = box.mag ? 3 * u : 0;
  c.font = `${box.mag ? 800 : 700} ${aS}px ${SANS}`; const aLines = wrap(c, auteur, maxW);
  c.font = `italic 500 ${cS}px ${SERIF}`; const cLines = ctx ? wrap(c, ctx, maxW) : [];
  const tail = (land ? 26 : 38) * u + 5 * u + (land ? 20 : 28) * u + aLines.length * aS * 1.2 + (cLines.length ? 8 * u + cLines.length * cS * 1.35 : 0);
  let size = (tall ? 84 : land ? 58 : 74) * u, lines, lh;
  for (; size > 22 * u; size -= 2 * u) {
    c.font = `italic 500 ${size}px ${SERIF}`; lines = balanced(c, text, maxW); lh = size * 1.32;
    if (lines.length * lh + tail <= zoneB - zoneT) break;
  }
  const block = lines.length * lh + tail;
  const blockT = zoneT + Math.max(0, (zoneB - zoneT - block) * (box.mag ? .3 : .46));
  let y = blockT + size * .95;
  /* Magazine : grand guillemet plein juste au-dessus du texte. Centrée : petit ornement d'or. */
  if (box.mag) { c.fillStyle = th.rule; c.font = `italic 700 ${(land ? 230 : 340) * u}px ${SERIF}`; c.fillText(L === 'fr' ? '«' : '“', left - 10 * u, blockT + (L === 'fr' ? 4 : 120 * (land ? .68 : 1)) * u); }
  if (box.orn) { const oy = blockT - ornH * .45, d = 8 * u; c.fillStyle = th.rule; c.fillRect(mid - 90 * u, oy - 1 * u, 66 * u, 2 * u); c.fillRect(mid + 24 * u, oy - 1 * u, 66 * u, 2 * u);
    c.beginPath(); c.moveTo(mid, oy - d); c.lineTo(mid + d, oy); c.lineTo(mid, oy + d); c.lineTo(mid - d, oy); c.closePath(); c.fill();
    c.globalAlpha = .55; [-1, 1].forEach(k => { c.beginPath(); c.arc(mid + k * 16 * u, oy, 2.6 * u, 0, 7); c.fill(); }); c.globalAlpha = 1; }
  c.textAlign = ctr ? 'center' : 'left';
  c.fillStyle = th.ink; c.font = `italic 500 ${size}px ${SERIF}`;
  lines.forEach(l => { c.fillText(l, X, y); y += lh; });
  y += (land ? 26 : 38) * u - lh + size * .3;
  c.fillStyle = th.rule;
  if (ctr) { const d = 7 * u; c.fillRect(mid - 64 * u, y + 1.5 * u, 46 * u, 2 * u); c.fillRect(mid + 18 * u, y + 1.5 * u, 46 * u, 2 * u); c.beginPath(); c.moveTo(mid, y + 2.5 * u - d); c.lineTo(mid + d, y + 2.5 * u); c.lineTo(mid, y + 2.5 * u + d); c.lineTo(mid - d, y + 2.5 * u); c.closePath(); c.fill(); }
  else c.fillRect(left, y, 76 * u, 5 * u);
  y += 5 * u + (land ? 20 : 28) * u;
  c.fillStyle = th.author; c.font = `${box.mag ? 800 : 700} ${aS}px ${SANS}`;
  aLines.forEach(l => { y += aS; if (aSp) { c.textAlign = 'left'; spaced(c, l, ctr ? mid - spacedW(c, l, aSp) / 2 : left, y, aSp); c.textAlign = ctr ? 'center' : 'left'; } else c.fillText(l, X, y); y += aS * .2; });
  if (cLines.length) { y += 8 * u; c.fillStyle = th.soft; c.font = `italic 500 ${cS}px ${SERIF}`; cLines.forEach(l => { y += cS; c.fillText(l, X, y); y += cS * .35; }); }
  c.textAlign = 'left';
}

/* ============ Échéances en image (bouton « Partager » du bloc « Échéances à venir », dans index.html) ============ */
const MODELES = {
  kente: {nom: 'Kente', th: 'kente'},
  photo: {nom: 'Photo bleu nuit', th: 'nuit', forme: 'photo'},
  photoclair: {nom: 'Photo ivoire', th: 'ivoire', forme: 'photo'},
  calendrier: {nom: 'Calendrier ivoire', th: 'ivoire', date: 'feuillet'},
  calterre: {nom: 'Calendrier terre', th: 'terre', date: 'feuillet'},
  billet: {nom: 'Billet wax', th: 'wax', forme: 'billet', date: 'nu'},
  zellige: {nom: 'Carte zellige', th: 'zellige', forme: 'carte'},
  savane: {nom: 'Savane', th: 'savane'},
  etoiles: {nom: 'Nuit étoilée', th: 'etoiles'},
  feuillage: {nom: 'Feuillage', th: 'feuillage'},
  emeraude: {nom: 'Émeraude', th: 'emeraude'},
  ocean: {nom: 'Calendrier océan', th: 'ocean', date: 'feuillet'},
  bogolan: {nom: 'Bogolan', th: 'bogolan'},
  eclats: {nom: "Éclats d'or", th: 'eclats'},
  aube: {nom: 'Calendrier aube', th: 'aube', date: 'feuillet'}
};
/* Photos du site, avec le point à garder au centre quand l'image est rognée. eleve-orientation n'y est pas : sa licence exige un crédit. */
const PHOTOS = {Bourse: ['etudier', .42], Concours: ['groupe-ordinateur', .42], Prix: ['hero-afrique', .3], Agriculture: ['agriculture', .45], 'Actualité': ['campus', .5]};
const photos = {};
const photoDe = type => { const n = (PHOTOS[type] || ['forum-emploi', .5])[0];
  return photos[n] = photos[n] || new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => { delete photos[n]; r(null); }; i.src = `../img/${n}-1200.webp`; }); };

/* Le contenu, dans la zone `z` : étiquette, titre à la plus grande taille qui tient, organisme, date limite, pied avec l'adresse du site */
function corpsEcheance(c, u, e, th, z, mode) {
  const {l, r} = z, top = z.t, ph = 58 * u, etiq = e.type.toUpperCase();
  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  c.font = `800 ${27 * u}px ${SANS}`; const sp = 3 * u, tw = spacedW(c, etiq, sp);
  c.fillStyle = th.pillBg; rrect(c, l, top, tw + 52 * u, ph, ph / 2); c.fill();
  c.fillStyle = th.pillInk; spaced(c, etiq, l + 26 * u, top + ph / 2 + 9.5 * u, sp);
  /* Pied */
  const fh = 72 * u, fy = z.b - fh;
  drawLogo(c, l, fy, fh, th.logoBg, th.logoFg);
  c.fillStyle = th.ink; c.font = `800 ${34 * u}px ${SANS}`; c.fillText('SYX Africa', l + fh + 18 * u, fy + 47 * u);
  c.fillStyle = th.url; c.font = `800 ${40 * u}px ${SANS}`; c.textAlign = 'right'; c.fillText('syxafrica.com', r, fy + 49 * u); c.textAlign = 'left';
  /* Date limite : cartouche plein, feuillet de calendrier, ou texte seul sous le pointillé du billet */
  const lib = 'DATE LIMITE' + (e.note ? ' (' + e.note.toUpperCase() + ')' : ''), bh = (mode === 'feuillet' ? 262 : 172) * u, by = fy - 44 * u - bh;
  const ecrire = (texte, x, y, taille, max, pol = 800) => { let t = taille; do { c.font = `${pol} ${t}px ${SANS}`; t -= 2 * u; } while (c.measureText(texte).width > max && t > 16 * u); c.fillText(texte, x, y); };
  if (mode === 'feuillet') {
    const fw = 236 * u, tx = l + fw + 40 * u;
    ombre(c, u, () => { c.fillStyle = '#fffdf8'; rrect(c, l, by, fw, bh, 22 * u); c.fill(); });
    c.save(); rrect(c, l, by, fw, bh, 22 * u); c.clip(); c.fillStyle = '#c0392b'; c.fillRect(l, by, fw, 74 * u); c.restore();
    c.textAlign = 'center'; c.fillStyle = '#ffffff'; ecrire(e.mois.toUpperCase(), l + fw / 2, by + 52 * u, 32 * u, fw - 28 * u);
    c.fillStyle = '#102653'; ecrire(e.jour, l + fw / 2, by + 224 * u, 160 * u, fw - 24 * u); c.textAlign = 'left';
    [.28, .72].forEach(k => { c.fillStyle = '#d9dee8'; rrect(c, l + fw * k - 6 * u, by - 14 * u, 12 * u, 34 * u, 6 * u); c.fill(); });
    c.fillStyle = th.url; ecrire(lib, tx, by + 88 * u, 28 * u, r - tx);
    c.fillStyle = th.ink; ecrire(e.semaine, tx, by + 146 * u, 46 * u, r - tx, 700); ecrire(e.date, tx, by + 210 * u, 56 * u, r - tx);
  } else {
    const nu = mode === 'nu', px = nu ? 0 : 36 * u;
    if (!nu) { c.fillStyle = th.rule; rrect(c, l, by, r - l, bh, 24 * u); c.fill(); }
    c.fillStyle = nu ? th.url : th.cart || '#102653'; c.font = `800 ${25 * u}px ${SANS}`; spaced(c, lib, l + px, by + 54 * u, 3 * u);
    c.fillStyle = nu ? th.ink : th.cart || '#102653'; ecrire(e.date, l + px, by + 132 * u, 76 * u, r - l - 2 * px);
  }
  const zT = top + ph + 44 * u, zB = by - 44 * u, titre = String(e.titre).replace(/'/g, '’').replace(/ ([!?;:»])/g, '\u00A0$1');
  const ss = 32 * u; c.font = `500 ${ss}px ${SANS}`; const sous = e.sous ? wrap(c, String(e.sous).replace(/'/g, '’'), r - l).slice(0, 2) : [], sh = sous.length ? 22 * u + sous.length * ss * 1.3 : 0;
  let size = 96 * u, lignes;
  for (; ; size -= 2 * u) { c.font = `800 ${size}px ${SANS}`; lignes = balanced(c, titre, r - l);
    if (size <= 26 * u || (lignes.length * size * 1.14 + sh <= zB - zT && lignes.every(t => c.measureText(t).width <= r - l))) break; }
  let y = zT + Math.max(0, (zB - zT - lignes.length * size * 1.14 - sh) / 2) + size * .86;
  c.fillStyle = th.ink; lignes.forEach(t => { c.fillText(t, l, y); y += size * 1.14; });
  if (sous.length) { y += 22 * u - size * .86 + ss * .9; c.fillStyle = th.soft; c.font = `500 ${ss}px ${SANS}`; sous.forEach(t => { c.fillText(t, l, y); y += ss * 1.3; }); }
}
/* e : {titre, sous, type, date, jour, mois, semaine, note}. echelle : 1 pour l'image, moins pour une vignette. `encore` : faux si un autre dessin a été demandé entre-temps. */
async function drawEcheance(cv, e, fmt, modele, echelle = 1, encore = () => true) {
  const M = MODELES[modele] || MODELES.kente, th = {...THEMES[M.th]}, [W, H] = FMTS[fmt] || FMTS.carre;
  const im = M.forme === 'photo' ? await photoDe(e.type) : null; await fontsReady;
  if (!encore()) return;
  cv.width = Math.round(W * echelle); cv.height = Math.round(H * echelle);
  const c = cv.getContext('2d'), u = Math.sqrt(W * H) / 1080, P = 84 * u; c.scale(echelle, echelle);
  if (M.th === 'bogolan') th.cart = '#fff3dc'; // sur la terre cuite, le bleu nuit ne se lirait pas
  const g = th.vertical ? c.createLinearGradient(0, 0, 0, H) : c.createLinearGradient(0, 0, W, H);
  th.bg.forEach((col, i) => g.addColorStop(i / (th.bg.length - 1), col)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (M.forme === 'photo') {
    const hp = H * (H > W * 1.4 ? .42 : .37);
    if (im) { const k = Math.max(W / im.width, hp / im.height), sw = W / k, sh = hp / k, f = (PHOTOS[e.type] || [0, .5])[1];
      c.drawImage(im, Math.min(im.width - sw, Math.max(0, im.width * f - sw / 2)), (im.height - sh) * .3, sw, sh, 0, 0, W, hp); }
    c.fillStyle = th.rule; c.fillRect(0, hp, W, 10 * u);
    corpsEcheance(c, u, e, th, {l: P, r: W - P, t: hp - 24 * u, b: H - P * .62}, M.date);
    return;
  }
  if (th.decor && M.th !== 'ivoire') th.decor(c, W, H, u, th, M.forme === 'carte' || M.forme === 'billet' ? 'carte' : 'classique');
  if (M.th === 'ivoire') sawBorder(c, W, H, u, 'rgba(200,146,29,.75)', 22 * u);
  if (M.forme) {
    const ci = 56 * u, w = W - 2 * ci, h = H - 2 * ci, p = 58 * u, b = ci + h - p * .8, ny = b - (72 + 44 + 172) * u - 14 * u, n = 26 * u, q = 26 * u;
    ombre(c, u, () => { c.fillStyle = '#fffdf8';
      if (M.forme === 'carte') rrect(c, ci, ci, w, h, 34 * u);
      else { c.beginPath(); c.moveTo(ci + q, ci); c.arcTo(ci + w, ci, ci + w, ci + q, q); c.lineTo(ci + w, ny - n); c.arc(ci + w, ny, n, -Math.PI / 2, Math.PI / 2, true); c.arcTo(ci + w, ci + h, ci + w - q, ci + h, q); c.arcTo(ci, ci + h, ci, ci + h - q, q); c.lineTo(ci, ny + n); c.arc(ci, ny, n, Math.PI / 2, -Math.PI / 2, true); c.arcTo(ci, ci, ci + q, ci, q); c.closePath(); }
      c.fill(); });
    if (M.forme === 'billet') { c.save(); c.setLineDash([12 * u, 12 * u]); c.strokeStyle = '#b9a57a'; c.lineWidth = 3 * u; c.beginPath(); c.moveTo(ci + n + 16 * u, ny); c.lineTo(ci + w - n - 16 * u, ny); c.stroke(); c.restore(); }
    corpsEcheance(c, u, e, CARD, {l: ci + p, r: ci + w - p, t: ci + p, b}, M.date);
    return;
  }
  const m = th.marge ? th.marge(W, H, u) : 0;
  corpsEcheance(c, u, e, th, {l: P, r: W - P, t: m + P * .8, b: H - m - P * .7}, M.date);
}
window.SYXVisuels = {echeance: drawEcheance, modeles: MODELES};

const slug = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const defUrl = () => { const h = location.hostname.replace(/^www\./, ''); return !h || h === 'localhost' || /^[\d.]+$/.test(h) ? 'syxafrica.com' : h; };
let Q = [], S = Object.assign({i: null, fmt: 'carre', theme: 'ivoire', forme: 'classique', lang: 'fr', tag: true, url: defUrl()}, store('syx-qx') || {});
if (!THEMES[S.theme]) S.theme = 'ivoire'; if (!FORMES[S.forme]) S.forme = 'classique';
const save = () => store('syx-qx', {fmt: S.fmt, theme: S.theme, forme: S.forme, lang: S.lang, tag: S.tag, url: S.url});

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
    <div><span class="lb">Forme</span><div class="qx-fo" id="qx-fo">${Object.entries(FORMES).map(([k, [n, d]]) => `<button type="button" data-fo="${k}"><i class="fo-${k}"></i><b>${n}</b><small>${d}</small></button>`).join('')}</div></div>
    <div><span class="lb">Fond</span><div class="qx-th" id="qx-th">${Object.entries(THEMES).map(([k, t]) => `<button type="button" data-th="${k}"><span style="background:${t.swatch}"></span>${t.nom}</button>`).join('')}</div></div>
    <div class="qx-row"><div><span class="lb">Langue</span><div class="seg" id="qx-l"><button type="button" data-l="fr">Français</button><button type="button" data-l="en">English</button></div></div>
     <label class="qx-ck" style="margin-top:18px"><input type="checkbox" id="qx-tag"> Afficher « Citation du jour »</label></div>
    <div><label class="lb" for="qx-url">Adresse écrite en bas de l'image</label><input type="text" id="qx-url" maxlength="40" placeholder="Laisser vide pour ne rien écrire"></div>
    <div class="qx-acts"><button class="btn gold" type="button" id="qx-dl">${ico('i-files')}Télécharger l'image</button><button class="btn navy" type="button" id="qx-sh">${ico('i-msg')}Partager</button><button class="btn line" type="button" id="qx-cp">Copier</button></div>
    <p class="muted sm qx-msg" id="qx-msg">L'image est fabriquée ici, sur votre appareil. Rien n'est publié.</p>
   </div></div>
   <details class="card qx-all" id="qx-all"><summary><span>Toutes les citations, dans ce format, cette forme et ce fond <span class="pill">${Q.length}</span></span>${ico('i-chev')}</summary><div class="qx-grid" id="qx-grid"></div></details>`;
  $('#qx-q').onchange = e => { S.i = +e.target.value; redraw(); };
  box.querySelectorAll('[data-qn]').forEach(b => b.onclick = () => { const n = +b.dataset.qn; S.i = n ? (S.i + n + Q.length) % Q.length : dayNo() % Q.length; redraw(); });
  box.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { S.fmt = b.dataset.f; save(); redraw(true); });
  box.querySelectorAll('[data-th]').forEach(b => b.onclick = () => { S.theme = b.dataset.th; save(); redraw(true); });
  box.querySelectorAll('[data-fo]').forEach(b => b.onclick = () => { S.forme = b.dataset.fo; save(); redraw(true); });
  box.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { S.lang = b.dataset.l; save(); redraw(true); });
  $('#qx-tag').onchange = e => { S.tag = e.target.checked; save(); redraw(true); };
  $('#qx-url').oninput = e => { S.url = e.target.value.trim(); save(); redraw(); clearTimeout(gT); gT = setTimeout(grid, 500); };
  $('#qx-all').ontoggle = () => { if ($('#qx-all').open) grid(); };
  $('#qx-dl').onclick = download; $('#qx-sh').onclick = share; $('#qx-cp').onclick = copy;
  if (!(navigator.canShare && window.File)) $('#qx-sh').title = 'Sur téléphone, ouvre WhatsApp, Facebook… Sur ordinateur, téléchargez l\'image.';
  redraw(true);
}
let gT;
const opts = () => ({theme: S.theme, forme: S.forme, lang: S.lang, tag: S.tag, url: S.url});
const render = (i, scale = 1) => { const [w, h] = FMTS[S.fmt]; const cv = document.createElement('canvas'); cv.width = Math.round(w * scale); cv.height = Math.round(h * scale); const c = cv.getContext('2d'); c.scale(scale, scale); drawQuote(c, w, h, Q[i], opts()); return cv; };
function redraw(all) {
  fontsReady.then(() => {
    const [w, h] = FMTS[S.fmt], cv = $('#qx-c'); if (!cv) return;
    cv.width = w; cv.height = h; drawQuote(cv.getContext('2d'), w, h, Q[S.i], opts());
    $('#qx-q').value = S.i;
    document.querySelectorAll('#qx-f [data-f]').forEach(b => b.classList.toggle('on', b.dataset.f === S.fmt));
    document.querySelectorAll('#qx-th [data-th]').forEach(b => b.classList.toggle('on', b.dataset.th === S.theme));
    document.querySelectorAll('#qx-fo [data-fo]').forEach(b => b.classList.toggle('on', b.dataset.fo === S.forme));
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
  ['partage', 'Lien du site', 'Ce que WhatsApp, Facebook et LinkedIn montrent quand on partage un lien vers une page.', 'img/partage.jpg', 1200, 630, '', 'partage'],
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
    <p class="muted sm" style="margin-top:14px">Les logos des sponsors et des employeurs se changent dans leur fiche : <a href="contenus.html#/collections/sponsors/entries/sponsors">Sponsors</a> · <a href="contenus.html#/collections/employeurs/entries/employeurs">Employeurs</a>. L'aperçu « Lien du site » sert aux liens d'offres partagés depuis le site ; celui de la simple adresse du site reste img/partage.jpg.</p>`;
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
