/* « Atelier de messages » : le fondateur écrit, l'image se compose, il télécharge. Rien n'est publié, tout reste dans le navigateur.
   La taille des lettres est la plus grande qui laisse tenir le titre, le texte et la signature (fonction composer).
   Un style = un fond et une zone de texte (STYLES). Formats, logo et mise en lignes : espace/partage.js, comme « Citations en image ». */
(() => {
'use strict';
const box = document.querySelector('#msg-box'); if (!box) return;
const $ = s => box.querySelector(s);
const {FMTS, drawLogo, wrap, balanced} = window.SYXPartage.dessin;
const SERIF = '"Newsreader SYX", Georgia, "Times New Roman", serif', SANS = '"Archivo", "Arial Narrow", system-ui, sans-serif';
const police = new FontFace('Newsreader SYX', 'url(polices/newsreader.woff2)', {weight: '200 800'}); document.fonts.add(police);
const pret = Promise.race([Promise.all([police.load(), ...[600, 700, 800].map(p => document.fonts.load(`${p} 30px "Archivo"`))]).catch(() => {}), new Promise(r => setTimeout(r, 5000))]);
const garde = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };

/* ---- Modèles de textes : un point de départ, à réécrire ---- */
const TYPES = {
  merci: ['Remerciement', 'Merci', 'À ceux qui ont cru en SYX Africa quand ce n\'était encore qu\'une idée. À ceux qui ont partagé leurs réflexions, donné leur avis avec franchise et accompagné le lancement.\n\nChacun de vos retours a rendu ce projet meilleur. Cette plateforme est aussi la vôtre.\n\nLe travail continue, pour que chaque jeune Africain trouve sa place.'],
  annonce: ['Annonce', 'Une nouvelle étape', 'Écrivez ici ce qui change, à partir de quand, et ce que cela apporte à vos lecteurs.'],
  voeux: ['Vœux', 'Bonne année 2027', 'Que cette année vous ouvre les portes que vous attendez, et vous donne le courage de frapper aux autres.\n\nÀ vous, à vos familles et à tous ceux qui construisent leur avenir : mes vœux les plus sincères.'],
  bravo: ['Félicitations', 'Félicitations', 'Écrivez ici le nom de la personne ou de l\'équipe, ce qu\'elle a accompli, et pourquoi cela compte.'],
  opportunite: ['Opportunité', '', ''],
  citation: ['Citation', '', ''],
  libre: ['Message libre', '', '']
};

/* ---- Outils de dessin ---- */
const typo = t => String(t || '').replace(/'/g, '’').replace(/[ \u00a0]+([!?;])/g, '\u202F$1').replace(/[ \u00a0]+:/g, '\u00a0:').replace(/«\s*/g, '«\u202F').replace(/\s*»/g, '\u202F»').replace(/[ \t]+/g, ' ').trim();
const images = {};
const charger = src => images[src] || (images[src] = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => { delete images[src]; r(null); }; i.src = src; }));
const couvrir = (c, im, x, y, w, h, fx = .5, fy = .5) => { if (!im) return; const k = Math.max(w / im.width, h / im.height), sw = w / k, sh = h / k; c.drawImage(im, (im.width - sw) * fx, (im.height - sh) * fy, sw, sh, x, y, w, h); };
/* Le X du logo, en très grand et ton sur ton */
const grandX = (c, x, y, t, col) => { c.save(); c.translate(x, y); c.scale(t / 100, t / 100); c.strokeStyle = c.fillStyle = col; c.lineWidth = 17; c.beginPath(); c.moveTo(6, 94); c.lineTo(78, 22); c.moveTo(6, 6); c.lineTo(94, 94); c.stroke(); c.beginPath(); c.moveTo(58, 6); c.lineTo(94, 6); c.lineTo(94, 42); c.closePath(); c.fill(); c.restore(); };
/* Les carreaux du site : un carré = une forme simple */
const CARREAUX = [
  (c, t) => { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, t, 0, Math.PI / 2); c.closePath(); c.fill(); },
  (c, t) => { [0, t / 2].forEach(x => { c.beginPath(); c.arc(x, t / 2, t / 2, -Math.PI / 2, Math.PI / 2); c.fill(); }); },
  (c, t) => { c.lineWidth = t * .11; [.9, .62, .34].forEach(r => { c.beginPath(); c.arc(t, t, t * r, Math.PI, Math.PI * 1.5); c.stroke(); }); },
  (c, t) => { c.beginPath(); c.moveTo(t / 2, t * .08); c.lineTo(t * .92, t / 2); c.lineTo(t / 2, t * .92); c.lineTo(t * .08, t / 2); c.closePath(); c.moveTo(t / 2, t * .34); c.lineTo(t * .34, t / 2); c.lineTo(t / 2, t * .66); c.lineTo(t * .66, t / 2); c.closePath(); c.fill('evenodd'); },
  (c, t) => { c.beginPath(); c.moveTo(t * .1, 0); c.lineTo(t * .5, 0); c.lineTo(t * .95, t / 2); c.lineTo(t * .5, t); c.lineTo(t * .1, t); c.lineTo(t * .55, t / 2); c.closePath(); c.fill(); },
  (c, t) => { c.lineWidth = t * .26; c.beginPath(); c.moveTo(t * .1, t * .1); c.lineTo(t * .9, t * .9); c.moveTo(t * .9, t * .1); c.lineTo(t * .1, t * .9); c.save(); c.beginPath(); c.rect(0, 0, t, t); c.clip(); c.beginPath(); c.moveTo(0, 0); c.lineTo(t, t); c.moveTo(t, 0); c.lineTo(0, t); c.stroke(); c.restore(); },
  (c, t) => { c.beginPath(); c.arc(t / 2, t / 2, t * .4, 0, Math.PI * 2); c.moveTo(t * .66, t / 2); c.arc(t / 2, t / 2, t * .16, 0, Math.PI * 2, true); c.fill('evenodd'); },
  (c, t) => { c.beginPath(); c.moveTo(0, t); c.lineTo(t, 0); c.lineTo(t, t); c.closePath(); c.fill(); }
];
const mosaique = (c, x, y, w, h, t, pal) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); const nx = Math.ceil(w / t), ny = Math.ceil(h / t);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = (i * 5 + j * 3 + i * j) % CARREAUX.length, p = pal[(i * 2 + j * 3) % pal.length], r = (i + 2 * j) % 4;
    c.save(); c.translate(x + i * t, y + j * t); c.fillStyle = p[0]; c.fillRect(0, 0, t + 1, t + 1); c.translate(t / 2, t / 2); c.rotate(r * Math.PI / 2); c.translate(-t / 2, -t / 2); c.fillStyle = c.strokeStyle = p[1]; CARREAUX[k](c, t); c.restore(); }
  c.restore(); };

