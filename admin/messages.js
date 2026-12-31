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
  merci: ['Remerciement', 'Merci', 'À ceux qui ont cru en SYX Africa quand ce n\'était encore qu\'une idée. À ceux qui ont partagé leurs réflexions, donné leur avis avec franchise et accompagné le lancement.\n\nChacun de vos retours a rendu ce projet meilleur. Ce site est aussi le vôtre.\n\nLe travail continue, pour que chaque jeune Africain trouve sa place.'],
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
      c.fillStyle = `rgba(${p.v},.16)`; c.fillRect(0, 0, W, H); g.addColorStop(0, `rgba(${p.v},0)`); g.addColorStop(1, `rgba(${p.v},.86)`); c.fillStyle = g; c.fillRect(0, haut, W, H - haut); return {l: m, r: W - m, t: f.long ? H * .16 : H * .33, b: H - m, bas: true}; }}
};
const FONDS = [['hero-afrique', 'Horizon'], ['groupe-ordinateur', 'Équipe'], ['campus', 'Campus'], ['forum-emploi', 'Rencontre'], ['etudier', 'Étude'], ['agriculture', 'Agriculture']];

/* Pas de mot seul sur la dernière ligne d'un paragraphe */
const para = (c, t, l) => { const w = wrap(c, t, l); return w.length > 1 && c.measureText(w[w.length - 1]).width < l * .24 ? balanced(c, t, l) : w; };
/* ---- Composition : cherche la plus grande taille de texte qui tient ---- */
function composer(c, z, u, m, p, f, rond) {
  const large = z.r - z.l, piedH = 30 * u, sigH = m.nom || m.role ? (rond ? 104 : 84) * u : 0;
  const dispo = z.b - z.t - piedH - 34 * u - (sigH ? sigH + 40 * u : 0), corps = m.texte ? typo(m.texte.replace(/\n{2,}/g, '\u0001')).split('\u0001').map(b => b.split('\n').map(typo).filter(Boolean)).filter(b => b.length) : [];
  const court = m.texte.length < 130, max = (m.texte ? (court ? 78 : 58) : 40) * u * (f.long ? .8 : 1);
  let k;
  for (let s = max; ; s -= u) {
    const ts = Math.min(s * (court ? 1.45 : 2.1), 128 * u * (f.long ? .72 : 1), large * .17), lh = s * 1.36, sp = s * .72; let h = 0;
    c.font = `500 ${ts}px ${SERIF}`; const T = m.titre ? balanced(c, typo(m.titre), large) : [], trop = T.some(l => c.measureText(l).width > large); if (T.length) h += T.length * ts * 1.04 + s * .9;
    c.font = `400 ${s}px ${SERIF}`; const B = corps.map(b => b.flatMap(l => court ? balanced(c, l, large) : para(c, l, large))); B.forEach((b, i) => { h += b.length * lh + (i ? sp : 0); });
    const mot = B.flat().some(l => c.measureText(l).width > large * 1.01);
    k = {s, ts, lh, sp, T, B, h}; if ((h <= dispo && !trop && !mot) || s <= 13 * u) break;
  }
  k.tient = k.h <= dispo + u; k.dispo = dispo; k.sigH = sigH; k.piedH = piedH; k.haut = z.bas ? z.b - piedH - 34 * u - (sigH ? sigH + 40 * u : 0) - k.h : z.t + Math.max(0, (dispo - k.h) * .42); return k;
}
function ecrire(c, z, u, m, p, k, rond, page) {
  c.textBaseline = 'alphabetic'; c.textAlign = 'left'; let y = k.haut;
  c.fillStyle = p.ink; c.font = `500 ${k.ts}px ${SERIF}`; k.T.forEach(l => { y += k.ts * 1.04; c.fillText(l, z.l - k.ts * .02, y - k.ts * .22); }); if (k.T.length) y += k.s * .9;
  c.font = `400 ${k.s}px ${SERIF}`; k.B.forEach((b, i) => { if (i) y += k.sp; b.forEach(l => { y += k.lh; c.fillText(l, z.l, y - k.lh * .3); }); });
  if (k.sigH) { const libre = z.b - k.piedH - 34 * u - k.sigH; let sy = Math.min(libre, y + 40 * u), x = z.l;
    if (rond === 'icone') { const d = 92 * u; drawLogo(c, x, sy, d, p.lb, p.lf); x += d + 20 * u; sy += 6 * u; }
    else if (rond) { const d = 100 * u; c.save(); c.beginPath(); c.arc(x + d / 2, sy + d / 2, d / 2, 0, 7); c.clip(); couvrir(c, rond, x, sy, d, d, .5, .3); c.restore(); c.strokeStyle = p.acc; c.lineWidth = 3 * u; c.beginPath(); c.arc(x + d / 2, sy + d / 2, d / 2, 0, 7); c.stroke(); x += d + 22 * u; sy += 10 * u; }
    else { c.fillStyle = p.acc; c.fillRect(x, sy, 64 * u, 4 * u); sy += 6 * u; }
    const lg = z.r - x, ajuste = (t, poids, px) => { do { c.font = `${poids} ${px}px ${SANS}`; px -= .5 * u; } while (c.measureText(t).width > lg && px > 10 * u); };
    c.fillStyle = p.ink; ajuste(m.nom, 700, 30 * u); c.fillText(m.nom, x, sy + 36 * u); c.fillStyle = p.soft; ajuste(m.role, 500, 23 * u); c.fillText(m.role, x, sy + 68 * u); }
  /* En haut, le logo comme un en-tête de lettre ; en bas, l'adresse */
  if (z.logo != null) { const d = 58 * u; c.font = `800 ${25 * u}px ${SANS}`; const lx = z.bas ? z.r - d - 14 * u - c.measureText('SYX Africa').width : z.l; /* sur une photo, à droite : les visages sont à gauche */ drawLogo(c, lx, z.logo, d, p.lb, p.lf); c.fillStyle = p.ink; c.fillText('SYX Africa', lx + d + 14 * u, z.logo + d / 2 + 9 * u); }
  c.fillStyle = p.soft; c.font = `600 ${21 * u}px ${SANS}`; c.fillText(m.url, z.l, z.b - 6 * u);
  if (page) { c.textAlign = 'right'; c.fillText(page, z.r, z.b - 6 * u); c.textAlign = 'left'; }
}
async function dessiner(cv, o, scale = 1, encore = () => true) {
  const [W, H] = FMTS[o.fmt], st = STYLES[o.style], p = (st.tons[o.ton] || st.tons[0])[2], u = Math.sqrt(W * H) / 1080 * (H / W > 1.5 ? .86 : 1), f = {long: W / H > 1.4, haut: H / W > 1.1};
  await pret; const im = st.photo ? await charger(st.photo === 'moi' ? o.moi : o.fond) : null, rond = o.signe === 'icone' ? 'icone' : o.signe === 'photo' && !st.sansRond ? await charger(o.moi) : null; if (!encore()) return null;
  cv.width = Math.round(W * scale); cv.height = Math.round(H * scale); const c = cv.getContext('2d'); c.scale(scale, scale); c.imageSmoothingQuality = 'high';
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
const DEF = {type: 'merci', titre: TYPES.merci[1], texte: TYPES.merci[2], nom: 'Silas Badagué Yingmon', role: 'Fondateur de SYX Africa', url: 'syxafrica.com', fmt: 'carre', style: 'officiel', tons: {}, signe: 'photo', deux: false, fond: FONDS[0][0], cadre: 50};
let S = {...DEF, ...(garde('syx-messages') || {})}, page = 0, tour = 0, perso = {moi: '', fond: ''}, opps = null;
if (S.rond === false) S.signe = 'nom'; delete S.rond; // ancien réglage : une case à cocher
if (!['photo', 'icone', 'nom'].includes(S.signe)) S.signe = 'photo'; if (!STYLES[S.style]) S.style = 'officiel'; if (!FMTS[S.fmt]) S.fmt = 'carre'; if (!TYPES[S.type]) S.type = 'libre';
const sauver = () => garde('syx-messages', S);
const parties = () => (S.deux && couper(S.texte)) || [S.texte];
const options = (i, style = S.style) => { const P = parties(), n = P.length; return {...S, style, ton: S.tons[style] || 0, texte: P[i] || '', titre: i ? '' : S.titre, nom: i === n - 1 ? (S.type === 'citation' && S.nom ? 'Partagée par ' + S.nom : S.nom) : '', role: i === n - 1 ? S.role : '', page: n > 1 && i < n - 1 ? 'À suivre (1/2)' : '', moi: perso.moi || MOI, fond: S.fond === 'perso' && perso.fond ? perso.fond : `../img/${S.fond === 'perso' ? FONDS[0][0] : S.fond}-1200.webp`}; };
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
  $('#mg-fonds').hidden = st.photo !== 'fond'; on('[data-sg]', b => b.dataset.sg === S.signe); $('#mg-sp').hidden = !st.sansRond || S.signe !== 'photo'; $('#mg-src').hidden = !['opportunite', 'citation'].includes(S.type); $('#mg-moi').hidden = st.photo !== 'moi' && S.signe !== 'photo';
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
    <div><span class="lb">Signature</span><div class="mg-si"><input type="text" id="mg-no" maxlength="60" aria-label="Nom" placeholder="Nom"><input type="text" id="mg-ro" maxlength="60" aria-label="Fonction" placeholder="Fonction"></div>
      <div class="qx-row" style="margin-top:8px"><div class="mg-ty" role="group" aria-label="À côté du nom"><button type="button" data-sg="photo">Ma photo</button><button type="button" data-sg="icone">Icône SYX Africa</button><button type="button" data-sg="nom">Nom seul</button></div><button class="btn line" type="button" id="mg-moi">Changer ma photo</button></div><p class="muted sm" id="mg-sp" style="margin:8px 0 0" hidden>Dans ce style, votre photo est déjà en grand : elle n'est pas répétée près du nom.</p></div>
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
box.addEventListener('change', e => { if (e.target.id === 'mg-fi' && e.target.files[0]) { const u = URL.createObjectURL(e.target.files[0]); charger(u).then(i => { if (!i) return dire('Cette photo ne s\'ouvre pas. Essayez une image JPEG ou PNG.'); perso[pour] = u; if (pour === 'fond') S.fond = 'perso'; etat(); maj(); dire('Votre photo sert à cette image. Elle n\'est pas envoyée sur le site, et il faudra la choisir à nouveau la prochaine fois.'); }); }
});
box.addEventListener('input', e => { const k = {'mg-ti': 'titre', 'mg-tx': 'texte', 'mg-no': 'nom', 'mg-ro': 'role', 'mg-cd': 'cadre'}[e.target.id]; if (!k) return; S[k] = k === 'cadre' ? +e.target.value : e.target.value; if (k === 'texte' && S.deux && !couper(S.texte)) S.deux = false; maj(false); });

const css = document.createElement('style'); css.textContent = `
#msg-box [hidden]{display:none!important}
/* L'image, les pages et les styles restent ensemble à l'écran : l'image ne passe plus par-dessus les styles */
.mg-g{position:sticky;top:20px}.mg-g .qx-prev{position:static}.mg-g .qx-prev canvas{max-height:max(260px,calc(100vh - 270px))}
@media(max-width:980px){.mg-g{position:static}.mg-g .qx-prev canvas{max-height:72vh}}
.mg-st{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-top:14px}.mg-st button{border:0;background:none;padding:0;cursor:pointer;font:600 13px system-ui,sans-serif;color:var(--ink);display:grid;gap:6px;justify-items:center}.mg-st canvas{width:100%;height:auto;display:block;border-radius:8px;outline:1px solid var(--rule);outline-offset:0}.mg-st .on canvas{outline:3px solid var(--gold);outline-offset:2px}
.mg-ty{display:flex;flex-wrap:wrap;gap:7px}.mg-ty button{font:600 13.5px system-ui,sans-serif;padding:8px 13px;border-radius:999px;border:1px solid var(--rule);background:var(--card);color:var(--ink);cursor:pointer}.mg-ty .on{background:var(--navy);border-color:var(--navy);color:#fff}html.dark .mg-ty .on{background:var(--gold);border-color:var(--gold);color:#102653}
#msg-box textarea{width:100%;font:inherit;font-size:15px;line-height:1.5;padding:10px 12px;border-radius:10px;border:1px solid var(--rule);background:var(--card);color:var(--ink);resize:vertical}
.mg-si{display:grid;grid-template-columns:1fr 1fr;gap:8px}.mg-im{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.mg-im button{padding:0;border:0;border-radius:8px;overflow:hidden;cursor:pointer;aspect-ratio:4/3;background:var(--tint);color:var(--ink);font:600 12.5px system-ui,sans-serif}.mg-im img{width:100%;height:100%;object-fit:cover;display:block}.mg-im .on{outline:3px solid var(--gold);outline-offset:1px}
.mg-cd{display:flex;gap:10px;align-items:center;font-size:13.5px;margin-top:10px}.mg-cd input{flex:1}
@media(max-width:560px){.mg-si{grid-template-columns:1fr}.mg-st{gap:6px}.mg-st button{font-size:12px}}`; document.head.appendChild(css);
window.SYXMessages = {dessiner, options}; // essais
let monte = false; new IntersectionObserver(E => { if (!monte && E.some(e => e.isIntersecting)) { monte = true; monter(); } }).observe(document.querySelector('#messages-img'));
})();
