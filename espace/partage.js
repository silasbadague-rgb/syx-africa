/* SYX Africa : publier sur les réseaux une échéance ou une actualité.
   Utilisé par l'espace fondateur (admin/index.html) et par l'espace d'équipe (espace/index.html, poste « Chargé de communication »).
   Tout vient des fichiers publics de data/ : ce module n'appelle aucune adresse protégée et ne publie rien lui-même.
     SYXPartage.echeances(D, jour)   les dates limites, à partir des contenus lus
     SYXPartage.actualites(liste)    les actualités publiées, de la plus récente à la plus ancienne
     SYXPartage.ouvrir(x, site)      la fenêtre « Partager » : texte, WhatsApp, Facebook, image
     SYXPartage.monter(el, {...})    une liste complète avec ses filtres et ses boutons
     SYXPartage.dessin               les motifs et outils de dessin, repris par admin/visuels.js */
(() => {
'use strict';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const ICO = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/></svg>';
const SANS = '"Archivo", "Arial Narrow", system-ui, sans-serif';
const fontsReady = Promise.race([Promise.all([800, 700, 600, 500].map(p => document.fonts.load(`${p} 30px "Archivo"`).catch(() => {}))), new Promise(r => setTimeout(r, 5000))]);

/* ============ 1. Dessin ============ */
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
/* Formes à panneau clair ou sombre : le fond se voit tout autour */
const PLEINES = ['carte', 'arche', 'feuille', 'billet', 'voile'];
const CARD = {ink: '#102653', soft: '#6b5a32', author: '#102653', rule: '#DDA52B', mark: 'rgba(221,165,43,.24)', frame: 'rgba(184,134,30,.35)', pillBg: '#102653', pillInk: '#f3d48a', logoBg: '#102653', logoFg: '#ffffff', url: '#8a6410'};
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

/* ============ 2. Images à publier ============ */
/* Images par rubrique : des scènes originales, dessinées en 3D pour le site (img/partage/<rubrique>-<n>.webp), sans photo ni logo de tiers.
   Chaque scène a le nom affiché et les couleurs du texte qui la prolonge. s1, s2 et s3 prennent la scène de la rubrique du contenu partagé. */
const SCENES = {
  eco: [['Croissance', 'nuit'], ['Port', 'ocean'], ['Ville', 'ivoire']],
  finance: [['Épargne', 'emeraude'], ['Calcul', 'ivoire'], ['Banque', 'nuit']],
  sante: [['Cœur', 'ocean'], ['Pharmacie', 'aube'], ['Prévention', 'emeraude']],
  tech: [['Puce', 'nuit'], ['Code', 'ivoire'], ['Robot', 'terre']],
  sciences: [['ADN', 'ocean'], ['Laboratoire', 'ivoire'], ['Espace', 'nuit']],
  educ: [['Livres', 'nuit'], ['Crayons', 'terre'], ['Savoir', 'ivoire']],
  entrep: [['Fusée', 'nuit'], ['Idée', 'emeraude'], ['Boutique', 'aube']],
  env: [['Éoliennes', 'ocean'], ['Soleil', 'terre'], ['Planète', 'nuit']],
  agri: [['Champ', 'ocean'], ['Tracteur', 'ivoire'], ['Récolte', 'terre']],
  culture: [['Djembés', 'terre'], ['Football', 'emeraude'], ['Scène', 'nuit']],
  arnaques: [['Protection', 'terre'], ['Alerte', 'ivoire'], ['Hameçon', 'ocean']],
  concours: [['Trophée', 'nuit'], ['Podium', 'ivoire'], ['Épreuve', 'emeraude']],
  resultats: [['Médaille', 'emeraude'], ['Liste', 'nuit'], ['Cible', 'ivoire']],
  bourses: [['Bourse', 'emeraude'], ['Voyage', 'ocean'], ['Diplôme', 'nuit']],
  emplois: [['Mallette', 'ivoire'], ['Bureau', 'nuit'], ['Chantier', 'ocean']]
};
/* La couleur unie qui prolonge le sol de chaque scène */
const SOLS = {nuit: '#12306a', ocean: '#0d5a7c', ivoire: '#f4e6c9', emeraude: '#11583c', terre: '#a34a26', aube: '#f0c4a8'};
const DOMAINE = {Bourse: 'bourses', Concours: 'concours', Prix: 'concours', Agriculture: 'agri', Stage: 'emplois', Emploi: 'emplois', 'Jeunes diplômés': 'emplois', Offre: 'emplois'};
const rubDe = x => SCENES[x.r] ? x.r : DOMAINE[x.k] || null;
const MODELES = {
  p1: {photo: 1}, p2: {photo: 2}, p3: {photo: 3},
  s1: {scene: 1}, s2: {scene: 2}, s3: {scene: 3},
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
const PHOTOS = {Bourse: ['etudier', .42], Concours: ['groupe-ordinateur', .42], Prix: ['hero-afrique', .3], Agriculture: ['agriculture', .45], 'Actualité': ['campus', .5],
  'Économie': ['hero-afrique', .3], Bourses: ['etudier', .42], 'Résultats': ['campus', .5], 'Alerte arnaque': ['groupe-ordinateur', .42]};
const photos = {};
const charger = n => photos[n] = photos[n] || new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => { delete photos[n]; r(null); }; i.src = `../img/${n}.webp`; });
const photoDe = type => charger((PHOTOS[type] || ['forum-emploi', .5])[0] + '-1200');
/* Vraies photos : fichier img/photos/<nom>.webp, point à garder au centre (0 à 1, en largeur et en hauteur), crédit à afficher, mise en page.
   La licence, l'auteur et la page d'origine de chaque photo sont dans img/photos/credits.json. */
const PHOTOS_RUB = {
/*PHOTOS*/
};
const STYLES = {plein: ['Plein cadre', 'nuit'], ivoire: ['Ivoire et kente', 'ivoire'], biais: ['Coupe en biais', 'emeraude']};
const photosDe = rub => PHOTOS_RUB[rub] || [];
/* Le modèle existe-t-il pour cette rubrique ? */
const dispo = (k, rub) => MODELES[k].photo ? !!photosDe(rub)[MODELES[k].photo - 1] : MODELES[k].scene ? !!SCENES[rub] : true;
function corpsPhoto(c, u, e, W, H, im, [, fx, fy, credit, style]) {
  const haut = H > W * 1.4, th = THEMES[STYLES[style][1]], sol = {plein: '#0c1f47', ivoire: '#fbf4e2', biais: '#0f4a34'}[style], hi = H * (haut ? .52 : .53), hp = style === 'plein' ? H : hi + (style === 'biais' ? 40 * u : 0);
  c.fillStyle = sol; c.fillRect(0, 0, W, H);
  if (im) { const k = Math.max(W / im.width, hp / im.height), sw = W / k, sh = hp / k, borne = (v, m) => Math.min(m, Math.max(0, v));
    c.imageSmoothingQuality = 'high'; c.drawImage(im, borne(im.width * fx - sw / 2, im.width - sw), borne(im.height * fy - sh / 2, im.height - sh), sw, sh, 0, 0, W, hp); }
  const v = c.createLinearGradient(0, 0, 0, 190 * u); v.addColorStop(0, 'rgba(6,15,36,.45)'); v.addColorStop(1, 'rgba(6,15,36,0)'); c.fillStyle = v; c.fillRect(0, 0, W, 190 * u);
  if (style === 'plein') { const f = c.createLinearGradient(0, H * .28, 0, H); [[0, '00'], [.3, '8c'], [.48, 'd9'], [1, 'fa']].forEach(([p, a]) => f.addColorStop(p, sol + a)); c.fillStyle = f; c.fillRect(0, H * .28, W, H); }
  if (style === 'ivoire') { const h = 26 * u; c.save(); c.beginPath(); c.rect(0, hi - h, W, h); c.clip(); kenteBand(c, 0, hi - h, W, h, u * .55, ['#DDA52B', '#1f8a4c', '#c0532b', '#0a1a3d']); c.restore(); }
  if (style === 'biais') { c.fillStyle = th.rule; c.beginPath(); c.moveTo(0, hi - 64 * u); c.lineTo(W, hi + 18 * u); c.lineTo(W, hi + 60 * u); c.lineTo(0, hi + 60 * u); c.fill(); c.fillStyle = sol; c.beginPath(); c.moveTo(0, hi - 52 * u); c.lineTo(W, hi + 30 * u); c.lineTo(W, H); c.lineTo(0, H); c.fill(); }
  if (credit) { c.save(); c.translate(W - 14 * u, (style === 'plein' ? H * .42 : hi - 70 * u)); c.rotate(-Math.PI / 2); c.font = `600 ${17 * u}px ${SANS}`; c.fillStyle = 'rgba(255,255,255,.92)'; c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 6 * u; c.fillText('Photo : ' + credit, 0, 0); c.restore(); }
  textes(c, u, e, {...th, ...(style === 'plein' ? {pillBg: '#DDA52B', pillInk: '#102653'} : {})}, W, H, hi + (style === 'biais' ? 40 * u : style === 'ivoire' ? 34 * u : 0), sol, true);
}
const nomModele = (k, rub) => MODELES[k].photo ? STYLES[photosDe(rub)[MODELES[k].photo - 1][4]][0] : MODELES[k].scene ? SCENES[rub][MODELES[k].scene - 1][0] : MODELES[k].nom;
/* Une scène de rubrique : l'illustration en haut, fondue dans un aplat qui porte le titre */
function corpsScene(c, u, e, th, W, H, im, sol, miroir) {
  const haut = H > W * 1.4, hi = H * (haut ? .47 : .54), y0 = (haut ? 92 : 0) * u;
  c.fillStyle = sol; c.fillRect(0, 0, W, H);
  if (im) { const hv = hi - y0, k = Math.max(W / im.width, hv / im.height), sw = W / k, sh = hv / k, sx = (im.width - sw) / 2, sy = (im.height - sh) * .35;
    /* En statut, le décor est prolongé vers le haut pour laisser l'étiquette au-dessus des objets : en miroir s'il a des étoiles ou un fil, sinon par la couleur du bord */
    if (y0 && miroir) { c.save(); c.translate(0, y0 + 1); c.scale(1, -1); c.drawImage(im, sx, sy, sw, y0 / k, 0, 0, W, y0 + 1); c.restore(); }
    else if (y0) { const b = document.createElement('canvas'); b.width = 16; b.height = 1; b.getContext('2d').drawImage(im, sx, sy, sw, 2, 0, 0, 16, 1); c.imageSmoothingQuality = 'high'; c.drawImage(b, .5, 0, 15, 1, 0, 0, W, y0 + 1); }
    c.drawImage(im, sx, sy, sw, sh, 0, y0, W, hv); }
  const f = c.createLinearGradient(0, hi * .74, 0, hi); f.addColorStop(0, sol + '00'); f.addColorStop(.75, sol + 'e6'); f.addColorStop(1, sol); c.fillStyle = f; c.fillRect(0, hi * .74, W, hi * .26 + 2);
  textes(c, u, e, th, W, H, hi, sol);
}
/* Étiquette sur l'image, puis titre, date ou source et pied dans la partie basse, à partir de `hi` */
function textes(c, u, e, th, W, H, hi, sol, surPhoto) {
  const haut = H > W * 1.4, l = 72 * u, r = W - l;
  const top = (haut ? 84 : 44) * u, ph = 58 * u, etiq = (e.rub === 'env' ? 'Environnement' : e.type).toUpperCase(), sp = 3 * u;
  c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.font = `800 ${27 * u}px ${SANS}`; const tw = spacedW(c, etiq, sp);
  c.fillStyle = th.pillBg; rrect(c, l, top, tw + 52 * u, ph, ph / 2); c.fill(); c.fillStyle = th.pillInk; spaced(c, etiq, l + 26 * u, top + ph / 2 + 9.5 * u, sp);
  if (e.actu && haut) { c.fillStyle = surPhoto ? '#ffffff' : th.ink; c.font = `700 ${28 * u}px ${SANS}`; c.textAlign = 'right'; c.fillText(e.court, r, top + ph / 2 + 10 * u); c.textAlign = 'left'; }
  /* Pied, posé sur une frise dorée */
  const n = Math.round(W / (30 * u)), pas = W / n; c.fillStyle = th.rule;
  for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(i * pas, H); c.lineTo((i + .5) * pas, H - 20 * u); c.lineTo((i + 1) * pas, H); c.fill(); }
  const fh = 66 * u, fy = H - (haut ? 84 : 44) * u - fh;
  drawLogo(c, l, fy, fh, th.logoBg, th.logoFg);
  c.fillStyle = th.ink; c.font = `800 ${32 * u}px ${SANS}`; c.fillText('SYX Africa', l + fh + 16 * u, fy + 44 * u);
  c.fillStyle = th.url; c.font = `800 ${40 * u}px ${SANS}`; c.textAlign = 'right'; c.fillText('syxafrica.com', r, fy + 46 * u); c.textAlign = 'left';
  /* Date limite, ou source et date de l'article, sur une seule ligne */
  const lib = e.actu ? 'SOURCE' : 'DATE LIMITE', bh = 88 * u, by = fy - 28 * u - bh, val = e.actu ? e.source : e.date + (e.note ? ' (' + e.note + ')' : '');
  c.fillStyle = th.rule; rrect(c, l, by, r - l, bh, 20 * u); c.fill(); c.fillStyle = '#102653'; if (sol === SOLS.aube) c.fillStyle = '#ffffff';
  c.font = `800 ${23 * u}px ${SANS}`; const lw = spacedW(c, lib, sp); spaced(c, lib, l + 28 * u, by + 53 * u, sp);
  let t = 50 * u, dw = 0;
  if (e.actu && !haut) { c.font = `700 ${26 * u}px ${SANS}`; dw = c.measureText(e.court).width + 24 * u; c.textAlign = 'right'; c.fillText(e.court, r - 28 * u, by + 53 * u); c.textAlign = 'left'; }
  const max = r - l - lw - 84 * u - dw; do { c.font = `800 ${t}px ${SANS}`; t -= 2 * u; } while (c.measureText(val).width > max && t > 18 * u); c.fillText(val, l + lw + 56 * u, by + bh / 2 + t * .37);
  /* Titre à la plus grande taille qui tient, puis l'organisme ou le résumé s'il reste de la place. Jamais de phrase coupée. */
  const zT = hi - (haut ? 10 : 26) * u, zB = by - 30 * u, propre = x => String(x).replace(/'/g, '’').replace(/ ([!?;:»%€$])|(?<=\d) (?=\d{3}(?!\d))/g, (m, a) => '\u00A0' + (a || '')), titre = propre(e.titre);
  const essais = e.actu ? [...(e.resumes || []).map(x => [x, haut ? 36 : 30, haut ? 60 : 52]), ['', 34, 30]] : [...(e.sous ? [[e.sous, 32, 44]] : []), ['', 32, 30]];
  let size, L, S, ss, sh;
  for (const [x, k, mini] of essais) {
    ss = k * u; c.font = `500 ${ss}px ${SANS}`; S = x ? wrap(c, propre(x), r - l) : []; sh = S.length ? 16 * u + S.length * ss * 1.3 : 0; let ok = false;
    for (size = (haut ? 100 : 84) * u; ; size -= 2 * u) { c.font = `800 ${size}px ${SANS}`; L = balanced(c, titre, r - l);
      ok = L.length * size * 1.12 + sh <= zB - zT && L.every(y => c.measureText(y).width <= r - l); if (ok || size <= mini * u) break; }
    if (ok) break;
  }
  let y = zT + Math.max(0, (zB - zT - L.length * size * 1.12 - sh) / 2) + size * .86;
  c.fillStyle = th.ink; L.forEach(x => { c.fillText(x, l, y); y += size * 1.12; });
  if (S.length) { y += 16 * u - size * .86 + ss * .9; c.fillStyle = th.soft; c.font = `500 ${ss}px ${SANS}`; S.forEach(x => { c.fillText(x, l, y); y += ss * 1.3; }); }
}

/* Le contenu, dans la zone `z` : étiquette, titre à la plus grande taille qui tient, organisme, date limite, pied avec l'adresse du site */
function corpsEcheance(c, u, e, th, z, mode) {
  const {l, r} = z, top = z.t, ph = 58 * u, etiq = e.type.toUpperCase();
  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  c.font = `800 ${27 * u}px ${SANS}`; const sp = 3 * u, tw = spacedW(c, etiq, sp);
  c.fillStyle = th.pillBg; rrect(c, l, top, tw + 52 * u, ph, ph / 2); c.fill();
  c.fillStyle = th.pillInk; spaced(c, etiq, l + 26 * u, top + ph / 2 + 9.5 * u, sp);
  /* Actualité : la date de l'article, en face de l'étiquette (le feuillet la montre déjà) */
  if (e.actu && mode !== 'feuillet') { c.fillStyle = z.surPhoto ? th.ink : th.soft; c.font = `600 ${27 * u}px ${SANS}`; c.textAlign = 'right'; c.fillText(e.date, r, top + ph / 2 + (z.surPhoto ? 40 : 9.5) * u); c.textAlign = 'left'; }
  /* Pied */
  const fh = 72 * u, fy = z.b - fh;
  drawLogo(c, l, fy, fh, th.logoBg, th.logoFg);
  c.fillStyle = th.ink; c.font = `800 ${34 * u}px ${SANS}`; c.fillText('SYX Africa', l + fh + 18 * u, fy + 47 * u);
  c.fillStyle = th.url; c.font = `800 ${40 * u}px ${SANS}`; c.textAlign = 'right'; c.fillText('syxafrica.com', r, fy + 49 * u); c.textAlign = 'left';
  /* Date limite : cartouche plein, feuillet de calendrier, ou texte seul sous le pointillé du billet */
  const lib = e.actu ? 'SOURCE' : 'DATE LIMITE' + (e.note ? ' (' + e.note.toUpperCase() + ')' : ''), bh = (mode === 'feuillet' ? 262 : e.actu ? 138 : 172) * u, by = fy - 44 * u - bh;
  const ecrire = (texte, x, y, taille, max, pol = 800) => { let t = taille; do { c.font = `${pol} ${t}px ${SANS}`; t -= 2 * u; } while (c.measureText(texte).width > max && t > 16 * u); c.fillText(texte, x, y); };
  if (mode === 'feuillet') {
    const fw = 236 * u, tx = l + fw + 40 * u;
    ombre(c, u, () => { c.fillStyle = '#fffdf8'; rrect(c, l, by, fw, bh, 22 * u); c.fill(); });
    c.save(); rrect(c, l, by, fw, bh, 22 * u); c.clip(); c.fillStyle = '#c0392b'; c.fillRect(l, by, fw, 74 * u); c.restore();
    c.textAlign = 'center'; c.fillStyle = '#ffffff'; ecrire(e.mois.toUpperCase(), l + fw / 2, by + 52 * u, 32 * u, fw - 28 * u);
    c.fillStyle = '#102653'; ecrire(e.jour, l + fw / 2, by + 224 * u, 160 * u, fw - 24 * u); c.textAlign = 'left';
    [.28, .72].forEach(k => { c.fillStyle = '#d9dee8'; rrect(c, l + fw * k - 6 * u, by - 14 * u, 12 * u, 34 * u, 6 * u); c.fill(); });
    c.fillStyle = th.url; ecrire(e.actu ? 'SOURCE : ' + e.source : lib, tx, by + 88 * u, 28 * u, r - tx);
    c.fillStyle = th.ink; ecrire(e.semaine, tx, by + 146 * u, 46 * u, r - tx, 700); ecrire(e.date, tx, by + 210 * u, 56 * u, r - tx);
  } else {
    const nu = mode === 'nu', px = nu ? 0 : 36 * u;
    if (!nu) { c.fillStyle = th.rule; rrect(c, l, by, r - l, bh, 24 * u); c.fill(); }
    c.fillStyle = nu ? th.url : th.cart || '#102653'; c.font = `800 ${25 * u}px ${SANS}`; spaced(c, lib, l + px, by + (e.actu ? 46 : 54) * u, 3 * u);
    c.fillStyle = nu ? th.ink : th.cart || '#102653'; ecrire(e.actu ? e.source : e.date, l + px, by + (e.actu ? 104 : 132) * u, (e.actu ? 50 : 76) * u, r - l - 2 * px);
  }
  const zT = top + ph + (e.actu && z.surPhoto ? 52 : 44) * u, zB = by - 44 * u, titre = String(e.titre).replace(/'/g, '’').replace(/ ([!?;:»])|(?<=\d) (?=\d{3}(?!\d))/g, (m, a) => '\u00A0' + (a || ''));
  /* Le texte sous le titre : l'organisme, ou pour une actualité le plus long des résumés qui tient. Jamais de phrase coupée. */
  const essais = e.actu ? [...(e.resumes || []).map(t => [t, 34, 50]), ...(e.resumes || []).slice(-1).map(t => [t, 29, 44]), ['', 34, 26]] : [[e.sous || '', 32, 26]];
  let size, lignes, sous, ss, sh;
  for (const [t, k, mini] of essais) {
    ss = k * u; c.font = `500 ${ss}px ${SANS}`; sous = t ? wrap(c, String(t).replace(/'/g, '’').replace(/ ([!?;:»%€$])|(?<=\d) (?=\d{3}(?!\d))/g, (m, a) => '\u00A0' + (a || '')), r - l) : []; if (!e.actu) sous = sous.slice(0, 2);
    sh = sous.length ? 22 * u + sous.length * ss * 1.3 : 0; let tient = false;
    for (size = (e.actu ? 80 : 96) * u; ; size -= 2 * u) { c.font = `800 ${size}px ${SANS}`; lignes = balanced(c, titre, r - l);
      tient = lignes.length * size * 1.14 + sh <= zB - zT && lignes.every(t => c.measureText(t).width <= r - l); if (tient || size <= mini * u) break; }
    if (tient) break;
  }
  let y = zT + Math.max(0, (zB - zT - lignes.length * size * 1.14 - sh) / 2) + size * .86;
  c.fillStyle = th.ink; lignes.forEach(t => { c.fillText(t, l, y); y += size * 1.14; });
  if (sous.length) { y += 22 * u - size * .86 + ss * .9; c.fillStyle = th.soft; c.font = `500 ${ss}px ${SANS}`; sous.forEach(t => { c.fillText(t, l, y); y += ss * 1.3; }); }
}
/* e : {titre, sous, type, date, jour, mois, semaine, note}, et pour une actualité {actu, resumes, source}. echelle : 1 pour l'image, moins pour une vignette. `encore` : faux si un autre dessin a été demandé entre-temps. */
async function drawEcheance(cv, e, fmt, modele, echelle = 1, encore = () => true) {
  let M = MODELES[modele] || MODELES.kente; const [W, H] = FMTS[fmt] || FMTS.carre;
  if (M.photo) {
    const P = photosDe(e.rub)[M.photo - 1];
    if (!P) M = SCENES[e.rub] ? MODELES['s' + M.photo] : MODELES.kente;
    else {
      const im = await charger('photos/' + P[0]); await fontsReady; if (!encore()) return;
      cv.width = Math.round(W * echelle); cv.height = Math.round(H * echelle); const c = cv.getContext('2d'); c.scale(echelle, echelle);
      return corpsPhoto(c, Math.sqrt(W * H) / 1080, e, W, H, im, P);
    }
  }
  if (M.scene) {
    const S = SCENES[e.rub];
    if (!S) M = MODELES.kente;
    else {
      const im = await charger(`partage/${e.rub}-${M.scene}`); await fontsReady; if (!encore()) return;
      cv.width = Math.round(W * echelle); cv.height = Math.round(H * echelle); const c = cv.getContext('2d'), p = S[M.scene - 1][1]; c.scale(echelle, echelle);
      return corpsScene(c, Math.sqrt(W * H) / 1080, e, THEMES[p], W, H, im, SOLS[p], ['sciences-3', 'entrep-1', 'arnaques-3'].includes(e.rub + '-' + M.scene));
    }
  }
  const th = {...THEMES[M.th]};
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
    corpsEcheance(c, u, e, th, {l: P, r: W - P, t: hp - 24 * u, b: H - P * .62, surPhoto: true}, M.date);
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

/* ============ 3. Contenus à partager ============ */
/* Les liens mènent toujours au site en ligne, même depuis une version d'essai.
   Bourses, concours et actualités ont leur propre page ; les offres passent par /o/, qui ouvre la fiche. Quand le titre est déjà
   pris par un autre élément (« Comptable »), l'adresse mènerait au mauvais : le lien va alors à sa place dans la page de la rubrique. */
const SITE_URL = 'https://syxafrica.com';
const slugOf = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80); // même règle que functions/_pages.js
function lienFiche(rub, x, liste) {
  const page = rub === 'offres' ? 'emplois' : rub, g = slugOf(x.nom || x.nom_fr || x.titre_fr);
  const premiere = g && liste.find(y => !y.doublon_de && [y.nom, y.nom_fr, y.nom_en, y.titre_fr].some(n => n && slugOf(n) === g));
  if (premiere !== x) return `${SITE_URL}/${page}#${slugOf(x.nom_fr || x.titre_fr).slice(0, 50) + '-' + slugOf(String(x.lien || x.date_limite || '').slice(-28))}`; // même règle que ancre() dans functions/_pages.js
  return `${SITE_URL}/${['bourses', 'concours', 'actualites'].includes(rub) ? '' : 'o/'}${page}/${g}`;
}
const parse = s => { if (!s || !/^\d{4}-\d{2}-\d{2}/.test(s)) return null; const d = new Date(s.slice(0, 10) + 'T00:00:00'); return isNaN(d) ? null : d; };
const fmtD = (d, o = {day: 'numeric', month: 'long', year: 'numeric'}) => d.toLocaleDateString('fr-FR', o);
const dateLongue = d => fmtD(d).replace(/^1 /, '1er ');
/* Aujourd'hui à Douala (UTC+1 toute l'année), quel que soit le fuseau de l'appareil */
const aujourdhui = () => { const n = new Date(), d = new Date(+n + (60 + n.getTimezoneOffset()) * 6e4); d.setHours(0, 0, 0, 0); return d; };
const jours = (d, jour) => Math.round((d - jour) / 864e5);
const reste = n => n === 0 ? 'aujourd\'hui' : n === 1 ? 'demain' : `dans ${n} jours`;
let regions; try { regions = new Intl.DisplayNames(['fr'], {type: 'region'}); } catch (e) {}
const pays = c => c === 'XX' ? 'International' : (regions && /^[A-Z]{2}$/.test(c) ? regions.of(c) : c);
const L = (D, f) => (D[f] && Array.isArray(D[f].liste)) ? D[f].liste : [];
const RUBRIQUES = {eco: 'Économie', finance: 'Finance et actuariat', sante: 'Santé', tech: 'Technologie', sciences: 'Sciences', educ: 'Éducation', entrep: 'Entrepreneuriat', env: 'Environnement et énergie', agri: 'Agriculture', culture: 'Culture et sport', arnaques: 'Alerte arnaque', concours: 'Concours', resultats: 'Résultats', bourses: 'Bourses', emplois: 'Emploi'};

function echeances(D) {
  const out = [], B = L(D, 'bourses'), C = L(D, 'concours'), O = L(D, 'offres'), A = L(D, 'agriculture'), N = L(D, 'actualites');
  B.forEach(x => { const d = parse(x.date_limite); if (d && !x.cloturee) out.push({d, t: x.nom, k: 'Bourse', c: 'bourses', l: x.lien_date_limite || x.lien, u: lienFiche('bourses', x, B), ouv: x.date_ouverture, conf: x.date_a_confirmer}); });
  C.forEach(x => { const d = parse(x.date_limite); if (d) out.push({d, t: x.nom, k: x.type === 'prix' ? 'Prix' : 'Concours', c: 'concours', l: x.lien, u: lienFiche('concours', x, C), p: x.pays, ouv: x.ouverture}); });
  O.forEach(x => { const d = parse(x.date_limite); if (d && !x.en_continu) out.push({d, t: x.nom_fr, k: {stage: 'Stage', emploi: 'Emploi', jeunes: 'Jeunes diplômés'}[x.type] || 'Offre', c: 'offres', l: x.lien, o: x.organisme, u: lienFiche('offres', x, O), p: x.pays}); });
  A.forEach(x => { const d = parse(x.date_limite); if (d && !x.en_continu) out.push({d, t: x.nom_fr, k: 'Agriculture', c: 'agriculture', l: x.lien, o: x.organisme, u: lienFiche('agriculture', x, A), p: x.pays, ouv: x.ouverture}); });
  N.forEach(x => { const d = parse(x.date_limite); if (d) out.push({d, t: x.titre_fr, k: 'Actualité', r: x.rubrique, c: 'actualites', l: x.lien, o: x.source, u: lienFiche('actualites', x, N)}); });
  return out.sort((a, b) => a.d - b.d);
}
const actualites = N => N.filter(x => x.titre_fr && parse(x.date_iso)).map(x => ({actu: true, d: parse(x.date_iso), t: x.titre_fr, k: RUBRIQUES[x.rubrique] || 'Actualité', r: x.rubrique, c: 'actualites', l: x.lien, o: x.source || '', u: lienFiche('actualites', x, N), txt: x.texte_fr || '', fin: parse(x.date_limite)})).sort((a, b) => b.d - a.d);

/* Résumés possibles, du plus long au plus court, toujours en phrases entières */
function resumes(texte, max) {
  const ph = String(texte || '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?…»])\s+(?=[A-ZÀ-ÖØ-Þ«])/), out = [];
  for (let n = ph.length; n > 0; n--) { const t = ph.slice(0, n).join(' '); if (t.length <= max || n === 1) out.push(t); }
  return out.filter(Boolean);
}
/* La date plutôt que « plus que 3 jours » : une publication est souvent lue plusieurs jours après */
function texte(x) {
  if (x.actu) return [x.t, '', resumes(x.txt, 330)[0] || null, x.fin && x.fin >= aujourdhui() ? `\n⏰ Date limite : ${dateLongue(x.fin)}` : null, '', x.o ? `Source : ${x.o}, ${dateLongue(x.d)}` : null, 'À lire sur SYX Africa :', x.u].filter(l => l != null).join('\n');
  const ouv = parse(x.ouv), p = x.p || [];
  return [x.t, x.o || null, '', `⏰ Date limite : ${dateLongue(x.d)}${x.conf ? ' (à confirmer)' : ''}`,
    ouv && ouv > aujourdhui() ? `Ouverture des candidatures : ${dateLongue(ouv)}` : null,
    p.length && p.length <= 5 ? `Pays : ${p.map(pays).join(', ')}` : null,
    '', 'Toutes les informations, gratuitement, sur SYX Africa :', x.u].filter(l => l != null).join('\n');
}

/* ============ 4. Fenêtre « Partager » ============ */
const css = document.createElement('style');
css.textContent = `
#pxd{border:0;border-radius:20px;padding:0;max-width:880px;max-height:94vh;width:calc(100% - 24px);background:var(--card);color:var(--ink);box-shadow:0 30px 80px -20px rgba(16,38,83,.45)}
#pxd::backdrop{background:rgba(15,27,51,.45)}
#pxd h3{font-size:20px;color:var(--navy);margin:0}html.dark #pxd h3{color:var(--ink)}
#pxd .hd{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;padding:18px 22px 0}
#pxd .x{border:0;background:none;font-size:28px;line-height:1;cursor:pointer;color:var(--soft);padding:0 4px}
#pxd .co{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:22px;padding:14px 22px 22px}
#pxd h4{margin:0 0 6px;font-size:15px}#pxd .bl{border-top:1px solid var(--rule);padding-top:14px;margin-top:14px}
#pxd textarea{display:block;width:100%;min-height:196px;font:14px/1.5 system-ui,sans-serif;padding:11px 12px;border:1px solid var(--rule);border-radius:12px;background:var(--card);color:var(--ink);resize:vertical;box-sizing:border-box}
#pxd.actu textarea{min-height:300px}
#pxd p{margin:0 0 10px;font-size:13.5px;color:var(--soft)}
#pxd .bt{display:flex;gap:8px;flex-wrap:wrap}#pxd .bt .btn{font-size:13.5px;padding:9px 13px}
#pxd canvas{display:block;max-width:100%;max-height:380px;margin:0 auto 12px;border-radius:12px}
#pxd .mo{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin:0 0 14px}
#pxd h5{margin:0 0 6px;font-size:13px;color:var(--soft)}#pxd .mo.th{grid-template-columns:repeat(3,minmax(0,1fr))}
#pxd .mo button{padding:0;border:0;border-radius:8px;background:var(--tint);cursor:pointer;overflow:hidden;line-height:0;aspect-ratio:1;outline-offset:2px}
#pxd .mo button.on{outline:3px solid var(--navy)}html.dark #pxd .mo button.on{outline-color:var(--gold)}
#pxd .mo canvas{width:100%;height:100%;max-height:none;margin:0;border-radius:0}
#pxd .ms{min-height:21px;margin:12px 0 0;font-weight:650;color:var(--ok)}#pxd .ms.bad{color:var(--bad)}
.px-seg{display:inline-flex;background:var(--card);border:1px solid var(--rule);border-radius:12px;padding:3px}#pxd .px-seg{margin-bottom:12px}
.px-seg button{border:0;background:none;padding:7px 12px;border-radius:9px;font:600 13px system-ui,sans-serif;color:var(--soft);cursor:pointer}
.px-seg button.on{background:var(--navy);color:#fff}html.dark .px-seg button.on{background:var(--gold);color:var(--navy2)}
.px-bar{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 12px;align-items:center}
.px-bar input,.px-bar select{font:14px system-ui,sans-serif;padding:9px 12px;border:1px solid var(--rule);border-radius:12px;background:var(--card);color:var(--ink);min-width:0}.px-bar input{flex:1 1 220px}
.px-l{padding:6px}.px-r{display:grid;grid-template-columns:58px minmax(0,1fr) auto;gap:14px;align-items:center;padding:10px 14px;border-radius:12px}.px-r:hover{background:var(--tint)}
.px-j{border-radius:12px;border:1px solid var(--rule);text-align:center;padding:6px 0;background:var(--card);line-height:1.1}.px-j b{display:block;font-family:var(--disp);font-size:22px}.px-j span{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--soft);font-weight:700}
.px-r a.t{font-weight:600;color:inherit;text-decoration:none}.px-r a.t:hover,.px-r a.t:focus-visible{text-decoration:underline;text-underline-offset:3px}
.px-m{font-size:13px;color:var(--soft);display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:3px}
.px-a{display:flex;gap:6px;align-items:center}
.px-b{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:36px;padding:0 13px;border:0;border-radius:10px;background:var(--navy);color:#fff;font:650 13px system-ui,sans-serif;cursor:pointer}html.dark .px-b{background:var(--gold);color:var(--navy2)}
.px-e{font-size:13px;font-weight:600;color:var(--soft)}
.px-plus{display:block;margin:8px auto;border:1px dashed var(--rule);border-radius:12px;background:none;color:var(--soft);font:600 14px system-ui,sans-serif;padding:10px 18px;cursor:pointer}
.px-v{padding:22px;text-align:center;color:var(--soft)}
@media (max-width:760px){#pxd textarea{min-height:262px}#pxd.actu textarea{min-height:340px}#pxd .co{grid-template-columns:minmax(0,1fr);padding:12px 16px 18px}#pxd .hd{padding:16px 16px 0}#pxd .bt .btn{flex:1 1 100%;justify-content:center}#pxd .ms{position:sticky;bottom:0;background:var(--card);padding:8px 0}
  .px-r{grid-template-columns:50px minmax(0,1fr) auto;gap:10px;padding:10px 6px}.px-a{flex-direction:column}.px-b svg{display:none}.px-b{padding:0 10px}}
`;
document.head.appendChild(css);

const infosDe = x => ({rub: rubDe(x), actu: !!x.actu, titre: x.t, sous: x.o || '', source: x.o || 'SYX Africa', resumes: x.actu ? resumes(x.txt, 330) : null, type: x.k, date: dateLongue(x.d), court: fmtD(x.d, {day: 'numeric', month: 'short', year: 'numeric'}).replace(/^1 /, '1er '), jour: String(x.d.getDate()), mois: fmtD(x.d, {month: 'long'}), semaine: fmtD(x.d, {weekday: 'long'}).replace(/^./, m => m.toUpperCase()), note: x.conf ? 'à confirmer' : ''});
/* Petite image d'un élément, pour une carte */
const apercu = (cv, x, modele = 's1') => drawEcheance(cv, infosDe(x), 'carre', modele, .5);

function ouvrir(x, site) {
  site = site || {};
  const vieux = document.getElementById('pxd'); if (vieux) vieux.remove();
  const https = u => /^https:\/\//.test(u || '') ? u : '', chaine = https(site.whatsapp_chaine), page = https(site.facebook);
  const rub = rubDe(x), bouton = k => `<button type="button" data-mo="${k}" title="${esc(nomModele(k, rub))}" aria-label="Modèle ${esc(nomModele(k, rub))}"><canvas></canvas></button>`;
  const d = document.createElement('dialog'); d.id = 'pxd'; if (x.actu) d.className = 'actu'; d.setAttribute('aria-labelledby', 'pxd-t');
  d.innerHTML = `<div class="hd"><h3 id="pxd-t">Partager : ${esc(x.t)}</h3><button class="x" type="button" data-a="fermer" aria-label="Fermer">×</button></div>
    <div class="co"><div><h4><label for="pxd-x">Le texte, que vous pouvez modifier</label></h4><textarea id="pxd-x" spellcheck="true"></textarea>
      <div class="bt" style="margin-top:8px"><button class="btn line" type="button" data-a="copier">Copier le texte</button></div>
      <div class="bl"><h4>WhatsApp</h4><p>Pour la chaîne : le texte est copié et la chaîne s'ouvre. Collez-le dans la zone de message, puis envoyez.</p>
        <div class="bt">${chaine ? `<a class="btn gold" href="${esc(chaine)}" target="_blank" rel="noopener" data-a="chaine">Copier et ouvrir la chaîne</a>` : ''}<a class="btn line" href="https://wa.me/" target="_blank" rel="noopener" data-a="wa">Envoyer à un contact ou un groupe</a></div></div>
      <div class="bl"><h4>Facebook</h4><p>Pour la page : le texte est copié et la page s'ouvre. Agissez au nom de la page, créez une publication, collez, puis publiez.</p>
        <div class="bt">${page ? `<a class="btn gold" href="${esc(page)}" target="_blank" rel="noopener" data-a="page">Copier et ouvrir la page</a>` : ''}<a class="btn line" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(x.u)}" target="_blank" rel="noopener">Partager sur mon profil</a></div></div></div>
    <div><h4>L'image, si vous en voulez une</h4><div class="px-seg"><button type="button" data-f="carre" class="on">Carré</button><button type="button" data-f="story">Statut WhatsApp</button></div>
      <canvas id="pxd-c" role="img" aria-label="Image à partager"></canvas>
      <p style="margin-bottom:8px">Choisissez un modèle : <b class="mn"></b></p>
      ${['p1', 's1'].map(k => { const L = [k, k[0] + 2, k[0] + 3].filter(m => dispo(m, rub)); return L.length ? `<h5>${k === 'p1' ? 'Vraies photos' : 'Illustrations du thème'}</h5><div class="mo th">${L.map(bouton).join('')}</div>` : ''; }).join('')}<h5>Pour tous les sujets</h5>
      <div class="mo">${Object.keys(MODELES).filter(k => !MODELES[k].scene && !MODELES[k].photo).map(bouton).join('')}</div>
      <div class="bt"><button class="btn line" type="button" data-a="image">Télécharger l'image</button><button class="btn line" type="button" data-a="envoyer" hidden>${ICO}Partager l'image et le texte</button></div>
      <p class="ms" role="status"></p></div></div>`;
  document.body.appendChild(d);
  const q = s => d.querySelector(s), zone = q('#pxd-x'), cv = q('#pxd-c'); let fmt = 'carre', modele = ['p1', 's1', 'kente'].find(k => dispo(k, rub)), tour = 0, pret = Promise.resolve();
  try { const m = localStorage.getItem('syx-partage-modele'); if (MODELES[m] && dispo(m, rub)) modele = m; } catch (e) {} // le dernier modèle choisi revient
  zone.value = texte(x);
  const dire = (t, bad) => { q('.ms').textContent = t; q('.ms').classList.toggle('bad', !!bad); };
  const pourWa = () => zone.value.replace(x.t, () => `*${x.t}*`); // le titre en gras, à la façon de WhatsApp
  /* Copie immédiate : le presse-papiers moderne échoue si l'onglet perd la main, or la chaîne ou la page s'ouvre aussitôt */
  const copier = t => { const z = document.createElement('textarea'); z.value = t; z.readOnly = true; z.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;min-height:0;opacity:0'; d.appendChild(z); z.focus({preventScroll: true}); z.setSelectionRange(0, t.length);
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} z.remove(); return ok; };
  const copie = (t, suite) => copier(t) ? dire(suite) : dire('La copie a été refusée. Sélectionnez le texte et copiez-le à la main.', true);
  const infos = infosDe(x);
  const dessiner = () => { const t = ++tour;
    d.querySelectorAll('[data-mo]').forEach(b => { const on = b.dataset.mo === modele; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    q('.mn').textContent = nomModele(modele, rub);
    pret = drawEcheance(cv, infos, fmt, modele, 1, () => t === tour); };
  /* Vignettes : une par une, pour que la fenêtre s'ouvre sans attendre */
  const vignettes = async () => { for (const b of d.querySelectorAll('[data-mo]')) { if (!d.open) return; await drawEcheance(b.firstChild, infos, 'carre', b.dataset.mo, .2); await new Promise(z => setTimeout(z)); } };
  const nom = () => `SYX-${x.actu ? 'actualite' : 'echeance'}-${slugOf(x.t).slice(0, 50)}-${MODELES[modele].scene || MODELES[modele].photo ? slugOf(nomModele(modele, rub)) : modele}-${fmt}.png`;
  const fichier = () => pret.then(() => new Promise(r => cv.toBlob(b => r(new File([b], nom(), {type: 'image/png'})), 'image/png')));
  const essai = window.File && new File(['x'], 'x.png', {type: 'image/png'});
  if (essai && navigator.canShare && navigator.canShare({files: [essai]})) q('[data-a="envoyer"]').hidden = false;
  d.onclick = e => {
    if (e.target === d) return d.close();
    const f = e.target.closest('[data-f]'); if (f) { fmt = f.dataset.f; d.querySelectorAll('[data-f]').forEach(b => b.classList.toggle('on', b === f)); dessiner(); return; }
    const mo = e.target.closest('[data-mo]'); if (mo) { modele = mo.dataset.mo; try { localStorage.setItem('syx-partage-modele', modele); } catch (e) {} dessiner(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'fermer') d.close();
    if (a === 'copier') copie(zone.value, 'Texte copié.');
    if (a === 'chaine') copie(pourWa(), 'Texte copié : collez-le dans la chaîne.');
    if (a === 'page') copie(zone.value, 'Texte copié : collez-le dans une nouvelle publication de la page.');
    if (a === 'wa') b.href = 'https://wa.me/?text=' + encodeURIComponent(pourWa());
    if (a === 'image') fichier().then(f => { const l = document.createElement('a'); l.href = URL.createObjectURL(f); l.download = f.name; d.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(l.href), 4000); dire('Image téléchargée.'); });
    if (a === 'envoyer') fichier().then(f => navigator.share({files: [f], text: pourWa()})).catch(e => { if (e.name !== 'AbortError') dire('Le partage n\'a pas marché. Téléchargez l\'image.', true); });
  };
  d.onclose = () => d.remove();
  d.showModal(); dessiner(); vignettes();
}

/* ============ 5. Liste à partager ============
   genre : 'echeances' ou 'actualites' ; items : ce que rendent les deux fonctions du même nom ; editer(x) : adresse du bouton Modifier (fondateur seulement). */
function monter(el, {genre, items, site, editer}) {
  const actu = genre === 'actualites', pas = 12; let n = pas, span = 30, mot = '', rub = '';
  const plat = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const rubs = [...new Set(items.map(x => x.k))].sort((a, b) => a.localeCompare(b, 'fr'));
  el.innerHTML = `<div class="px-bar"><input type="search" placeholder="${actu ? 'Chercher une actualité' : 'Chercher une échéance'}" aria-label="Chercher"><select aria-label="Rubrique"><option value="">Toutes les rubriques</option>${rubs.map(r => `<option>${esc(r)}</option>`).join('')}</select>${actu ? '' : '<div class="px-seg"><button type="button" data-d="7">7 jours</button><button type="button" data-d="30" class="on">30 jours</button><button type="button" data-d="90">3 mois</button></div>'}</div><div class="card px-l"></div>`;
  const zone = el.querySelector('.px-l'); let vus = [];
  const voir = () => {
    const J = aujourdhui();
    vus = items.filter(x => (actu || (jours(x.d, J) >= 0 && jours(x.d, J) <= span)) && (!rub || x.k === rub) && (!mot || plat(x.t + ' ' + x.o + ' ' + (x.txt || '')).includes(mot)));
    zone.innerHTML = vus.length ? vus.slice(0, n).map((x, i) => { const k = jours(x.d, J), fini = actu && x.fin && x.fin < J;
      return `<div class="px-r"><div class="px-j"><b>${x.d.getDate()}</b><span>${esc(fmtD(x.d, {month: 'short'}).replace('.', ''))}</span></div>
        <div><a class="t" href="${esc(x.u.slice(SITE_URL.length))}" target="_blank" rel="noopener" title="Voir sur le site">${esc(x.t)}</a><div class="px-m"><span class="pill">${esc(x.k)}</span>${actu ? (fini ? '<span class="pill bad">date limite passée</span>' : '') : `<span class="pill ${k <= 3 ? 'bad' : k <= 10 ? 'warn' : 'info'}">${reste(k)}</span>`}${x.o ? `<span>${esc(x.o)}</span>` : ''}</div></div>
        <div class="px-a"><button class="px-b" type="button" data-px="${i}" aria-label="Partager : ${esc(x.t)}">${ICO}Partager</button>${editer ? `<a class="px-e" href="${esc(editer(x))}">Modifier</a>` : ''}</div></div>`; }).join('') + (vus.length > n ? `<button class="px-plus" type="button">Afficher la suite (${vus.length - n})</button>` : '')
      : `<div class="px-v">${mot || rub ? 'Rien ne correspond à cette recherche.' : actu ? 'Aucune actualité publiée.' : `Aucune date limite dans les ${span} prochains jours.`}</div>`;
  };
  el.querySelector('input').oninput = e => { mot = plat(e.target.value.trim()); n = pas; voir(); };
  el.querySelector('select').onchange = e => { rub = e.target.value; n = pas; voir(); };
  el.onclick = e => {
    const s = e.target.closest('[data-d]'); if (s) { span = +s.dataset.d; n = pas; el.querySelectorAll('[data-d]').forEach(b => b.classList.toggle('on', b === s)); voir(); return; }
    if (e.target.closest('.px-plus')) { n += pas; voir(); return; }
    const b = e.target.closest('[data-px]'); if (b) ouvrir(vus[+b.dataset.px], site);
  };
  voir();
}

window.SYXPartage = {rubriques: Object.keys(SCENES), dessiner: (cv, x, fmt, modele, echelle) => drawEcheance(cv, infosDe(x), fmt, modele, echelle), SITE_URL, echeances, actualites, ouvrir, monter, apercu, dessin: {FMTS, THEMES, PLEINES, CARD, drawLogo, spaced, spacedW, wrap, balanced, rrect, ombre}};
})();