/* Bande de tissu, inspirée du bogolan : des signes simples, tracés au trait, séparés par des filets */
const SIGNES = [
  (c, t) => { for (let k = 0; k < 3; k++) { const y = t * (.2 + k * .22); c.beginPath(); for (let i = 0; i <= 4; i++) c.lineTo(t * i / 4, y + (i % 2 ? t * .16 : 0)); c.stroke(); } },
  (c, t) => { [[.28, .28], [.72, .28], [.28, .72], [.72, .72]].forEach(([x, y]) => { const a = t * .12; c.beginPath(); c.moveTo(x * t - a, y * t - a); c.lineTo(x * t + a, y * t + a); c.moveTo(x * t + a, y * t - a); c.lineTo(x * t - a, y * t + a); c.stroke(); }); },
  (c, t) => { [.4, .22].forEach(a => { c.beginPath(); c.moveTo(t / 2, t * (.5 - a)); c.lineTo(t * (.5 + a), t / 2); c.lineTo(t / 2, t * (.5 + a)); c.lineTo(t * (.5 - a), t / 2); c.closePath(); c.stroke(); }); c.beginPath(); c.arc(t / 2, t / 2, t * .055, 0, 7); c.fill(); },
  (c, t) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { c.beginPath(); c.arc(t * (.22 + i * .28), t * (.22 + j * .28), t * .055, 0, 7); c.fill(); } },
  (c, t) => { [.2, .4, .6, .8].forEach((x, i) => { c.beginPath(); c.moveTo(t * x, t * (i % 2 ? .3 : .14)); c.lineTo(t * x, t * (i % 2 ? .86 : .7)); c.stroke(); }); }
];
const tissu = (c, x, y, long, t, p, debout, d = 0) => { c.save(); c.translate(x, y); if (debout) { c.translate(t, 0); c.rotate(Math.PI / 2); } c.fillStyle = p.tissu; c.fillRect(0, 0, long, t); const n = Math.max(1, Math.round(long / t)), e = long / n;
  c.strokeStyle = c.fillStyle = p.trait; c.lineWidth = t * .055; c.lineCap = c.lineJoin = 'round';
  for (let i = 0; i < n; i++) { c.save(); c.translate(i * e + (e - t * .8) / 2, t * .1); SIGNES[(i + d) % 5](c, t * .8); c.restore(); if (i) c.fillRect(i * e - t * .015, t * .06, t * .03, t * .88); }
  c.restore(); };
const uni = (c, W, H, p) => { c.fillStyle = p.bg; c.fillRect(0, 0, W, H); };

