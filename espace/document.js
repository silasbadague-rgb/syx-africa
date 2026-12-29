/* Les documents de l'équipe SYX Africa : couverture, sommaire, parties, tableaux et signature.
   Un seul moteur pour l'aperçu (canvas), le PDF (jsPDF, lib/) et Word (.docx). Utilisé par /espace (bureau.js) et par /admin (bureau.js).
   d : {titre, sous_titre, auteur, fonction, destinataire, lieu, date, debut, fin, confidentiel, sommaire, langue, couverture, couleur, parties: [{t, x}], annexes: [{t, c, l}], genre}
   Dans le texte : une ligne qui commence par « - » fait une liste, « 1. » une liste numérotée, **mots** passe en gras. */
var SYXDoc = (() => {
  'use strict';
  const SELF = (document.currentScript && document.currentScript.src) || location.href, LIB = new URL('../lib/', SELF).href;
  // fond de la couverture, texte dessus, couleur vive, texte dans les pages, voile clair
  const PAL = {
    bleu: {n: ['Bleu', 'Blue'], f: '#2457c5', s: '#ffffff', v: '#f0b432', t: '#1d47a3', c: '#eaf1ff'},
    terre: {n: ['Terre', 'Terracotta'], f: '#c8492a', s: '#ffffff', v: '#f6c667', t: '#a63a1f', c: '#fdeee9'},
    vert: {n: ['Vert', 'Green'], f: '#14694a', s: '#ffffff', v: '#f0b432', t: '#14694a', c: '#e6f4ec'},
    or: {n: ['Or', 'Gold'], f: '#f0b432', s: '#102653', v: '#d9552b', t: '#8a5c05', c: '#fdf5e1'},
    violet: {n: ['Violet', 'Purple'], f: '#5b3cc4', s: '#ffffff', v: '#f0b432', t: '#4c31a8', c: '#f0ecfd'},
    nuit: {n: ['Bleu nuit', 'Navy'], f: '#102653', s: '#ffffff', v: '#dda52b', t: '#102653', c: '#eef1f7'}
  };
  const MOTIF = ['#102653', '#2f5fb3', '#cfe0fb', '#f0b432', '#d9552b', '#ffffff'];
  const COUV = {motifs: ['Motifs', 'Patterns'], bandeau: ['Bandeau', 'Band'], sobre: ['Sobre', 'Plain']};
  const T = (d, fr, en) => d.langue === 'en' ? en : fr;
  const jour = (s, d) => { const x = new Date(String(s || '').slice(0, 10) + 'T12:00:00'); if (isNaN(x)) return ''; const r = x.toLocaleDateString(d.langue === 'en' ? 'en-GB' : 'fr-FR', {day: 'numeric', month: 'long', year: 'numeric'}); return d.langue !== 'en' && x.getDate() === 1 ? r.replace(/^1 /, '1er ') : r; };
  const periode = d => d.debut && d.fin ? (d.debut === d.fin ? jour(d.debut, d) : T(d, 'Du ', 'From ') + jour(d.debut, d) + T(d, ' au ', ' to ') + jour(d.fin, d)) : d.debut ? T(d, 'Depuis le ', 'Since ') + jour(d.debut, d) : d.fin ? T(d, 'Jusqu’au ', 'Until ') + jour(d.fin, d) : '';
  const genre = d => d.genre === 'cahier' ? T(d, 'Cahier des charges', 'Specifications') : T(d, 'Rapport', 'Report');
  const infos = d => [[T(d, 'Présenté par', 'Prepared by'), [d.auteur, d.fonction].filter(Boolean).join(', ')], [T(d, 'À l’attention de', 'For the attention of'), d.destinataire], [T(d, 'Période', 'Period'), periode(d)], [T(d, 'Date', 'Date'), [d.lieu, jour(d.date, d)].filter(Boolean).join(', ')]].filter(x => x[1]);
  const slug = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'document';
  // Les polices jointes couvrent le français et l'anglais : tout autre signe serait un carré vide dans le PDF
  const PONCT = {'\u00a0': ' ', '\u202f': ' ', '\u2009': ' ', '\u2192': '>', '\u2713': '-', '\u2011': '-', '\ufeff': ''};
  const propre = s => String(s ?? '').normalize('NFC').replace(/[\u00a0\u202f\u2009\u2192\u2713\u2011\ufeff]/g, c => PONCT[c]).replace(/[^\n\u0020-\u007e\u00a0-\u00ff\u0131\u0152\u0153\u02c6\u02dc\u2013\u2014\u2018-\u201e\u2020-\u2022\u2026\u2030\u2039\u203a\u20ac\u2122]/g, '');
  const illisible = d => { const s = [d.titre, d.sous_titre, ...(d.parties || []).flatMap(p => [p.t, p.x])].join('').replace(/\s/g, ''); return s.length > 0 && propre(s).length < s.length * .97; };

  /* ----- Le texte d'une partie, découpé en blocs ----- */
  const blocs = x => { const out = []; String(x || '').split('\n').forEach(l => { l = l.trim(); if (!l) { out.push(null); return; }
    let m; if ((m = l.match(/^[-•*]\s+(.*)$/)) && !/^\*\*/.test(l)) out.push({k: 'puce', x: m[1]}); else if ((m = l.match(/^(\d{1,2})[.)]\s+(.*)$/))) out.push({k: 'num', n: m[1], x: m[2]}); else out.push({k: 'p', x: l}); });
    return out.filter((b, i) => b || (i && out[i - 1])); };
  const gras = s => String(s).split(/\*\*/).map((x, i, L) => ({x, g: i % 2 === 1 && i < L.length - 1})).filter(r => r.x);

  /* ----- La couverture, en millimètres (210 × 297), dessinée une seule fois pour l'écran, le PDF et Word ----- */
  const h = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  const PAIRES = [[0, 3], [5, 4], [4, 3], [2, 0], [3, 1], [1, 2], [0, 5], [5, 1], [3, 0], [4, 5], [1, 5], [2, 4]];
  function carreau(P, x, y, s, g) {
    const [a, b] = PAIRES[Math.floor(h(g, 2) * PAIRES.length)], F = MOTIF[b], B = MOTIF[a], k = Math.floor(h(g, 7) * 8), r = Math.floor(h(g, 5) * 4);
    P.rect(x, y, s + .05, s + .05, B);
    // points du motif, tournés d'un quart de tour autour du centre
    const q = (u, v) => { for (let i = 0; i < r; i++) [u, v] = [1 - v, u]; return [x + u * s, y + v * s]; }, poly = (pts, c = F) => P.poly(pts.map(p => q(...p)), c);
    const K = .5523, arc = (cx, cy, ry, qd) => { const S = [[1, 0], [0, 1], [-1, 0], [0, -1]], A = S[qd], Z = S[(qd + 1) % 4]; return [[cx + A[0] * ry, cy + A[1] * ry], [cx + (A[0] + Z[0] * K) * ry, cy + (A[1] + Z[1] * K) * ry], [cx + (Z[0] + A[0] * K) * ry, cy + (Z[1] + A[1] * K) * ry], [cx + Z[0] * ry, cy + Z[1] * ry]]; };
    const forme = (cx, cy, ry, qs, c = F) => { const C = []; qs.forEach(z => { const a4 = arc(cx, cy, ry, z); C.push(a4.map(p => q(...p))); }); P.courbe(C, qs.length < 4 ? q(cx, cy) : null, c); };
    if (k === 0) forme(0, 0, 1, [0]);
    else if (k === 1) { const w = .13; poly([[0, w], [w, 0], [1, 1 - w], [1 - w, 1]]); poly([[1 - w, 0], [1, w], [w, 1], [0, 1 - w]]); }
    else if (k === 2) { forme(.5, 0, .5, [0, 1]); forme(.5, .5, .5, [0, 1]); }
    else if (k === 3) { forme(0, 0, .95, [0]); forme(0, 0, .72, [0], B); forme(0, 0, .5, [0]); forme(0, 0, .27, [0], B); }
    else if (k === 4) { poly([[.5, 0], [1, .5], [.5, 1], [0, .5]]); poly([[.5, .3], [.7, .5], [.5, .7], [.3, .5]], B); }
    else if (k === 5) { poly([[0, 0], [.5, .33], [1, 0], [1, .33], [.5, .66], [0, .33]]); poly([[0, .5], [.5, .83], [1, .5], [1, .83], [.5, 1], [0, .83]]); }
    else if (k === 6) { for (const [u, v] of [[0, 0], [.5, 0], [0, .5], [.5, .5]]) poly([[u, v + .5], [u + .5, v], [u + .5, v + .5]]); }
    else { forme(.5, .5, .42, [0, 1, 2, 3]); forme(.5, .5, .2, [0, 1, 2, 3], B); }
  }
  function logo(P, x, y, s, fond, trait) { // le signe de SYX Africa
    const u = s / 100; P.rond(x + s / 2, y + s / 2, s / 2, fond);
    const L = (a, b, c, e) => { const dx = c - a, dy = e - b, n = Math.hypot(dx, dy), ox = -dy / n * 5, oy = dx / n * 5; P.poly([[a + ox, b + oy], [c + ox, e + oy], [c - ox, e - oy], [a - ox, b - oy]].map(p => [x + p[0] * u, y + p[1] * u]), trait); };
    L(28, 72, 64, 36); L(29, 29, 43, 43); L(57, 57, 71, 71); P.poly([[51, 27], [73, 27], [73, 49]].map(p => [x + p[0] * u, y + p[1] * u]), '#e0a82e');
  }
  function couverture(P, d) {
    const C = PAL[d.couleur] || PAL.bleu, m = 20, st = COUV[d.couverture] ? d.couverture : 'motifs', g0 = String(d.titre || '').length + 3;
    const plein = st === 'motifs', sur = plein ? C.s : '#102653', doux = plein ? C.s : '#5d6880', W = st === 'bandeau' ? 210 - 62 - m : 170, X = st === 'bandeau' ? 62 : m;
    if (plein) { P.rect(0, 0, 210, 297, C.f); const s = 42; for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) carreau(P, i * s, 297 - s * 2 + j * s, s, g0 + i * 7 + j * 31); }
    else { P.rect(0, 0, 210, 297, '#ffffff');
      if (st === 'bandeau') { P.rect(0, 0, 42, 297, C.f); const s = 42; for (let j = 0; j < 8; j++) if (j !== 2 && j !== 3 && j !== 4) carreau(P, 0, j * s, s, g0 + j * 13); }
      else { P.rect(0, 0, 210, 5, C.f); P.rect(0, 5, 210, 1.4, C.v); P.rect(m, 262, 170, .3, '#d5dbe6'); } }
    logo(P, X, 22, 15, plein ? '#ffffff' : '#102653', plein ? '#102653' : '#ffffff'); P.texte('SYX Africa', X + 19, 32, 17, 'T', sur);
    let y = st === 'sobre' ? 96 : 76;
    P.texte(genre(d) + (d.confidentiel ? '  ·  ' + T(d, 'Confidentiel', 'Confidential') : ''), X, y, 12, 'G', plein ? C.s : C.t); y += 6;
    P.rect(X, y, 22, 1.6, C.v); y += 16;
    let c = 34, L = P.lignes(d.titre || T(d, 'Titre du document', 'Document title'), c, 'T', W); while ((L.length > 4 || L.some(l => P.large(l, c, 'T') > W)) && c > 17) { c -= 2; L = P.lignes(d.titre || '', c, 'T', W); }
    L.slice(0, 7).forEach(l => { P.texte(l, X, y, c, 'T', sur); y += c * .39; });
    if (d.sous_titre) { y += 3; P.lignes(d.sous_titre, 14, 'N', W).slice(0, 4).forEach(l => { P.texte(l, X, y, 14, 'N', doux); y += 6.6; }); }
    // Les renseignements, au-dessus des motifs
    const I = infos(d), LI = I.map(([a, b]) => [a, P.lignes(b, 11, 'G', W - 52).slice(0, 2)]), haut = LI.reduce((s, x) => s + x[1].length * 5 + 3.4, 0); let z = Math.max(y + 8, (plein ? 203 : 254) - haut);
    LI.forEach(([a, b]) => { P.texte(a, X, z, 10.5, 'N', doux); b.forEach((l, i) => P.texte(l, X + 52, z + i * 5, 11, 'G', sur)); z += b.length * 5 + 3.4; });
    if (st === 'sobre') P.texte('syxafrica.com', m, 270, 10, 'G', C.t); else if (st === 'bandeau') P.texte('syxafrica.com', X, 277, 10, 'G', C.t);
  }
  const couper = (mesure, s, w) => { const out = []; String(s).split('\n').forEach(par => { let l = ''; par.split(' ').forEach(mot => { while (mesure(mot) > w && mot.length > 1) { let n = mot.length - 1; while (n > 1 && mesure((l ? l + ' ' : '') + mot.slice(0, n)) > w) n--; if (l && n <= 1) { out.push(l); l = ''; continue; } out.push((l ? l + ' ' : '') + mot.slice(0, n)); l = ''; mot = mot.slice(n); }
    const e = l ? l + ' ' + mot : mot; if (mesure(e) > w && l) { out.push(l); l = mot; } else l = e; }); out.push(l); }); return out; };

  /* Écran : canvas. ech : pixels par millimètre */
  const POL = {T: '780 {}px Archivo, "Arial Narrow", sans-serif', G: '700 {}px Inter, system-ui, sans-serif', N: '400 {}px Inter, system-ui, sans-serif'};
  function pinceau(ctx, ech) {
    const pol = (c, p) => { ctx.font = POL[p].replace('{}', (c * .35278 * ech).toFixed(2)); }, P = {
      rect: (x, y, w, H, f) => { ctx.fillStyle = f; ctx.fillRect(x * ech, y * ech, w * ech, H * ech); },
      poly: (pts, f) => { ctx.fillStyle = f; ctx.beginPath(); pts.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p[0] * ech, p[1] * ech)); ctx.closePath(); ctx.fill(); },
      courbe: (C, centre, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(C[0][0][0] * ech, C[0][0][1] * ech); C.forEach(a => ctx.bezierCurveTo(a[1][0] * ech, a[1][1] * ech, a[2][0] * ech, a[2][1] * ech, a[3][0] * ech, a[3][1] * ech)); if (centre) ctx.lineTo(centre[0] * ech, centre[1] * ech); ctx.closePath(); ctx.fill(); },
      rond: (x, y, r, f) => { ctx.fillStyle = f; ctx.beginPath(); ctx.arc(x * ech, y * ech, r * ech, 0, 7); ctx.fill(); },
      texte: (s, x, y, c, p, f) => { pol(c, p); ctx.fillStyle = f; ctx.fillText(s, x * ech, y * ech); },
      large: (s, c, p) => { pol(c, p); return ctx.measureText(s).width / ech; }
    };
    P.lignes = (s, c, p, w) => couper(z => P.large(z, c, p), s, w); return P;
  }
  const polices = () => document.fonts ? Promise.all(['780 40px Archivo', '700 20px Inter', '400 20px Inter'].map(f => document.fonts.load(f, 'Aé').catch(() => {}))) : Promise.resolve();
  function apercu(cv, d) { const ech = cv.width / 210; cv.height = Math.round(297 * ech); couverture(pinceau(cv.getContext('2d'), ech), d); }

  /* PDF : du vrai texte, que l'on peut sélectionner et chercher */
  let biblio = null;
  const octets = async f => { const r = await fetch(LIB + f); if (!r.ok) throw new Error(f); const u = new Uint8Array(await r.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
  const charger = () => biblio || (biblio = Promise.all([window.jspdf ? 0 : new Promise((ok, non) => { const s = document.createElement('script'); s.src = LIB + 'jspdf-2.5.1.umd.min.js'; s.onload = ok; s.onerror = non; document.head.append(s); }), octets('archivo-titre.ttf'), octets('inter-texte.ttf'), octets('inter-gras.ttf')]).catch(e => { biblio = null; throw e; }));
  async function pdf(d0) {
    const [, a, n, g] = await charger(), d = nettoyer(d0), C = PAL[d.couleur] || PAL.bleu, doc = new window.jspdf.jsPDF({unit: 'mm', format: 'a4', compress: true});
    [['T', a], ['N', n], ['G', g]].forEach(([k, b]) => { doc.addFileToVFS(k + '.ttf', b); doc.addFont(k + '.ttf', 'syx' + k, 'normal'); });
    const pol = (c, p) => { doc.setFont('syx' + p, 'normal'); doc.setFontSize(c); };
    const P = {
      rect: (x, y, w, H, f) => { doc.setFillColor(f); doc.rect(x, y, w, H, 'F'); },
      poly: (pts, f) => { doc.setFillColor(f); doc.lines(pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]), pts[0][0], pts[0][1], [1, 1], 'F', true); },
      courbe: (K, centre, f) => { doc.setFillColor(f); const o = K[0][0], L = []; let p = o; K.forEach(q => { L.push([q[1][0] - p[0], q[1][1] - p[1], q[2][0] - p[0], q[2][1] - p[1], q[3][0] - p[0], q[3][1] - p[1]]); p = q[3]; }); if (centre) L.push([centre[0] - p[0], centre[1] - p[1]]); doc.lines(L, o[0], o[1], [1, 1], 'F', true); },
      rond: (x, y, r, f) => { doc.setFillColor(f); doc.circle(x, y, r, 'F'); },
      texte: (s, x, y, c, p, f) => { pol(c, p); doc.setTextColor(f); doc.text(String(s), x, y); },
      large: (s, c, p) => { pol(c, p); return doc.getTextWidth(String(s)); }
    }; P.lignes = (s, c, p, w) => couper(z => P.large(z, c, p), s, w);
    doc.setProperties({title: d.titre, author: d.auteur || 'SYX Africa', subject: genre(d), creator: 'SYX Africa'}); doc.setLanguage(d.langue === 'en' ? 'en-GB' : 'fr-FR');
    couverture(P, d);
    const G = 22, W = 210 - 2 * G, BAS = 272, som = [], S = d.parties.filter(p => String(p.x || '').trim()), avecSom = d.sommaire && S.length + d.annexes.length >= 4;
    let y = 0; const page = () => { doc.addPage(); y = 34; }, place = v => { if (y + v > BAS) page(); };
    let pSom = 0; if (avecSom) { page(); pSom = doc.getNumberOfPages(); }
    // Une ligne où des mots en gras se mêlent au texte
    const riche = (s, x, w, c = 10.5, ih = 5.6, coul = '#1b2438') => { const M = []; gras(s).forEach(r => r.x.split(/(\s+)/).forEach(z => { if (z) M.push({z: /^\s+$/.test(z) ? ' ' : z, p: r.g ? 'G' : 'N'}); }));
      let L = [], l = 0; const pousse = () => { place(ih); let u = x; L.forEach(m => { P.texte(m.z, u, y, c, m.p, coul); u += m.l; }); y += ih; L = []; l = 0; };
      M.forEach(m => { let morceaux = [m.z]; if (P.large(m.z, c, m.p) > w) morceaux = couper(z => P.large(z, c, m.p), m.z, w); morceaux.forEach(z => { const lz = P.large(z, c, m.p); if (l + lz > w && L.length) { pousse(); if (z === ' ') return; } if (z === ' ' && !L.length) return; L.push({z, p: m.p, l: lz}); l += lz; }); }); if (L.length) pousse(); };
    const titreP = (t, n) => { if (!y) page(); if (y > 34) y += 7; const L = P.lignes((n ? n + '. ' : '') + t, 16, 'T', W); place(L.length * 7 + 16); som.push([(n ? n + '. ' : '') + t, doc.getNumberOfPages()]); P.rect(G, y - 6.2, 12, 1.2, C.v); y += 2.6; L.forEach(l => { P.texte(l, G, y, 16, 'T', C.t); y += 7; }); y += 2; };
    page(); if (!S.length && !d.annexes.length) P.texte(T(d, 'Aucun texte pour le moment.', 'No text yet.'), G, y, 11, 'N', '#5d6880');
    S.forEach((p, i) => { titreP(p.t || T(d, 'Partie', 'Section'), i + 1); blocs(p.x).forEach(b => { if (!b) { y += 2.4; return; } if (b.k === 'p') { riche(b.x, G, W); y += 1.4; } else { place(5.6); if (b.k === 'puce') P.rond(G + 2.2, y - 1.3, .85, C.v); else P.texte(b.n + '.', G + .5, y, 10.5, 'G', C.t); riche(b.x, G + 7, W - 7); y += .8; } }); });
    d.annexes.forEach(A => { titreP(A.t, 0); const nc = A.c.length; if (!A.l.length) { P.texte(T(d, 'Rien sur cette période.', 'Nothing for this period.'), G, y, 10.5, 'N', '#5d6880'); y += 6; return; }
      // Largeur des colonnes selon leur contenu
      const p = A.c.map((c, i) => Math.min(60, Math.max(9, ...[c, ...A.l.map(r => r[i] || '')].map(s => String(s).length)))), tot = p.reduce((a, b) => a + b, 0), LW = p.map(v => v / tot * W), X = LW.map((_, i) => G + LW.slice(0, i).reduce((a, b) => a + b, 0));
      const entete = () => { const L = A.c.map((c, i) => P.lignes(c, 9, 'G', LW[i] - 4)), H = Math.max(...L.map(x => x.length)) * 4.4 + 4; place(H + 10); P.rect(G, y - 1, W, H, C.t); L.forEach((x, i) => x.forEach((l, k) => P.texte(l, X[i] + 2, y + 3.6 + k * 4.4, 9, 'G', '#ffffff'))); y += H - 1; }; entete();
      A.l.forEach((r, n) => { const L = A.c.map((_, i) => P.lignes(r[i] || '', 9.2, 'N', LW[i] - 4)), H = Math.max(...L.map(x => x.length)) * 4.5 + 3.4; if (y + H > BAS) { page(); entete(); } if (n % 2) P.rect(G, y, W, H, C.c); P.rect(G, y + H, W, .15, '#d5dbe6'); L.forEach((x, i) => x.forEach((l, k) => P.texte(l, X[i] + 2, y + 4.6 + k * 4.5, 9.2, 'N', '#1b2438'))); y += H; }); y += 5; });
    if (d.auteur && (S.length || d.annexes.length)) { if (y + 21 > BAS + 5) page(); y += 10; const f = [d.lieu && T(d, 'Fait à ', 'Done at ') + d.lieu, d.date && T(d, 'le ', 'on ') + jour(d.date, d)].filter(Boolean).join(', '); if (f) { P.texte(f.charAt(0).toUpperCase() + f.slice(1), G + 95, y, 10.5, 'N', '#1b2438'); y += 7; } P.texte(d.auteur, G + 95, y, 11, 'G', '#102653'); if (d.fonction) P.texte(P.lignes(d.fonction, 10, 'N', W - 95)[0], G + 95, y + 5, 10, 'N', '#5d6880'); }
    if (pSom) { doc.setPage(pSom); y = 40; P.texte(T(d, 'Sommaire', 'Contents'), G, y, 22, 'T', C.t); P.rect(G, y + 4, 16, 1.4, C.v); y += 19;
      som.slice(0, 26).forEach(([t, p]) => { let l = t; while (P.large(l, 11, 'N') > W - 18 && l.length > 4) l = l.slice(0, -2); if (l !== t) l = l.trim() + '…'; P.texte(l, G, y, 11, 'N', '#1b2438'); const u = G + P.large(l, 11, 'N') + 2, v = 210 - G - 9; doc.setDrawColor('#c3cbda'); doc.setLineWidth(.25); doc.setLineDashPattern([.4, 1.2], 0); if (v > u) doc.line(u, y - .6, v, y - .6); doc.setLineDashPattern([], 0); const q = String(p - 1); P.texte(q, 210 - G - P.large(q, 11, 'G'), y, 11, 'G', C.t); doc.link(G, y - 5, W, 7, {pageNumber: p}); y += 8.4; }); }
    const tot = doc.getNumberOfPages(); for (let i = 2; i <= tot; i++) { doc.setPage(i); logo(P, G, 12, 7, '#102653', '#ffffff'); let l = d.titre; while (P.large(l, 9, 'N') > 118) l = l.slice(0, -2); P.texte(l === d.titre ? l : l.trim() + '…', G + 10, 16.7, 9, 'N', '#5d6880'); if (d.confidentiel) { const c = T(d, 'Confidentiel', 'Confidential'); P.texte(c, 210 - G - P.large(c, 9, 'G'), 16.7, 9, 'G', C.t); }
      P.rect(G, 21, W, .2, '#d5dbe6'); P.rect(G, 280, W, .2, '#d5dbe6'); P.texte('SYX Africa  ·  syxafrica.com', G, 286, 8.5, 'N', '#5d6880'); const q = `${i - 1} / ${tot - 1}`; P.texte(q, 210 - G - P.large(q, 8.5, 'G'), 286, 8.5, 'G', '#102653'); }
    return doc;
  }
  const nettoyer = d => ({...d, titre: propre(d.titre) || T(d, 'Document', 'Document'), sous_titre: propre(d.sous_titre), auteur: propre(d.auteur), fonction: propre(d.fonction), destinataire: propre(d.destinataire), lieu: propre(d.lieu), sommaire: d.sommaire !== false, parties: (d.parties || []).map(p => ({t: propre(p.t), x: propre(p.x)})), annexes: (d.annexes || []).map(a => ({t: propre(a.t), c: a.c.map(propre), l: a.l.map(r => r.map(propre))}))});

  /* Word : un vrai fichier .docx, à compléter ensuite dans Word, Google Docs ou LibreOffice */
  const X = s => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1; t[i] = c >>> 0; } return u => { let c = ~0; for (let i = 0; i < u.length; i++) c = t[(c ^ u[i]) & 255] ^ c >>> 8; return ~c >>> 0; }; })();
  function zip(F) { const enc = new TextEncoder(), out = [], rep = []; let pos = 0;
    const n2 = v => [v & 255, v >> 8 & 255], n4 = v => [v & 255, v >>> 8 & 255, v >>> 16 & 255, v >>> 24 & 255];
    F.forEach(([nom, c]) => { const n = enc.encode(nom), u = typeof c === 'string' ? enc.encode(c) : c, k = CRC(u), tete = [...n2(20), ...n2(0x800), ...n2(0), ...n2(0), ...n2(0x5a21), ...n4(k), ...n4(u.length), ...n4(u.length), ...n2(n.length), ...n2(0)];
      out.push(new Uint8Array([0x50, 0x4b, 3, 4, ...tete]), n, u); rep.push(new Uint8Array([0x50, 0x4b, 1, 2, ...n2(20), ...tete, ...n2(0), ...n2(0), ...n2(0), ...n4(0), ...n4(pos)]), n); pos += 30 + n.length + u.length; });
    const t = rep.reduce((s, r) => s + r.length, 0); return new Blob([...out, ...rep, new Uint8Array([0x50, 0x4b, 5, 6, 0, 0, 0, 0, ...n2(F.length), ...n2(F.length), ...n4(t), ...n4(pos), 0, 0])], {type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}); }
  async function word(d) {
    await polices(); const C = PAL[d.couleur] || PAL.bleu, coul = C.t.slice(1), cv = document.createElement('canvas'); cv.width = 1240; apercu(cv, d);
    const img = new Uint8Array(await (await new Promise(ok => cv.toBlob(ok, 'image/png'))).arrayBuffer());
    const run = (s, p = '') => `<w:r>${p ? `<w:rPr>${p}</w:rPr>` : ''}<w:t xml:space="preserve">${X(s)}</w:t></w:r>`, riche = s => gras(s).map(r => run(r.x, r.g ? '<w:b/>' : '')).join('');
    const par = (c, st, plus = '') => `<w:p><w:pPr>${st ? `<w:pStyle w:val="${st}"/>` : ''}${plus}</w:pPr>${c}</w:p>`, S = (d.parties || []).filter(p => String(p.x || '').trim()), EM = v => Math.round(v * 36000);
    const image = `<w:p><w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="2" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionV><wp:extent cx="${EM(210)}" cy="${EM(297)}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="1" name="Couverture" descr="${X(d.titre)}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="1" name="c.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${EM(210)}" cy="${EM(297)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r></w:p>`;
    const cel = (c, w, t) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${t ? `<w:shd w:val="clear" w:color="auto" w:fill="${coul}"/>` : ''}</w:tcPr>${par(run(c, (t ? '<w:b/><w:color w:val="FFFFFF"/>' : '') + '<w:sz w:val="18"/>'), '', '<w:spacing w:before="40" w:after="40"/>')}</w:tc>`;
    const tab = A => { const w = Math.floor(9070 / A.c.length); return `<w:tbl><w:tblPr><w:tblW w:w="9070" w:type="dxa"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(b => `<w:${b} w:val="single" w:sz="4" w:space="0" w:color="D5DBE6"/>`).join('')}</w:tblBorders></w:tblPr><w:tblGrid>${A.c.map(() => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid><w:tr><w:trPr><w:tblHeader/></w:trPr>${A.c.map(c => cel(c, w, 1)).join('')}</w:tr>${A.l.map(r => `<w:tr>${A.c.map((_, i) => cel(r[i] || '', w)).join('')}</w:tr>`).join('')}</w:tbl>`; };
    const corps = S.map((p, i) => par(run(`${i + 1}. ${p.t || T(d, 'Partie', 'Section')}`), 'Titre1') + blocs(p.x).map(b => !b ? '' : b.k === 'p' ? par(riche(b.x)) : par(run((b.k === 'puce' ? '•' : b.n + '.') + '\u00a0\u00a0') + riche(b.x), '', '<w:ind w:left="425" w:hanging="283"/>')).join('')).join('')
      + (d.annexes || []).map(A => par(run(A.t), 'Titre1') + (A.l.length ? tab(A) + par('') : par(run(T(d, 'Rien sur cette période.', 'Nothing for this period.'))))).join('')
      + (d.auteur ? par(run([d.lieu, jour(d.date, d)].filter(Boolean).join(', ')), '', '<w:keepNext/><w:spacing w:before="480"/><w:jc w:val="right"/>') + par(run(d.auteur, '<w:b/>'), '', '<w:keepNext/><w:jc w:val="right"/>') + (d.fonction ? par(run(d.fonction), '', '<w:jc w:val="right"/>') : '') : '');
    const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', LG = d.langue === 'en' ? 'en-GB' : 'fr-FR', st = (id, nom, p, r) => `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${nom}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr>${p}</w:pPr><w:rPr>${r}</w:rPr></w:style>`;
    return zip([['[Content_Types].xml', `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>`],
      ['_rels/.rels', `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`],
      ['word/_rels/document.xml.rels', `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/couverture.png"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>`],
      ['word/styles.xml', `${H}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:color w:val="1B2438"/><w:sz w:val="22"/><w:lang w:val="${LG}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${st('Titre1', 'heading 1', '<w:keepNext/><w:spacing w:before="360" w:after="120"/><w:outlineLvl w:val="0"/>', `<w:b/><w:color w:val="${coul}"/><w:sz w:val="32"/>`)}</w:styles>`],
      ['word/footer1.xml', `${H}<w:ftr ${NS}>${par(run(`SYX Africa · ${d.titre} · `, '<w:color w:val="5D6880"/><w:sz w:val="17"/>') + '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>')}</w:ftr>`],
      ['word/document.xml', `${H}<w:document ${NS}><w:body>${image}<w:p><w:r><w:br w:type="page"/></w:r></w:p>${corps}<w:sectPr><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1417" w:right="1417" w:bottom="1417" w:left="1417" w:header="708" w:footer="708" w:gutter="0"/><w:titlePg/></w:sectPr></w:body></w:document>`],
      ['word/media/couverture.png', img]]);
  }
  /* Les pages, à l'écran : le même contenu que le PDF, en HTML */
  const html = d => { const S = (d.parties || []).filter(p => String(p.x || '').trim()), riche = z => gras(z).map(r => r.g ? `<b>${X(r.x)}</b>` : X(r.x)).join('');
    return `<div class="dx" style="--dx:${(PAL[d.couleur] || PAL.bleu).t};--dv:${(PAL[d.couleur] || PAL.bleu).v}">` + (S.map((p, i) => `<h3>${i + 1}. ${X(p.t || T(d, 'Partie', 'Section'))}</h3>${blocs(p.x).map(b => !b ? '' : b.k === 'p' ? `<p>${riche(b.x)}</p>` : `<p class="dl"><i>${b.k === 'puce' ? '•' : X(b.n) + '.'}</i><span>${riche(b.x)}</span></p>`).join('')}`).join('')
      + (d.annexes || []).map(A => `<h3>${X(A.t)}</h3>${A.l.length ? `<div class="dt"><table><tr>${A.c.map(c => `<th>${X(c)}</th>`).join('')}</tr>${A.l.map(r => `<tr>${A.c.map((_, i) => `<td>${X(r[i] || '')}</td>`).join('')}</tr>`).join('')}</table></div>` : `<p class="dv">${T(d, 'Rien sur cette période.', 'Nothing for this period.')}</p>`}`).join('')
      || `<p class="dv">${T(d, 'Votre texte s’affichera ici.', 'Your text will appear here.')}</p>`) + '</div>'; };
  const enregistrer = (blob, nom) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); };
  return {PAL, COUV, html, apercu, polices, blocs, gras, infos, illisible, slug,
    pdf: async d => { enregistrer((await pdf(d)).output('blob'), slug(d.titre) + '.pdf'); }, pdfBlob: async d => (await pdf(d)).output('blob'),
    word: async d => { enregistrer(await word(d), slug(d.titre) + '.docx'); }, wordBlob: word};
})();