/* ---- Styles. `tons` : [nom, pastille, couleurs]. `fond` dessine et rend la zone du texte {l, r, t, b}. ---- */
const N = '#102653', OR = '#DDA52B', CREME = '#FBF7EE';
const STYLES = {
  officiel: {nom: 'Officiel', dit: 'Sobre, comme une lettre de dirigeant', tons: [
      ['Bleu nuit', '#0f2350', {bg: '#0f2350', x: '#152d62', ink: '#fbf7ee', soft: '#c3cce0', acc: '#e3b04b', lb: '#fbf7ee', lf: '#0f2350'}],
      ['Vert forêt', '#123f33', {bg: '#123f33', x: '#174a3d', ink: '#fbf7ee', soft: '#c0d4cb', acc: '#e3b04b', lb: '#fbf7ee', lf: '#123f33'}],
      ['Bordeaux', '#571b2b', {bg: '#571b2b', x: '#632132', ink: '#fbf3ec', soft: '#e2c6c8', acc: '#e8b862', lb: '#fbf3ec', lf: '#571b2b'}]],
    fond(c, W, H, u, p, f) { c.fillStyle = p.bg; c.fillRect(0, 0, W, H); const t = f.long ? H * .8 : W * .5; grandX(c, W - t * .8, H - t * .82, t, p.x);
      const m = (f.long ? 60 : 88) * u; return {l: m, r: W - m, t: m, b: H - m}; }},
  portrait: {nom: 'Portrait', dit: 'Votre photo à côté du message', photo: 'moi', sansRond: true, tons: [
      ['Blanc', '#ffffff', {bg: '#ffffff', ink: N, soft: '#56627a', acc: OR, lb: N, lf: '#ffffff'}],
      ['Bleu nuit', '#0f2350', {bg: '#0f2350', ink: '#fbf7ee', soft: '#c3cce0', acc: '#e3b04b', lb: '#fbf7ee', lf: '#0f2350'}],
      ['Pêche', '#ffc9b0', {bg: '#ffc9b0', ink: N, soft: '#5b4a55', acc: '#c4501f', lb: N, lf: '#ffc9b0'}]],
    fond(c, W, H, u, p, f, im) { c.fillStyle = p.bg; c.fillRect(0, 0, W, H); const m = (f.long ? 50 : 70) * u, e = 10 * u;
      if (f.haut) { const h = H * (H / W > 1.5 ? .36 : .37); couvrir(c, im, 0, 0, W, h, .5, .2); c.fillStyle = p.acc; c.fillRect(0, h, W, e); return {l: m, r: W - m, t: h + e + m * .8, b: H - m}; }
      const w = W * (f.long ? .38 : .43); couvrir(c, im, W - w, 0, w, H, .5, .3); c.fillStyle = p.acc; c.fillRect(W - w - e, 0, e, H); return {l: m, r: W - w - e - m * .75, t: m, b: H - m}; }},
  clair: {nom: 'Clair', dit: 'Beaucoup d\'espace, petite photo près du nom', tons: [
      ['Blanc', '#ffffff', {bg: '#ffffff', ink: N, soft: '#56627a', acc: OR, lb: N, lf: '#ffffff'}],
      ['Ciel', '#dce9f8', {bg: '#dce9f8', ink: N, soft: '#475673', acc: '#2f5fc4', lb: N, lf: '#dce9f8'}],
      ['Sauge', '#dfeade', {bg: '#dfeade', ink: '#143f33', soft: '#4c665b', acc: '#17704f', lb: '#143f33', lf: '#dfeade'}]],
    fond(c, W, H, u, p, f) { c.fillStyle = p.bg; c.fillRect(0, 0, W, H); c.fillStyle = p.acc; c.fillRect(0, 0, W, 14 * u); const m = (f.long ? 70 : 104) * u; return {l: m, r: W - m, t: m, b: H - m * .85}; }},
  motifs: {nom: 'Motifs', dit: 'Les motifs géométriques du site', tons: [
      ['Pêche', '#ffc9b0', {bg: '#ffc9b0', ink: N, soft: '#5b4a55', acc: '#c4501f', lb: N, lf: '#ffc9b0', pal: [[N, '#f0b432'], ['#ffffff', '#d9532c'], ['#f0b432', N], ['#2f5fc4', '#ffffff'], ['#d9532c', '#ffc9b0']]}],
      ['Bleu', '#234a9f', {bg: '#234a9f', ink: '#ffffff', soft: '#d3def4', acc: '#f0b432', lb: '#ffffff', lf: '#234a9f', pal: [[N, '#ffffff'], ['#f0b432', N], ['#ffc9b0', '#d9532c'], ['#ffffff', '#234a9f'], ['#d9532c', '#ffffff']]}],
      ['Vert', '#17604a', {bg: '#17604a', ink: '#ffffff', soft: '#cfe4da', acc: '#f0b432', lb: '#ffffff', lf: '#17604a', pal: [['#0f3f33', '#f0b432'], ['#f0b432', '#17604a'], ['#ffffff', '#d9532c'], ['#d9532c', '#ffffff'], ['#bfe0cd', '#0f3f33']]}],
      ['Or', '#f3bf4c', {bg: '#f3bf4c', ink: N, soft: '#544a33', acc: '#b5411c', lb: N, lf: '#f3bf4c', pal: [[N, '#ffffff'], ['#ffffff', '#d9532c'], ['#d9532c', '#f3bf4c'], ['#2f5fc4', '#ffffff'], ['#ffffff', N]]}]],
    fond(c, W, H, u, p, f) { c.fillStyle = p.bg; c.fillRect(0, 0, W, H); const m = (f.long ? 56 : 78) * u;
      if (f.haut) { const t = W / 6, h = t * (H / W > 1.5 ? 2 : 1); mosaique(c, 0, 0, W, h, t, p.pal); return {l: m, r: W - m, t: h + m * .85, b: H - m}; }
      const t = f.long ? H / 4 : H / 6, w = t * (f.long ? 2 : 1); mosaique(c, W - w, 0, w, H, t, p.pal); return {l: m, r: W - w - m, t: m, b: H - m}; }},
  photo: {nom: 'Photo', dit: 'Une image en fond, le texte par-dessus', photo: 'fond', tons: [
      ['Voile bleu', '#14306b', {v: '10,24,58', ink: '#ffffff', soft: '#dce3f0', acc: '#f0b94a', lb: '#ffffff', lf: N}],
      ['Voile vert', '#0f4a39', {v: '8,42,33', ink: '#ffffff', soft: '#d6e6de', acc: '#f0b94a', lb: '#ffffff', lf: '#0f3f33'}],
      ['Voile noir', '#222222', {v: '14,14,16', ink: '#ffffff', soft: '#dddddd', acc: '#f0b94a', lb: '#ffffff', lf: '#141416'}]],
    fond(c, W, H, u, p, f, im, plein) { c.fillStyle = `rgb(${p.v})`; c.fillRect(0, 0, W, H); couvrir(c, im, 0, 0, W, H, S.cadre / 100, .3);
      /* Le voile suit le texte : plus le message est long, plus il monte */
      const m = (f.long ? 60 : 80) * u, haut = plein == null ? 0 : Math.max(0, plein - 150 * u), g = c.createLinearGradient(0, haut, 0, Math.min(H, haut + 210 * u));
      c.fillStyle = `rgba(${p.v},.16)`; c.fillRect(0, 0, W, H); g.addColorStop(0, `rgba(${p.v},0)`); g.addColorStop(1, `rgba(${p.v},.86)`); c.fillStyle = g; c.fillRect(0, haut, W, H - haut); return {l: m, r: W - m, t: f.long ? H * .16 : H * .33, b: H - m, bas: true}; }},
  magazine: {nom: 'Magazine', dit: 'Une photo entière, le texte à part', photo: 'fond', tons: [
      ['Blanc', '#ffffff', {bg: '#ffffff', ink: N, soft: '#56627a', acc: '#c4501f', lb: N, lf: '#ffffff'}],
      ['Bleu nuit', '#0f2350', {bg: '#0f2350', ink: '#fbf7ee', soft: '#c3cce0', acc: '#e3b04b', lb: '#fbf7ee', lf: '#0f2350'}],
      ['Or', '#f3bf4c', {bg: '#f3bf4c', ink: N, soft: '#544a33', acc: '#b5411c', lb: N, lf: '#f3bf4c'}]],
    fond(c, W, H, u, p, f, im) { uni(c, W, H, p); const m = (f.long ? 54 : 74) * u;
      if (f.long) { const w = W * .4; couvrir(c, im, 0, 0, w, H, S.cadre / 100, .3); return {l: w + m, r: W - m, t: m * .9, b: H - m * .9}; }
      const h = H * (f.haut ? .38 : .34); couvrir(c, im, 0, 0, W, h, S.cadre / 100, .22); return {l: m, r: W - m, t: h + m * .7, b: H - m * .8}; }},
  affiche: {nom: 'Affiche', dit: 'Un grand titre et des couleurs franches, pour une annonce', sans: true, tons: [
      ['Orange', '#f2703a', {bg: '#f2703a', ink: '#0d1f47', soft: '#0d1f47', acc: '#0d1f47', lb: '#0d1f47', lf: '#f2703a', bande: '#0d1f47', bi: '#ffffff', bs: '#c9d3ea', ba: '#f2a03a'}],
      ['Bleu vif', '#2450c8', {bg: '#2450c8', ink: '#ffffff', soft: '#ffffff', acc: '#ffc845', lb: '#ffffff', lf: '#2450c8', bande: '#ffc845', bi: '#0d1f47', bs: '#3d3a2c', ba: '#0d1f47'}],
      ['Jaune', '#ffc845', {bg: '#ffc845', ink: '#0d1f47', soft: '#0d1f47', acc: '#0d1f47', lb: '#0d1f47', lf: '#ffc845', bande: '#0f4a39', bi: '#ffffff', bs: '#cfe4da', ba: '#ffc845'}],
      ['Vert', '#0c7a55', {bg: '#0c7a55', ink: '#ffffff', soft: '#ffffff', acc: '#ffc845', lb: '#ffffff', lf: '#0c7a55', bande: '#ffffff', bi: '#0d3b2c', bs: '#4c665b', ba: '#0c7a55'}]],
    fond(c, W, H, u, p, f) { uni(c, W, H, p); const m = (f.long ? 54 : 76) * u; return {l: m, r: W - m, t: m, b: H - m * .7, sans: true, W, H}; }},
  cadre: {nom: 'Cadre', dit: 'Centré dans un cadre fin, comme une invitation', tons: [
      ['Émeraude', '#0d3f38', {bg: '#0d3f38', ink: '#f8f3e6', soft: '#bcd3cb', acc: '#d9b15a', lb: '#f8f3e6', lf: '#0d3f38'}],
      ['Blanc', '#ffffff', {bg: '#ffffff', ink: N, soft: '#56627a', acc: '#b98a1e', lb: N, lf: '#ffffff'}],
      ['Noir', '#17181b', {bg: '#17181b', ink: '#f5f1e8', soft: '#bdbab2', acc: '#d9b15a', lb: '#f5f1e8', lf: '#17181b'}],
      ['Bleu nuit', '#0f2350', {bg: '#0f2350', ink: '#fbf7ee', soft: '#c3cce0', acc: '#e3b04b', lb: '#fbf7ee', lf: '#0f2350'}]],
    fond(c, W, H, u, p, f) { uni(c, W, H, p); c.strokeStyle = p.acc;
      const trace = (a, k, e) => { c.lineWidth = e; c.beginPath(); [[a + k, a], [W - a - k, a], [W - a - k, a + k], [W - a, a + k], [W - a, H - a - k], [W - a - k, H - a - k], [W - a - k, H - a], [a + k, H - a], [a + k, H - a - k], [a, H - a - k], [a, a + k], [a + k, a + k]].forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.stroke(); };
      const a = (f.long ? 26 : 40) * u; trace(a, 30 * u, 3.5 * u); trace(a + 13 * u, 30 * u, 1.3 * u);
      const mx = (f.long ? 120 : 112) * u, my = (f.long ? 68 : 96) * u; return {l: mx, r: W - mx, t: my, b: H - my * .95, centre: true}; }},
  citation: {nom: 'Citation', dit: 'De grands guillemets en fond, pour une phrase forte', guillemets: true, tons: [
      ['Lilas', '#e3daf6', {bg: '#e3daf6', x: '#d3c5ef', ink: '#2c1c55', soft: '#5c4d84', acc: '#7a4fc9', lb: '#2c1c55', lf: '#e3daf6'}],
      ['Canard', '#0d4b57', {bg: '#0d4b57', x: '#155b68', ink: '#f6f4ec', soft: '#bbd6da', acc: '#f0b45a', lb: '#f6f4ec', lf: '#0d4b57'}],
      ['Brique', '#8c2f1f', {bg: '#8c2f1f', x: '#9c3b29', ink: '#fff5ec', soft: '#f0cfc2', acc: '#f3bf4c', lb: '#fff5ec', lf: '#8c2f1f'}]],
    fond(c, W, H, u, p, f) { uni(c, W, H, p); const h = (f.long ? .72 : .5) * Math.min(W, H), l = h * .62, y = -h * .06; c.fillStyle = p.x;
      [W - l * 1.62, W - l * .86].forEach(x => { c.beginPath(); [[x + l * .62, y], [x + l, y], [x + l * .38, y + h / 2], [x + l, y + h], [x + l * .62, y + h], [x, y + h / 2]].forEach(q => c.lineTo(...q)); c.closePath(); c.fill(); });
      const m = (f.long ? 60 : 88) * u; return {l: m, r: W - m, t: m, b: H - m}; }},
  bogolan: {nom: 'Bogolan', dit: 'Une bande inspirée du tissu bogolan', tons: [
      ['Brun', '#2a1b14', {bg: '#f4ead8', tissu: '#2a1b14', trait: '#f4ead8', ink: '#2a1b14', soft: '#6b5546', acc: '#a8501f', lb: '#2a1b14', lf: '#f4ead8'}],
      ['Nuit', '#1b1613', {bg: '#1b1613', tissu: '#a8501f', trait: '#f6e6cf', ink: '#f6ecdc', soft: '#cdbba5', acc: '#d98a4b', lb: '#f6ecdc', lf: '#1b1613'}],
      ['Indigo', '#22306b', {bg: '#22306b', tissu: '#f1ead9', trait: '#22306b', ink: '#ffffff', soft: '#cdd5f0', acc: '#e9b44c', lb: '#ffffff', lf: '#22306b'}]],
    fond(c, W, H, u, p, f) { uni(c, W, H, p); const m = (f.long ? 54 : 74) * u;
      if (f.haut) { const t = 104 * u; tissu(c, 0, 0, W, t, p); tissu(c, 0, H - t, W, t, p, false, 2); return {l: m, r: W - m, t: t + m * .75, b: H - t - m * .6}; }
      const t = 128 * u; tissu(c, 0, 0, H, t, p, true); return {l: t + m * .85, r: W - m * .85, t: m, b: H - m * .9}; }},
  soleil: {nom: 'Soleil', dit: 'Un lever de soleil, pour des vœux ou un nouveau départ', tons: [
      ['Aube', '#ffd9bd', {bg: '#ffe1ca', bg2: '#ffc79f', sol: '#ee6a35', c1: '#e79a6c', c2: '#b9573a', c3: '#5e2439', ink: '#4a1a30', soft: '#7a4550', acc: '#c9481c', lb: '#4a1a30', lf: '#ffe1ca'}],
      ['Matin', '#cfe6f5', {bg: '#e4f1fa', bg2: '#bfdff2', sol: '#ffc23d', c1: '#8cc0b4', c2: '#3f8f7c', c3: '#155445', ink: '#0f3550', soft: '#42617a', acc: '#d98a10', lb: '#0f3550', lf: '#e4f1fa'}],
      ['Nuit', '#151f4d', {bg: '#101a42', bg2: '#2b3a7c', sol: '#f7ecc9', c1: '#33448a', c2: '#1f2c66', c3: '#0b1230', ink: '#ffffff', soft: '#ccd5f2', acc: '#f0c04c', lb: '#ffffff', lf: '#101a42'}]],
    fond(c, W, H, u, p, f) { const g = c.createLinearGradient(0, 0, 0, H * .85); g.addColorStop(0, p.bg); g.addColorStop(1, p.bg2); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const h = (f.long ? 118 : f.haut ? 250 : 190) * u, y = H - h, m = (f.long ? 60 : 84) * u; c.fillStyle = p.sol; c.beginPath(); c.arc(W * .8, y + h * .34, h * (f.long ? .72 : .5), 0, 7); c.fill();
      [[p.c1, .3, .16, .4], [p.c2, .52, .14, 2.3], [p.c3, .76, .1, 4.4]].forEach(([col, b, a, d]) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 60; i++) c.lineTo(W * i / 60, y + h * (b + a * Math.sin(i / 60 * 5.2 + d))); c.lineTo(W, H); c.closePath(); c.fill(); });
      return {l: m, r: W - m, t: m * .9, b: y - h * (f.long ? .44 : .22)}; }},
  fete: {nom: 'Fête', dit: 'Des confettis autour du message, pour féliciter ou célébrer', tons: [
      ['Bleu nuit', '#0f2350', {bg: '#0f2350', ink: '#ffffff', soft: '#c3cce0', acc: '#f0b432', lb: '#ffffff', lf: '#0f2350', pal: ['#f0b432', '#ee6a35', '#ffc9b0', '#5b8def', '#ffffff']}],
      ['Blanc', '#ffffff', {bg: '#ffffff', ink: N, soft: '#56627a', acc: '#d9532c', lb: N, lf: '#ffffff', pal: ['#f0b432', '#d9532c', '#2f5fc4', '#17704f', N]}],
      ['Prune', '#4b1c4a', {bg: '#4b1c4a', ink: '#fff6ee', soft: '#e3c6dd', acc: '#f3bf4c', lb: '#fff6ee', lf: '#4b1c4a', pal: ['#f3bf4c', '#f08a6b', '#e8b7dc', '#ffffff', '#9c5bd0']}]],
    fond(c, W, H, u, p, f) { uni(c, W, H, p); const m = (f.long ? 92 : 124) * u, z = {l: m, r: W - m, t: m, b: H - m, centre: true}; let g = 7; const h = () => (g = (g * 16807) % 2147483647) / 2147483647, pas = 62 * u;
      for (let y = pas * .3; y < H + pas; y += pas) for (let x = pas * .3; x < W + pas; x += pas) { const a = x + (h() - .5) * pas * .7, b = y + (h() - .5) * pas * .7, t = (11 + h() * 13) * u, col = p.pal[Math.floor(h() * 5)], q = Math.floor(h() * 5), rot = h() * 6.3, saute = h() < .22, j = 34 * u;
        if (saute || (a > z.l - j && a < z.r + j && b > z.t - j && b < z.b + j)) continue; c.save(); c.translate(a, b); c.rotate(rot); c.fillStyle = c.strokeStyle = col; c.lineWidth = 5 * u; c.lineCap = 'round'; c.beginPath();
        if (q === 0) { c.arc(0, 0, t * .55, 0, 7); c.fill(); } else if (q === 1) { c.fillRect(-t, -t * .32, t * 2, t * .64); } else if (q === 2) { c.moveTo(0, -t); c.lineTo(t * .9, t * .7); c.lineTo(-t * .9, t * .7); c.fill(); } else if (q === 3) { c.arc(0, 0, t * .7, 0, Math.PI * 1.2); c.stroke(); } else { c.moveTo(-t * .7, 0); c.lineTo(t * .7, 0); c.moveTo(0, -t * .7); c.lineTo(0, t * .7); c.stroke(); }
        c.restore(); }
      return z; }}
};
const FONDS = [['hero-afrique', 'Horizon'], ['groupe-ordinateur', 'Équipe'], ['campus', 'Campus'], ['forum-emploi', 'Rencontre'], ['etudier', 'Étude'], ['agriculture', 'Agriculture']];

/* Pas de mot seul sur la dernière ligne d'un paragraphe */
const para = (c, t, l) => { const w = wrap(c, t, l); return w.length > 1 && c.measureText(w[w.length - 1]).width < l * .24 ? balanced(c, t, l) : w; };
/* ---- Composition : cherche la plus grande taille de texte qui tient ---- */
function composer(c, z, u, m, p, f, rond) {
  const large = z.r - z.l, sigH = m.nom || m.role ? (rond ? 104 : 84) * u : 0;
  /* L'adresse va à droite, sur la ligne de la signature. Style centré ou colonne trop étroite : elle reste dessous */
  const lt = (t, poids, px) => { c.font = `${poids} ${px * u}px ${SANS}`; return c.measureText(t).width; }, droite = !z.centre && sigH > 0 && (rond ? 122 * u : 0) + Math.max(lt(m.nom, 700, 30), lt(m.role, 500, 23)) + lt(m.url, 600, 23) + 36 * u <= large, pied = droite || !(m.url || m.page) ? 0 : 64 * u;
  const PT = z.sans ? `800 {}px ${SANS}` : `500 {}px ${SERIF}`, PX = z.sans ? `500 {}px ${SANS}` : `400 {}px ${SERIF}`, F = (P, t) => P.replace('{}', t);
  const dispo = z.b - z.t - (z.sans ? (sigH ? 44 : pied ? 80 : 0) * u : 0) - pied - (sigH ? sigH + 40 * u : 0), corps = m.texte ? typo(m.texte.replace(/\n{2,}/g, '\u0001')).split('\u0001').map(b => b.split('\n').map(typo).filter(Boolean)).filter(b => b.length) : [];
  const court = m.texte.length < 130, max = (m.texte ? (court ? 78 : 58) : 40) * u * (f.long ? .8 : 1) * (z.sans ? .82 : 1);
  let k;
  for (let s = max; ; s -= u) {
    const ts = Math.min(s * (court ? 1.45 : 2.1) * (z.sans ? 1.4 : 1), 128 * u * (f.long ? .72 : 1), large * .17), lh = s * 1.36, sp = s * .72; let h = 0;
    c.font = F(PT, ts); const T = m.titre ? balanced(c, typo(m.titre), large) : [], trop = T.some(l => c.measureText(l).width > large); if (T.length) h += T.length * ts * 1.04 + s * .9;
    c.font = F(PX, s); const B = corps.map(b => b.flatMap(l => court || z.centre ? balanced(c, l, large) : para(c, l, large))); B.forEach((b, i) => { h += b.length * lh + (i ? sp : 0); });
    const mot = B.flat().some(l => c.measureText(l).width > large * 1.01);
    k = {s, ts, lh, sp, T, B, h}; if ((h <= dispo && !trop && !mot) || s <= 13 * u) break;
  }
  k.tient = k.h <= dispo + u; k.dispo = dispo; k.sigH = sigH; k.pied = pied; k.droite = droite; k.pt = F(PT, k.ts); k.px = F(PX, k.s); k.haut = z.bas ? z.b - pied - (sigH ? sigH + 40 * u : 0) - k.h : z.t + Math.max(0, (dispo - k.h) * .42); return k;
}
function ecrire(c, z, u, m, p, k, rond, page) {
  const mi = (z.l + z.r) / 2, cen = z.centre, X = cen ? mi : z.l, cote = () => { c.textAlign = cen ? 'center' : 'left'; };
  c.textBaseline = 'alphabetic'; cote(); let y = k.haut;
  c.fillStyle = p.ink; c.font = k.pt; k.T.forEach(l => { y += k.ts * 1.04; c.fillText(l, X - (cen ? 0 : k.ts * .02), y - k.ts * .22); }); if (k.T.length) y += k.s * .9;
  c.font = k.px; k.B.forEach((b, i) => { if (i) y += k.sp; b.forEach(l => { y += k.lh; c.fillText(l, X, y - k.lh * .3); }); });
  const libre = z.b - k.pied - k.sigH; let ligne = z.b - 6 * u; let q = p;
  if (z.sans && (k.sigH || k.pied)) { c.fillStyle = p.bande; c.fillRect(0, libre - 36 * u, z.W, z.H); q = {...p, ink: p.bi, soft: p.bs, acc: p.ba, lb: p.bi, lf: p.bande}; }
  if (k.sigH) { let sy = z.sans || k.droite ? libre : Math.min(libre, y + 40 * u), x = z.l; const d = rond === 'icone' ? 92 * u : 100 * u, dec = rond ? d + (rond === 'icone' ? 20 : 22) * u : 0, lg = z.r - z.l - dec;
    const ajuste = (t, poids, px) => { do { c.font = `${poids} ${px}px ${SANS}`; px -= .5 * u; } while (c.measureText(t).width > lg && px > 10 * u); return c.measureText(t).width; };
    if (cen && rond) x = mi - (dec + Math.max(ajuste(m.nom, 700, 30 * u), ajuste(m.role, 500, 23 * u))) / 2;
    if (rond === 'icone') { drawLogo(c, x, sy, d, q.lb, q.lf); x += dec; sy += 6 * u; }
    else if (rond) { c.save(); c.beginPath(); c.arc(x + d / 2, sy + d / 2, d / 2, 0, 7); c.clip(); couvrir(c, rond, x, sy, d, d, .5, .3); c.restore(); c.strokeStyle = q.acc; c.lineWidth = 3 * u; c.beginPath(); c.arc(x + d / 2, sy + d / 2, d / 2, 0, 7); c.stroke(); x += dec; sy += 10 * u; }
    else { c.fillStyle = q.acc; c.fillRect(cen ? mi - 32 * u : x, sy, 64 * u, 4 * u); sy += 6 * u; if (cen) x = mi; }
    c.textAlign = cen && !rond ? 'center' : 'left';
    c.fillStyle = q.ink; ajuste(m.nom, 700, 30 * u); c.fillText(m.nom, x, sy + 36 * u); c.fillStyle = q.soft; ajuste(m.role, 500, 23 * u); c.fillText(m.role, x, sy + 68 * u); if (k.droite) ligne = sy + (m.role ? 68 : 36) * u; }
  /* En haut, le logo comme un en-tête de lettre ; en bas, l'adresse */
  if (z.logo != null) { const d = 58 * u; c.font = `800 ${25 * u}px ${SANS}`; const w = d + 14 * u + c.measureText('SYX Africa').width, lx = cen ? mi - w / 2 : z.bas ? z.r - w : z.l; /* sur une photo, à droite : les visages sont à gauche */
    drawLogo(c, lx, z.logo, d, p.lb, p.lf); c.textAlign = 'left'; c.fillStyle = p.ink; c.fillText('SYX Africa', lx + d + 14 * u, z.logo + d / 2 + 9 * u); }
  cote(); c.fillStyle = q.soft; c.font = `600 ${(k.droite ? 23 : 21) * u}px ${SANS}`; if (k.droite) c.textAlign = 'right'; c.fillText(cen && page ? `${m.url}   ${page}`.trim() : m.url, k.droite ? z.r : X, ligne);
  if (page && !cen) { c.textAlign = 'right'; c.fillText(page, z.r, z.b - 6 * u); } c.textAlign = 'left';
}
async function dessiner(cv, o, scale = 1, encore = () => true) {
  const [W, H] = FMTS[o.fmt], st = STYLES[o.style], p = (st.tons[o.ton] || st.tons[0])[2], u = Math.sqrt(W * H) / 1080 * (H / W > 1.5 ? .86 : 1), f = {long: W / H > 1.4, haut: H / W > 1.1};
  await pret; const im = st.photo ? await charger(st.photo === 'moi' ? o.moi : o.fond) : null, rond = !(o.nom || o.role) ? null : o.signe === 'icone' ? 'icone' : o.signe === 'photo' && !st.sansRond ? await charger(o.moi) : null; if (!encore()) return null;
  cv.width = Math.round(W * scale); cv.height = Math.round(H * scale); const c = cv.getContext('2d'); c.scale(scale, scale); c.imageSmoothingQuality = 'high';
  if (st.guillemets) o = {...o, texte: o.texte.replace(/^\s*«\s*([^»]*?)\s*»/, '$1')}; // les guillemets sont déjà dans le fond
  let z = st.fond(c, W, H, u, p, f, im);
  /* Pas de logo en haut quand l'icône est déjà près du nom. Sur un statut, WhatsApp couvre le haut de l'image : le logo descend */
  if (rond !== 'icone' || !(o.nom || o.role)) { z.logo = Math.max(z.bas ? z.l : z.t, H / W > 1.5 ? H * .11 : 0); z.t = Math.max(z.t, z.logo + 84 * u); }
  const k = composer(c, z, u, o, p, f, rond); if (z.bas) { st.fond(c, W, H, u, p, f, im, k.haut);
    if (z.logo != null) { const g = c.createLinearGradient(0, 0, 0, z.logo + 190 * u); g.addColorStop(0, `rgba(${p.v},.62)`); g.addColorStop(.55, `rgba(${p.v},.42)`); g.addColorStop(1, `rgba(${p.v},0)`); c.fillStyle = g; c.fillRect(0, 0, W, z.logo + 190 * u); } }
  ecrire(c, z, u, o, p, k, rond, o.page); return {tient: k.tient, px: k.s / u, lisible: k.tient && k.s * 1080 / W >= (f.long ? 26 : 27)};
}

/* ---- Couper un message trop long en deux images, à la fin d'un paragraphe ou d'une phrase, près du milieu ---- */
const couper = t => { const fins = [...t.matchAll(/\n{2,}|[.!?…]\s+/g)].map(x => x.index + x[0].length).filter(i => i > 20 && i < t.length - 20); if (!fins.length) return null;
  const mi = t.length / 2, poids = i => Math.abs(i - mi) - (/\n\s*$/.test(t.slice(0, i)) ? t.length * .12 : 0), i = fins.sort((a, b) => poids(a) - poids(b))[0]; return [t.slice(0, i).trim(), t.slice(i).trim()]; };

/* ---- L'atelier ---- */
const MOI = '../img/silas-badague-yingmon-900.webp';
const DEF = {type: 'merci', titre: TYPES.merci[1], texte: TYPES.merci[2], nom: 'Silas Badagué Yingmon', role: 'Fondateur', url: 'syxafrica.com', fmt: 'carre', style: 'officiel', tons: {}, signe: 'photo', signer: true, site: true, deux: false, fond: FONDS[0][0], cadre: 50};
let S = {...DEF, ...(garde('syx-messages') || {})}, page = 0, tour = 0, perso = {moi: '', fond: ''}, opps = null;
if (!S.maj2) { S.maj2 = 1; if (S.role === 'Fondateur de SYX Africa') S.role = 'Fondateur'; S.texte = S.texte.replace('Ce site est aussi le vôtre.', 'Cette plateforme est aussi la vôtre.'); } // une seule fois : anciens textes par défaut
if (S.rond === false) S.signe = 'nom'; delete S.rond; // ancien réglage : une case à cocher
if (!['photo', 'icone', 'nom'].includes(S.signe)) S.signe = 'photo'; if (!STYLES[S.style]) S.style = 'officiel'; if (!FMTS[S.fmt]) S.fmt = 'carre'; if (!TYPES[S.type]) S.type = 'libre';
const sauver = () => garde('syx-messages', S);
const parties = () => (S.deux && couper(S.texte)) || [S.texte];
const options = (i, style = S.style) => { const P = parties(), n = P.length; return {...S, style, ton: S.tons[style] || 0, texte: P[i] || '', titre: i ? '' : S.titre, url: S.site ? S.url : '', nom: i === n - 1 && S.signer ? (S.type === 'citation' && S.nom ? 'Partagée par ' + S.nom : S.nom) : '', role: i === n - 1 && S.signer ? S.role : '', page: n > 1 && i < n - 1 ? 'À suivre (1/2)' : '', moi: perso.moi || MOI, fond: S.fond === 'perso' && perso.fond ? perso.fond : `../img/${S.fond === 'perso' ? FONDS[0][0] : S.fond}-1200.webp`}; };
const mots = () => S.texte.trim().split(/\s+/).filter(Boolean).length;

function vignettes() { box.querySelectorAll('[data-vs]').forEach(b => { const cv = b.querySelector('canvas'); dessiner(cv, {...options(Math.min(page, parties().length - 1), b.dataset.vs), fmt: 'carre'}, .2); }); }
async function apercu() {
  const t = ++tour, P = parties(); if (page >= P.length) page = 0; const cv = document.createElement('canvas'), r = await dessiner(cv, options(page), 1, () => t === tour); if (!r) return;
  const v = $('#mg-c'); v.width = cv.width; v.height = cv.height; v.getContext('2d').drawImage(cv, 0, 0);
  const petit = !r.lisible, n = mots(), a = $('#mg-av'); a.hidden = !petit; if (petit) a.innerHTML = P.length < 2 && couper(S.texte) ? `<b>${r.tient ? 'Les lettres deviennent petites.' : 'Le texte est trop long pour cette image.'}</b> Raccourcissez le message, ou coupez-le en deux images. <button class="btn line" type="button" data-deux="1">Couper en deux images</button>` : `<b>${r.tient ? 'Les lettres restent petites.' : 'Le texte est trop long pour cette image.'}</b> Raccourcissez le message, ou choisissez un format plus haut.`;
  $('#mg-nb').textContent = n + (n > 1 ? ' mots' : ' mot');
  const pg = $('#mg-pg'); pg.hidden = P.length < 2; pg.querySelectorAll('[data-pg]').forEach(b => b.classList.toggle('on', +b.dataset.pg === page));
  box.querySelectorAll('[data-unir]').forEach(b => b.hidden = !S.deux);
}
let tv; const maj = (tout = true) => { sauver(); apercu(); clearTimeout(tv); tv = setTimeout(vignettes, tout ? 60 : 450); };
const on = (sel, cond) => box.querySelectorAll(sel).forEach(b => { const v = cond(b); b.classList.toggle('on', v); b.setAttribute('aria-pressed', v); });
function etat() {
  on('[data-ty]', b => b.dataset.ty === S.type); on('[data-vs]', b => b.dataset.vs === S.style); on('[data-fm]', b => b.dataset.fm === S.fmt); on('[data-im]', b => b.dataset.im === S.fond);
  const st = STYLES[S.style]; $('#mg-tons').innerHTML = st.tons.map(([n, col], i) => `<button type="button" data-tn="${i}" class="${i === (S.tons[S.style] || 0) ? 'on' : ''}" aria-pressed="${i === (S.tons[S.style] || 0)}"><span style="background:${col}"></span>${n}</button>`).join('');
  $('#mg-fonds').hidden = st.photo !== 'fond'; on('[data-sg]', b => b.dataset.sg === S.signe); $('#mg-fs').disabled = !S.signer; $('#mg-ac').checked = S.signer; $('#mg-sp').hidden = !st.sansRond || S.signe !== 'photo'; $('#mg-src').hidden = !['opportunite', 'citation'].includes(S.type); $('#mg-moi').hidden = st.photo !== 'moi' && !(S.signer && S.signe === 'photo');
}
const remplir = () => { $('#mg-ti').value = S.titre; $('#mg-tx').value = S.texte; $('#mg-no').value = S.nom; $('#mg-ro').value = S.role; };

/* Opportunités encore ouvertes et citations de l'accueil : servent à préremplir */
async function source() {
  const sel = $('#mg-se'), lit = f => fetch(`../data/${f}.json`, {cache: 'no-cache'}).then(r => r.json()).then(j => j.liste || []).catch(() => []);
  if (S.type === 'citation') { const Q = await lit('citations'); sel.innerHTML = '<option value="">Choisir une citation…</option>' + Q.map((q, i) => `<option value="${i}">${esc(q.auteur_fr)} · ${esc(q.texte_fr.slice(0, 60))}</option>`).join(''); sel.onchange = () => { const q = Q[sel.value]; if (!q) return; S.titre = ''; S.texte = `« ${q.texte_fr.replace(/^[«"“]\s*|\s*[»"”]$/g, '')} »\n\n${q.auteur_fr}`; S.deux = false; remplir(); maj(); }; return; }
  if (!opps) { const [B, O, C] = await Promise.all(['bourses', 'offres', 'concours'].map(lit)); opps = [...B.map(x => ['Bourse', x.nom, x.destination_fr, x.public_fr, x]), ...O.map(x => [x.type === 'emploi' ? 'Emploi' : 'Stage', x.nom_fr, x.organisme, x.conditions_fr, x]), ...C.map(x => ['Concours', x.nom, '', x.texte_fr, x])].filter(x => x[4].date_limite >= todayIso && !x[4].cloturee).sort((a, b) => a[4].date_limite.localeCompare(b[4].date_limite)); }
  sel.innerHTML = '<option value="">Choisir une opportunité ouverte…</option>' + opps.map((x, i) => `<option value="${i}">${esc(fmtD(parse(x[4].date_limite)))} · ${x[0]} · ${esc(x[1])}</option>`).join('');
  sel.onchange = () => { const x = opps[sel.value]; if (!x) return; const ph = String(x[3] || '').split(/(?<=[.!?])\s+/).slice(0, 2).join(' '); S.titre = x[1]; S.texte = [x[2], ph, `Date limite : ${fmtD(parse(x[4].date_limite))}\nToutes les informations sur syxafrica.com`].filter(Boolean).join('\n\n'); S.deux = false; remplir(); maj(); };
}

function monter() {
  const taille = 22;
  box.innerHTML = `<div class="qx">
   <div class="mg-g"><div class="card qx-prev"><canvas id="mg-c" role="img" aria-label="Aperçu de votre image"></canvas></div>
     <div class="seg" id="mg-pg" style="margin-top:10px" hidden><button type="button" data-pg="0">Image 1</button><button type="button" data-pg="1">Image 2</button></div>
     <div class="mg-st" role="group" aria-label="Style">${Object.entries(STYLES).map(([k, s]) => `<button type="button" data-vs="${k}" title="${esc(s.dit)}"><canvas width="216" height="216"></canvas><b>${s.nom}</b></button>`).join('')}</div></div>
   <div class="card qx-side">
    <div><span class="lb">Type de message</span><div class="mg-ty">${Object.entries(TYPES).map(([k, t]) => `<button type="button" data-ty="${k}">${t[0]}</button>`).join('')}</div></div>
    <div id="mg-src" hidden><label class="lb" for="mg-se">Partir d'un contenu du site</label><select id="mg-se"></select></div>
    <div><label class="lb" for="mg-ti">Titre</label><input type="text" id="mg-ti" maxlength="120" placeholder="Facultatif"></div>
    <div><label class="lb" for="mg-tx">Message</label><textarea id="mg-tx" rows="9" maxlength="1500" placeholder="Écrivez votre message. Une ligne vide sépare deux paragraphes."></textarea>
      <div class="qx-row" style="justify-content:space-between;margin-top:4px"><span class="muted sm" id="mg-nb"></span><button class="btn line" type="button" data-unir hidden>Revenir à une seule image</button></div><p class="warnb" id="mg-av" role="status" hidden></p></div>
    <div><span class="lb">Couleur</span><div class="qx-th" id="mg-tons"></div></div>
    <div id="mg-fonds" hidden><span class="lb">Image de fond</span><div class="mg-im">${FONDS.map(([k, n]) => `<button type="button" data-im="${k}" aria-label="${n}" title="${n}"><img src="../img/${k}-720.webp" alt="" loading="lazy"></button>`).join('')}<button type="button" data-im="perso" id="mg-pf"><span>Ma photo</span></button></div>
      <label class="mg-cd">Déplacer l'image <input type="range" id="mg-cd" min="0" max="100" value="${S.cadre}"></label></div>
    <div><span class="lb">Format</span><div class="qx-f">${Object.entries(FMTS).map(([k, [w, h, n, use]]) => { const s = taille / Math.max(w, h); return `<button type="button" data-fm="${k}"><i style="width:${Math.round(w * s)}px;height:${Math.round(h * s)}px"></i><b>${n}</b><small>${use}</small></button>`; }).join('')}</div></div>
    <div><span class="lb">Signature</span><label class="mg-ad" style="margin:0 0 10px"><input type="checkbox" id="mg-ac"${S.signer ? ' checked' : ''}> Afficher la signature</label><fieldset id="mg-fs"><div class="mg-si"><input type="text" id="mg-no" maxlength="60" aria-label="Nom" placeholder="Nom"><input type="text" id="mg-ro" maxlength="60" aria-label="Fonction" placeholder="Fonction"></div>
      <div class="qx-row" style="margin-top:8px"><div class="mg-ty" role="group" aria-label="À côté du nom"><button type="button" data-sg="photo">Ma photo</button><button type="button" data-sg="icone">Icône SYX Africa</button><button type="button" data-sg="nom">Nom seul</button></div></div><p class="muted sm" id="mg-sp" style="margin:8px 0 0" hidden>Dans ce style, votre photo est déjà en grand : elle n'est pas répétée près du nom.</p></fieldset><button class="btn line" type="button" id="mg-moi" style="margin-top:10px">Changer ma photo</button><label class="mg-ad"><input type="checkbox" id="mg-ad"${S.site ? ' checked' : ''}> Afficher syxafrica.com en bas</label></div>
    <div class="qx-acts"><button class="btn gold" type="button" id="mg-dl">Télécharger l'image</button><button class="btn navy" type="button" id="mg-sh">Partager</button></div>
    <p class="muted sm qx-msg" id="mg-msg" role="status">L'image est fabriquée sur votre appareil. Rien n'est publié.</p>
    <input type="file" id="mg-fi" accept="image/*" hidden>
   </div></div>`;
  remplir(); etat(); if (!$('#mg-src').hidden) source(); apercu(); vignettes();
}
const dire = t => { $('#mg-msg').textContent = t; };
/* Deux fois la taille affichée, pour rester net après la compression des réseaux. JPEG quand il y a une photo, sinon PNG. */
const fichiers = async () => { const ph = STYLES[S.style].photo, L = []; for (let i = 0; i < parties().length; i++) { const cv = document.createElement('canvas'); await dessiner(cv, options(i), 2); const b = await new Promise(r => cv.toBlob(r, ph ? 'image/jpeg' : 'image/png', .94));
  const n = (S.titre || TYPES[S.type][0]).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40); L.push(new File([b], `syx-africa-${n}-${S.fmt}${parties().length > 1 ? '-' + (i + 1) : ''}.${ph ? 'jpg' : 'png'}`, {type: b.type})); } return L; };
const telecharger = async () => { const L = await fichiers(); L.forEach((f, i) => setTimeout(() => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }, i * 600)); dire(L.length > 1 ? 'Les deux images sont téléchargées.' : 'Image téléchargée.'); };

box.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.ty) { const T = TYPES[d.ty], modele = Object.values(TYPES).some(t => t[2] === S.texte), avant = S.type; if (d.ty === avant) return;
    if ((S.texte.trim() || S.titre.trim()) && !modele && T[2] && !confirm('Remplacer votre texte par le modèle « ' + T[0] + ' » ?')) { S.type = d.ty; etat(); return sauver(); }
    S.type = d.ty; if (T[2] || modele) { S.titre = T[1]; S.texte = T[2]; S.deux = false; } remplir(); etat(); if (!$('#mg-src').hidden) source(); return maj(); }
  if (d.vs) { S.style = d.vs; etat(); return maj(); }
  if (d.sg) { S.signe = d.sg; etat(); return maj(); }
  if (d.fm) { S.fmt = d.fm; etat(); return maj(); }
  if (d.tn) { S.tons = {...S.tons, [S.style]: +d.tn}; etat(); return maj(); }
  if (d.im) { if (d.im === 'perso' && (!perso.fond || S.fond === 'perso')) { choisir('fond'); return; } S.fond = d.im; etat(); return maj(); }
  if (d.deux) { S.deux = true; page = 0; return maj(); }
  if ('unir' in d) { S.deux = false; page = 0; return maj(); }
  if (d.pg) { page = +d.pg; apercu(); return; }
  if (b.id === 'mg-moi') return choisir('moi');
  if (b.id === 'mg-dl') { b.disabled = true; try { await telecharger(); } finally { b.disabled = false; } }
  if (b.id === 'mg-sh') { const L = await fichiers(); if (navigator.canShare && navigator.canShare({files: L})) navigator.share({files: L}).catch(() => {}); else { await telecharger(); dire('Votre navigateur ne partage pas les images : elle est téléchargée, joignez-la à votre message.'); } }
});
let pour = 'moi'; const choisir = q => { pour = q; $('#mg-fi').value = ''; $('#mg-fi').click(); };
box.addEventListener('change', e => { if (e.target.id === 'mg-ac') { S.signer = e.target.checked; etat(); return maj(); } if (e.target.id === 'mg-ad') { S.site = e.target.checked; return maj(); } if (e.target.id === 'mg-fi' && e.target.files[0]) { const u = URL.createObjectURL(e.target.files[0]); charger(u).then(i => { if (!i) return dire('Cette photo ne s\'ouvre pas. Essayez une image JPEG ou PNG.'); perso[pour] = u; if (pour === 'fond') S.fond = 'perso'; etat(); maj(); dire('Votre photo sert à cette image. Elle n\'est pas envoyée sur le site, et il faudra la choisir à nouveau la prochaine fois.'); }); }
});
box.addEventListener('input', e => { const k = {'mg-ti': 'titre', 'mg-tx': 'texte', 'mg-no': 'nom', 'mg-ro': 'role', 'mg-cd': 'cadre'}[e.target.id]; if (!k) return; S[k] = k === 'cadre' ? +e.target.value : e.target.value; if (k === 'texte' && S.deux && !couper(S.texte)) S.deux = false; maj(false); });

const css = document.createElement('style'); css.textContent = `
#msg-box [hidden]{display:none!important}
/* L'image, les pages et les styles restent ensemble à l'écran : l'image ne passe plus par-dessus les styles */
.mg-g{position:sticky;top:20px}.mg-g .qx-prev{position:static}.mg-g .qx-prev canvas{max-height:max(260px,calc(100vh - 350px))}
@media(max-width:980px){.mg-g{position:static}.mg-g .qx-prev canvas{max-height:72vh}}
.mg-st{display:grid;grid-template-columns:repeat(auto-fill,minmax(66px,1fr));gap:9px;margin-top:12px}.mg-st button{border:0;background:none;padding:0;cursor:pointer;font:600 12px system-ui,sans-serif;color:var(--ink);display:grid;gap:4px;align-content:start;justify-items:center}.mg-st canvas{width:100%;height:auto;display:block;border-radius:8px;outline:1px solid var(--rule);outline-offset:0}.mg-st .on canvas{outline:3px solid var(--gold);outline-offset:2px}
.mg-ty{display:flex;flex-wrap:wrap;gap:7px}.mg-ty button{font:600 13.5px system-ui,sans-serif;padding:8px 13px;border-radius:999px;border:1px solid var(--rule);background:var(--card);color:var(--ink);cursor:pointer}.mg-ty .on{background:var(--navy);border-color:var(--navy);color:#fff}html.dark .mg-ty .on{background:var(--gold);border-color:var(--gold);color:#102653}
#msg-box textarea{width:100%;font:inherit;font-size:15px;line-height:1.5;padding:10px 12px;border-radius:10px;border:1px solid var(--rule);background:var(--card);color:var(--ink);resize:vertical}
.mg-si{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mg-im{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.mg-im button{padding:0;border:0;border-radius:8px;overflow:hidden;cursor:pointer;aspect-ratio:4/3;background:var(--tint);color:var(--ink);font:600 12.5px system-ui,sans-serif}.mg-im img{width:100%;height:100%;object-fit:cover;display:block}.mg-im .on{outline:3px solid var(--gold);outline-offset:1px}
#mg-fs{border:0;margin:0;padding:0;min-width:0}#mg-fs:disabled{opacity:.42}#mg-fs:disabled *{cursor:not-allowed}
.mg-ad{display:flex;gap:9px;align-items:center;font-size:14px;margin-top:12px;cursor:pointer}.mg-ad input{width:18px;height:18px;margin:0;accent-color:var(--navy)}
.mg-cd{display:flex;gap:10px;align-items:center;font-size:13.5px;margin-top:10px}.mg-cd input{flex:1}
@media(max-width:560px){.mg-si{grid-template-columns:1fr}.mg-st{grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}}`; document.head.appendChild(css);
window.SYXMessages = {dessiner, options}; // essais
let monte = false; new IntersectionObserver(E => { if (!monte && E.some(e => e.isIntersecting)) { monte = true; monter(); } }).observe(document.querySelector('#messages-img'));
})();
