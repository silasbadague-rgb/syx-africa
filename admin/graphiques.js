/* Espace fondateur : ce que tous les graphiques ont en commun.
   1. Le choix « Nombres » ou « Pourcentages ». Un seul réglage pour tout l'espace, gardé sur cet appareil : la classe « pct » sur la page
      montre l'un ou l'autre (SYXGraph.val écrit les deux). La bulle sous le curseur garde toujours les deux.
   2. Le bouton « Exporter » : une image nette à partager, ou les chiffres pour Excel.
   SYXGraph.outils(id, spec, {choix}) rend les boutons ; spec, ou une fonction qui la donne au moment du clic :
     {type: 'anneau' | 'barres' | 'colonnes' | 'courbe', titre, sous, unite: [un, plusieurs], rows: [[nom, nombre]], base (total pour les pourcentages)}
   Les fonctions nf, esc, plural, dl, trace et palier viennent de index.html. */
(() => {
'use strict';
const CLE = 'syx-fondateur-unite', SPECS = new Map(), H = document.documentElement;
const lire = () => { try { return localStorage.getItem(CLE) === 'pct'; } catch (e) { return false; } };
H.classList.toggle('pct', lire());
const enPct = () => H.classList.contains('pct');
const pc = (n, base) => { const p = base ? n / base * 100 : 0; return p > 0 && p < 1 ? '< 1 %' : Math.round(p) + ' %'; };
const val = (n, base) => `<span class="gn">${nf(n)}</span><span class="gp">${pc(n, base)}</span>`;
const seg = () => `<div class="seg gxu" role="group" aria-label="Chiffres affichés sur les graphiques"><button type="button" data-gu="0" aria-pressed="${!enPct()}" class="${enPct() ? '' : 'on'}">Nombres</button><button type="button" data-gu="1" aria-pressed="${enPct()}" class="${enPct() ? 'on' : ''}">Pourcentages</button></div>`;
const outils = (id, spec, {choix = true} = {}) => { SPECS.set(id, spec); return `<div class="gx">${choix ? seg() : ''}<button type="button" class="gxe" data-gx="${esc(id)}">${ico('i-share')}Exporter</button></div>`; };
const regler = p => { H.classList.toggle('pct', p); try { localStorage.setItem(CLE, p ? 'pct' : 'nombre'); } catch (e) {}
  document.querySelectorAll('[data-gu]').forEach(b => { const on = (b.dataset.gu === '1') === p; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); };

/* ----- Les couleurs : [clair, plein, sombre], pour donner du volume ----- */
const TEINTES = [['#7cb8ff', '#2b7cf0', '#1549a8'], ['#ffb37a', '#f5702a', '#b8450c'], ['#6fe3bd', '#0fb585', '#067454'], ['#ffdc6b', '#f2a900', '#b57600'], ['#ffa3cb', '#ea5b9c', '#a92f69'], ['#b9a1ff', '#7a52ea', '#4b2aa8'],
  ['#7fe3ee', '#12a9c0', '#08697a'], ['#ff9d94', '#ea4b4b', '#a32222'], ['#c5e76f', '#7cb518', '#4d770a'], ['#9db3ff', '#4a63e0', '#2a3a9c'], ['#f7bf8a', '#c9762b', '#844611'], ['#8fe0a0', '#2f9e4f', '#1a6430']];
const GRIS = ['#c3cbdb', '#8791a5', '#5a6376'], BLEU = TEINTES[0], PALE = ['#d5e4fb', '#a9c5f2', '#7f9fd4'];
const nuance = i => TEINTES[i % TEINTES.length];
const trio = x => Array.isArray(x) ? x : TEINTES.find(t => t[1] === x) || [melange(x, '#ffffff', .45), x, melange(x, '#000000', .3)];
const melange = (a, b, f) => { const h = z => [1, 3, 5].map(k => parseInt(z.slice(k, k + 2), 16)), A = h(a), B = h(b); return '#' + A.map((v, k) => Math.round(v + (B[k] - v) * f).toString(16).padStart(2, '0')).join(''); };
/* Carte : du plus clair au plus foncé quand les visites augmentent (l'inverse sur fond de nuit) */
const RAMPE = ['#ffd98a', '#ffab57', '#f26d78', '#b8449c', '#5f2a8f'];

/* ----- Drapeaux et contours d'Afrique, lus une seule fois ----- */
const AF = new Set('AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RW SC SD SL SN SO SS ST SZ TD TG TN TZ UG ZA ZM ZW'.split(' '));
const drapeau = k => /^[A-Z]{2}$/.test(k || '') && k !== 'XX' ? (AF.has(k) ? '../img/drapeaux/' : 'drapeaux/') + k.toLowerCase() + '.svg' : '';
const drapeauHtml = k => drapeau(k) ? `<img class="dra" src="${drapeau(k)}" alt="" width="24" height="18" loading="lazy" onerror="this.remove()">` : '';
const images = new Map(), image = k => { const u = drapeau(k); if (!u) return Promise.resolve(null); if (!images.has(u)) images.set(u, new Promise(ok => { const i = new Image(640, 480); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; })); return images.get(u); };
let carteP = null; const carte = () => carteP || (carteP = fetch('../data/carte-afrique.json').then(r => r.json()).then(d => d.pays).catch(() => { carteP = null; return null; }));

/* ----- L'image : 1600 points de large, dessinée à partir des chiffres -----
   Le relief ne change jamais la longueur d'une barre, la hauteur d'une colonne ni l'angle d'une part : il n'ajoute que de l'ombre et de l'épaisseur. */
const W = 1600, M = 96, C = {bleu: BLEU, clair: PALE};
const TX = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', T1 = '"Archivo", "Arial Narrow", system-ui, sans-serif';
const FONDS = {
  clair: {nom: 'Clair', encre: '#0e2350', texte: '#22304f', doux: '#5b6782', trait: 'rgba(16,38,83,.12)', piste: 'rgba(16,38,83,.06)', terre: '#e6ebf4', cote: '#ffffff', logo: ['#102653', '#ffffff'], or: '#c98a10'},
  nuit: {nom: 'Nuit', encre: '#ffffff', texte: '#e4ecff', doux: '#a9b8da', trait: 'rgba(255,255,255,.14)', piste: 'rgba(255,255,255,.07)', terre: '#24407c', cote: '#0c1d45', logo: ['#ffffff', '#102653'], or: '#f0bd4a'},
  soleil: {nom: 'Soleil', encre: '#0e2350', texte: '#22304f', doux: '#5b6782', trait: 'rgba(16,38,83,.12)', piste: 'rgba(16,38,83,.06)', terre: '#ece7ef', cote: '#ffffff', logo: ['#102653', '#ffffff'], or: '#c98a10'}
};
const police = (c, g, t, f = TX) => { c.font = `${g} ${t}px ${f}`; };
const lignes = (c, t, large) => { const L = []; let l = ''; for (const m of String(t).split(/\s+/)) { const e = l ? l + ' ' + m : m; if (l && c.measureText(e).width > large) { L.push(l); l = m; } else l = e; } if (l) L.push(l); return L; };
const rond = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
const boite = (c, x, y, w, h, r) => { rond(c, x, y, w, h, r); c.fill(); };
const texte = (c, t, x, y, a = 'left') => { c.textAlign = a; c.fillText(t, x, y); };
const reduire = (c, t, large) => { t = String(t); if (c.measureText(t).width <= large) return t; while (t && c.measureText(t + '…').width > large) t = t.slice(0, -1); return t.trimEnd() + '…'; };
const chiffre = (s, n, o) => o.pct ? pc(n, s.base) : nf(n);
const fondu = (c, x0, y0, x1, y1, L) => { const g = c.createLinearGradient(x0, y0, x1, y1); L.forEach(([p, k]) => g.addColorStop(p, k)); return g; };
const ombre = (c, k, b, y) => { c.shadowColor = k; c.shadowBlur = b; c.shadowOffsetY = y; }, sansOmbre = c => { c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetY = 0; };
const poserDrapeau = (c, i, x, y, h) => { const w = h * 4 / 3; c.save(); ombre(c, 'rgba(10,20,50,.28)', 8, 3); c.fillStyle = '#fff'; boite(c, x, y, w, h, 6); sansOmbre(c); rond(c, x, y, w, h, 6); c.clip(); c.drawImage(i, x, y, w, h); c.restore(); };
/* Cylindre couché (barres) et debout (colonnes) : le bout du cylindre est centré sur la valeur exacte */
const couche = (c, x, y, w, h, t, relief) => {
  if (!relief) { c.fillStyle = fondu(c, x, 0, x + w, 0, [[0, t[1]], [1, melange(t[1], t[0], .55)]]); return boite(c, x, y, w, h, Math.min(10, w / 2)); }
  const e = Math.min(h * .24, w / 2), corps = () => { c.beginPath(); c.moveTo(x + e, y); c.lineTo(x + w, y); c.ellipse(x + w, y + h / 2, e, h / 2, 0, -Math.PI / 2, Math.PI / 2); c.lineTo(x + e, y + h); c.ellipse(x + e, y + h / 2, e, h / 2, 0, Math.PI / 2, Math.PI * 1.5); c.closePath(); };
  c.save(); ombre(c, 'rgba(8,18,48,.28)', 14, 8); c.fillStyle = t[1]; corps(); c.fill(); c.restore();
  c.fillStyle = fondu(c, 0, y, 0, y + h, [[0, t[1]], [.22, t[0]], [.5, t[1]], [1, t[2]]]); corps(); c.fill();
  c.fillStyle = fondu(c, x + w - e, y, x + w + e, y + h, [[0, melange(t[0], '#ffffff', .35)], [1, t[1]]]); c.beginPath(); c.ellipse(x + w, y + h / 2, e, h / 2, 0, 0, 7); c.fill(); };
const debout = (c, x, b, w, h, t, relief, ouvert) => {
  if (!relief) { c.fillStyle = fondu(c, 0, b - h, 0, b, [[0, melange(t[1], t[0], .45)], [1, t[1]]]); const r = ouvert ? Math.min(9, w / 2, h) : 0; return boite(c, x, b - h, w, h, [r, r, 0, 0]); }
  const e = Math.min(w * .17, 15), y = b - h, m = x + w / 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, b); c.ellipse(m, b, w / 2, e, 0, Math.PI, 0, true); c.lineTo(x + w, y); c.ellipse(m, y, w / 2, e, 0, 0, Math.PI); c.closePath();
  c.fillStyle = fondu(c, x, 0, x + w, 0, [[0, t[1]], [.24, t[0]], [.55, t[1]], [1, t[2]]]); c.fill();
  c.fillStyle = fondu(c, x, y - e, x + w, y + e, [[0, melange(t[0], '#ffffff', .45)], [1, melange(t[1], t[0], .4)]]); c.beginPath(); c.ellipse(m, y, w / 2, e, 0, 0, 7); c.fill(); };

/* Chaque dessin commence à y et rend sa hauteur ; avec c = null, il ne fait que mesurer. o.f : couleurs du fond, o.relief */
const DESSINS = {
  anneau(c, s, y, o) {
    const R = 262, ep = o.relief ? 46 : 0, h = Math.max(R * 2 + ep + 20, s.rows.length * 76), cx = M + R + 34, cy = y + (h - ep) / 2, r = R * .56; if (!c) return h;
    const P = []; let a = -Math.PI / 2; s.rows.forEach(([, n], i) => { const b = a + n / s.base * 2 * Math.PI, g = s.rows.length > 1 ? .008 : 0; P.push([a + g, Math.max(a + g, b - g), i === 5 && s.rows.length === 6 ? GRIS : nuance(i)]); a = b; });
    const part = ([p, q], d) => { c.beginPath(); c.arc(cx, cy + d, R, p, q); c.arc(cx, cy + d, r, q, p, true); c.closePath(); };
    if (ep) { c.save(); ombre(c, 'rgba(8,18,48,.42)', 46, 26); c.fillStyle = '#33415f'; c.beginPath(); c.arc(cx, cy + ep, R - 3, 0, 7); c.arc(cx, cy + ep, r + 3, 0, 7, true); c.fill('evenodd'); c.restore();
      for (let d = ep; d > 0; d--) P.forEach(p => { c.fillStyle = melange(p[2][2], p[2][1], (1 - d / ep) * .35); part(p, d); c.fill(); }); }
    P.forEach(p => { const g = c.createRadialGradient(cx - R * .35, cy - R * .5, R * .1, cx, cy, R * 1.15); g.addColorStop(0, p[2][0]); g.addColorStop(.55, p[2][1]); g.addColorStop(1, melange(p[2][1], p[2][2], .35)); c.fillStyle = g; part(p, 0); c.fill(); });
    if (ep) { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2.5; c.beginPath(); c.arc(cx, cy, R - 2, Math.PI * 1.02, Math.PI * 1.72); c.stroke(); }
    c.fillStyle = o.f.encre; police(c, 800, 70, T1); const dy = ep ? 14 : 0; texte(c, nf(s.base), cx, cy + 14 + dy, 'center'); c.fillStyle = o.f.doux; police(c, 600, 28); texte(c, s.base > 1 ? s.unite[1] : s.unite[0], cx, cy + 54 + dy, 'center');
    const x = cx + R + 104, pas = Math.min(84, h / s.rows.length); let v = y + h / 2 - pas * (s.rows.length - 1) / 2;
    s.rows.forEach(([l, n, k], i) => { const t = P[i][2], im = o.images && o.images.get(k); c.fillStyle = fondu(c, x, v - 17, x + 34, v + 17, [[0, t[0]], [.6, t[1]], [1, t[2]]]); boite(c, x, v - 17, 34, 34, 10); let g = 54; if (im) { poserDrapeau(c, im, x + 54, v - 17, 34); g = 116; }
      c.fillStyle = o.f.encre; police(c, 800, 42, T1); const z = chiffre(s, n, o); texte(c, z, W - M, v + 14, 'right'); const m = c.measureText(z).width; c.fillStyle = o.f.texte; police(c, 600, 33); texte(c, reduire(c, l, W - M - m - 40 - x - g), x + g, v + 11);
      if (i < s.rows.length - 1) { c.fillStyle = o.f.trait; c.fillRect(x, v + pas / 2 - 1, W - M - x, 1.5); } v += pas; });
    return h; },
  barres(c, s, y, o) {
    const pas = Math.max(64, Math.min(96, 560 / s.rows.length)), h = s.rows.length * pas; if (!c) return h;
    const e = Math.min(48, pas * .56), dra = o.images && s.rows.some(r => o.images.get(r[2])) ? 66 : 0;
    police(c, 600, 30); const g = Math.min(560, Math.max(...s.rows.map(r => c.measureText(r[0]).width))) + 30 + dra; police(c, 800, 36, T1); const d = Math.max(...s.rows.map(r => c.measureText(chiffre(s, r[1], o)).width)) + 34;
    const x = M + g, w = W - M - d - x, max = Math.max(1, ...s.rows.map(r => r[1]));
    s.rows.forEach(([l, n, k], i) => { const v = y + i * pas + pas / 2, im = dra && o.images.get(k); if (im) poserDrapeau(c, im, M, v - 18, 36); c.fillStyle = o.f.texte; police(c, 600, 30); texte(c, reduire(c, l, g - 30 - dra), M + dra, v + 11);
      c.fillStyle = o.f.piste; boite(c, x, v - e / 2, w + (o.relief ? e * .24 : 0), e, o.relief ? e / 2.4 : 10); if (n) couche(c, x, v - e / 2, Math.max(o.relief ? e * .3 : 6, w * n / max), e, nuance(i), o.relief);
      c.fillStyle = o.f.encre; police(c, 800, 36, T1); texte(c, chiffre(s, n, o), W - M, v + 13, 'right'); });
    return h; },
  /* rows : [nom sous la colonne ou '', nombre, morceaux éventuels [[couleur, nombre]…]] ; fortes : colonnes à mettre en avant */
  colonnes(c, s, y, o) {
    const h = 560, bas = 64 + (s.legende ? 66 : 0); if (!c) return h + bas;
    // En pourcentages, l'échelle elle-même est en pourcentages : des repères ronds (0, 5, 10 %), pas des nombres convertis
    const en = o.pct && s.base ? 100 / s.base : 1; if (en !== 1) s = {...s, rows: s.rows.map(r => [r[0], r[1] * en])};
    const max = Math.max(1, ...s.rows.map(r => r[1])), p = palier(max), haut = p * Math.max(1, Math.ceil(max / p)), dire = v => s.ecrire ? s.ecrire(v) : en !== 1 ? Math.round(v) + ' %' : nf(v);
    police(c, 600, 25); const g = Math.max(...Array.from({length: haut / p + 1}, (_, k) => c.measureText(dire(k * p)).width)) + 24, x = M + g, w = W - M - x, b = y + h, H1 = h - 74, l = w / s.rows.length, e = Math.min(34, l * .24);
    for (let k = 0; k <= haut / p; k++) { const v = b - k * p / haut * H1; c.fillStyle = o.f.trait; c.fillRect(x, v - 1, w, 2); c.fillStyle = o.f.doux; police(c, 600, 25); texte(c, dire(k * p), x - 20, v + 9, 'right'); }
    const pic = s.rows.findIndex(r => r[1] === max && max > 0), saut = Math.max(1, Math.ceil(s.rows.length / 12)), T = s.couleur ? trio(s.couleur) : BLEU;
    s.rows.forEach(([nom, n, morceaux], i) => { const a = x + i * l + e / 2, large = l - e, f = n / haut * H1;
      if (morceaux && morceaux.length) { let v = b; morceaux.forEach(([k, q], j) => { const z = q / haut * H1; debout(c, a, v, large, z, trio(k), o.relief, j === morceaux.length - 1); v -= z; }); }
      else if (n) debout(c, a, b, large, f, s.fortes ? (s.fortes.includes(i) ? TEINTES[1] : TEINTES[0]) : T, o.relief, true);
      if (i === pic) { police(c, 800, 34, T1); const z = c.measureText(dire(n)).width, m = Math.min(W - M - z / 2, a + large / 2), q = b - f - (o.relief ? 28 : 16); rond(c, m - z / 2 - 16, q - 34, z + 32, 46, 23); c.fillStyle = o.f.or; c.fill(); c.fillStyle = '#0e2350'; texte(c, dire(n), m, q, 'center'); }
      if (nom && i % saut === 0) { c.fillStyle = o.f.doux; police(c, 600, 24); texte(c, nom, a + large / 2, b + 46, 'center'); } });
    if (s.legende) { let a = x; const v = b + 104; s.legende.forEach(([k, t], i) => { const q = s.fortes ? [TEINTES[1], TEINTES[0]][i] : trio(k); c.fillStyle = fondu(c, a, v - 22, a + 28, v + 6, [[0, q[0]], [.6, q[1]], [1, q[2]]]); boite(c, a, v - 22, 28, 28, 8); c.fillStyle = o.f.texte; police(c, 600, 27); texte(c, t, a + 42, v + 2); a += 42 + c.measureText(t).width + 50; }); }
    return h + bas; },
  courbe(c, s, y, o) {
    const h = 580; if (!c) return h + 64;
    const n = s.rows.length, V = s.rows.map(r => r[1]), max = Math.max(1, ...V), p = palier(max), haut = p * Math.max(1, Math.ceil(max / p)); police(c, 600, 25);
    const g = c.measureText(nf(haut)).width + 26, x = k => n < 2 ? (M + g + W - M) / 2 : M + g + 16 + k * (W - 2 * M - g - 34) / (n - 1), b = y + h, H1 = h - 80, py = v => b - v / haut * H1;
    for (let k = 0; k <= haut / p; k++) { const v = py(k * p); c.fillStyle = o.f.trait; c.fillRect(M + g, v - 1, W - 2 * M - g, 2); c.fillStyle = o.f.doux; texte(c, nf(k * p), M + g - 20, v + 9, 'right'); }
    const t = trace(V.map((v, k) => [x(k), py(v)])), nx = Math.min(n, 8), G = [[0, '#12a9c0'], [.4, '#2b7cf0'], [.75, '#7a52ea'], [1, '#ea5b9c']];
    if (n > 1) { const L = new Path2D(t); c.save(); c.globalAlpha = o.f === FONDS.nuit ? .5 : .42; c.clip(new Path2D(`${t}L${x(n - 1)},${b}L${x(0)},${b}Z`)); c.fillStyle = fondu(c, x(0), 0, x(n - 1), 0, G); c.fillRect(0, y - 40, W, h + 40); c.restore();
      c.save(); c.globalCompositeOperation = 'source-over'; c.lineJoin = c.lineCap = 'round'; const S = fondu(c, x(0), 0, x(n - 1), 0, G);
      if (o.relief) { const N = fondu(c, x(0), 0, x(n - 1), 0, G.map(([q, k]) => [q, melange(k, '#0a1536', .45)])); c.save(); ombre(c, 'rgba(8,18,48,.4)', 22, 16); c.strokeStyle = N; c.lineWidth = 10; c.translate(0, 13); c.stroke(L); c.restore(); for (let d = 13; d > 0; d--) { c.save(); c.translate(0, d); c.strokeStyle = N; c.lineWidth = 10; c.stroke(L); c.restore(); } }
      c.strokeStyle = S; c.lineWidth = 10; c.stroke(L); if (o.relief) { c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 2.5; c.translate(0, -2.5); c.stroke(L); } c.restore(); }
    const i = V.indexOf(Math.max(...V)), X = x(i), Y = py(V[i]); c.save(); ombre(c, 'rgba(8,18,48,.4)', 14, 6); c.fillStyle = '#fff'; c.beginPath(); c.arc(X, Y, 19, 0, 7); c.fill(); c.restore(); const q = c.createRadialGradient(X - 5, Y - 6, 1, X, Y, 14); q.addColorStop(0, '#ffe9a8'); q.addColorStop(1, '#e09a00'); c.fillStyle = q; c.beginPath(); c.arc(X, Y, 13, 0, 7); c.fill();
    police(c, 800, 38, T1); const z = c.measureText(nf(V[i])).width, m = Math.max(M + g + z / 2 + 18, Math.min(W - M - z / 2 - 18, X)); rond(c, m - z / 2 - 18, Y - 84, z + 36, 52, 26); c.fillStyle = o.f.or; c.fill(); c.fillStyle = '#0e2350'; texte(c, nf(V[i]), m, Y - 45, 'center');
    c.fillStyle = o.f.doux; police(c, 600, 24); [...new Set(Array.from({length: nx}, (_, k) => Math.round(k * (n - 1) / Math.max(1, nx - 1))))].forEach(k => texte(c, s.rows[k][0], x(k), b + 44, n < 2 ? 'center' : k === 0 ? 'left' : k === n - 1 ? 'right' : 'center'));
    return h + 64; },
  /* Vraie carte d'Afrique et classement. rows : [nom, nombre, code du pays] ; tous : {code: nombre} */
  carte(c, s, y, o) {
    const h = 780; if (!c) return h; if (!o.pays) return DESSINS.barres(c, {...s, rows: s.rows.slice(0, 9)}, y, o);
    const z = h / 612, ox = M - 6, oy = y + 8, ep = o.relief ? 11 : 0, R = o.f === FONDS.nuit ? RAMPE.slice().reverse() : RAMPE, max = Math.max(1, ...Object.keys(o.pays).map(k => s.tous[k] || 0)), ton = n => R[Math.min(4, Math.floor(Math.sqrt(n / max) * 5 - 1e-9))];
    c.save(); c.translate(ox, oy); c.scale(z, z); c.lineJoin = 'round'; const L = Object.entries(o.pays).map(([k, p]) => [k, p, s.tous[k] || 0, p.d && new Path2D(p.d)]);
    if (ep) { c.save(); ombre(c, 'rgba(8,18,48,.4)', 34, 24); c.translate(0, ep); c.fillStyle = melange(o.f.terre, '#0a1536', .4); L.forEach(q => q[3] && c.fill(q[3], 'evenodd')); c.restore();
      for (let d = ep; d > 0; d--) { c.save(); c.translate(0, d); L.forEach(([, , n, d2]) => { if (d2) { c.fillStyle = melange(n ? ton(n) : o.f.terre, '#0a1536', n ? .38 : .28); c.fill(d2, 'evenodd'); } }); c.restore(); } }
    L.forEach(([, p, n, d]) => { if (d) { c.fillStyle = n ? ton(n) : o.f.terre; c.fill(d, 'evenodd'); c.strokeStyle = o.f.cote; c.lineWidth = 1.3; c.stroke(d); } else if (p.p) { c.fillStyle = n ? ton(n) : o.f.terre; c.beginPath(); c.arc(p.p[0], p.p[1], n ? 7 : 4, 0, 7); c.fill(); c.strokeStyle = o.f.cote; c.stroke(); } });
    c.restore();
    { const lx = ox + 40, ly = y + h - 40; c.fillStyle = o.f.doux; police(c, 600, 23); texte(c, 'moins', lx, ly + 17); const d = c.measureText('moins').width + 12; R.forEach((k, i) => { c.fillStyle = k; boite(c, lx + d + i * 38, ly, 34, 20, 6); }); c.fillStyle = o.f.doux; texte(c, 'plus', lx + d + 5 * 38 + 8, ly + 17); }
    const L9 = s.rows.slice(0, 8), pas = Math.min(92, h / Math.max(1, L9.length)), x = 850, m = Math.max(1, ...L9.map(r => r[1])); let v = y + (h - pas * L9.length) / 2 + pas / 2;
    L9.forEach(([l, n, k], i) => { const im = o.images && o.images.get(k); if (im) poserDrapeau(c, im, x, v - 25, 42); c.fillStyle = o.f.encre; police(c, 800, 36, T1); const t = chiffre(s, n, o); texte(c, t, W - M, v + 2, 'right'); const g = c.measureText(t).width; c.fillStyle = o.f.texte; police(c, 600, 30); texte(c, reduire(c, l, W - M - g - 30 - x - 76), x + 76, v + 1);
      const a = x + 76, w = W - M - a; c.fillStyle = o.f.piste; boite(c, a, v + 14, w, 14, 7); if (n) { c.fillStyle = fondu(c, 0, v + 14, 0, v + 28, [[0, nuance(i)[0]], [.5, nuance(i)[1]], [1, nuance(i)[2]]]); boite(c, a, v + 14, Math.max(14, w * n / m), 14, 7); } v += pas; });
    return h; }
};
const fondDessin = (c, H, o) => {
  if (o.fond === 'nuit') { c.fillStyle = fondu(c, 0, 0, W, H, [[0, '#0a1838'], [.55, '#102a63'], [1, '#1a1550']]); c.fillRect(0, 0, W, H); [[W * .92, 0, 760, 'rgba(76,130,255,.38)'], [0, H, 700, 'rgba(234,91,156,.24)'], [W * .55, H * 1.05, 520, 'rgba(18,169,192,.2)']].forEach(([x, y, r, k]) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, k); g.addColorStop(1, 'rgba(10,24,56,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }); }
  else if (o.fond === 'soleil') { c.fillStyle = fondu(c, 0, 0, W, H, [[0, '#ffb629'], [.38, '#f8703f'], [.7, '#e0458a'], [1, '#6a3fd6']]); c.fillRect(0, 0, W, H); c.save(); ombre(c, 'rgba(60,10,60,.35)', 50, 18); c.fillStyle = '#fff'; boite(c, 34, 34, W - 68, H - 68, 44); c.restore(); }
  else { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); [[W, 0, 900, 'rgba(66,130,255,.17)'], [0, H, 820, 'rgba(255,183,41,.2)'], [W * .75, H * 1.1, 620, 'rgba(18,181,133,.12)']].forEach(([x, y, r, k]) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, k); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); }); }
  if (o.fond !== 'soleil') { c.fillStyle = fondu(c, 0, 0, W, 0, [[0, '#2b7cf0'], [.25, '#0fb585'], [.5, '#f2a900'], [.75, '#f5702a'], [1, '#ea5b9c']]); c.fillRect(0, 0, W, 12); }
};
function dessiner(cv, s, o) {
  const c = cv.getContext('2d'), f = DESSINS[s.type], F = o.f = FONDS[o.fond] || FONDS.clair; o.nuit = o.fond === 'nuit';
  c.textBaseline = 'alphabetic'; const cote = o.marque ? 372 : 0; let ct = 62; do police(c, 800, ct, T1); while (c.measureText(s.titre).width > W - 2 * M - cote && --ct > 46); const T = lignes(c, s.titre, W - 2 * M - cote); police(c, 500, 29); const S = lignes(c, s.sous, W - 2 * M - cote);
  const y0 = 84 + T.length * 68 + S.length * 42 + 46, h = f(null, s, 0, o), pied = o.marque ? 122 : 84, H = Math.max(900, Math.round(y0 + h + pied));
  cv.width = W; cv.height = H; fondDessin(c, H, o); c.textBaseline = 'alphabetic';
  let y = 84 + 56; c.fillStyle = F.encre; police(c, 800, ct, T1); T.forEach(l => { texte(c, l, M, y); y += 68; }); c.fillStyle = F.doux; police(c, 500, 29); y -= 16; S.forEach(l => { texte(c, l, M, y); y += 42; });
  if (o.marque) { police(c, 800, 42, T1); const w = c.measureText('SYX Africa').width, x = W - M - w - 92; c.save(); ombre(c, 'rgba(8,18,48,.25)', 16, 6); c.fillStyle = F.logo[0]; c.beginPath(); c.arc(x + 38, 122, 36, 0, 7); c.fill(); c.restore(); SYXPartage.dessin.drawLogo(c, x, 84, 76, ...F.logo); c.textBaseline = 'alphabetic'; c.fillStyle = F.encre; police(c, 800, 42, T1); texte(c, 'SYX Africa', x + 92, 137); }
  f(c, s, y0 + (H - pied - y0 - h) / 2, o);
  if (o.marque) { c.fillStyle = F.or; boite(c, M, H - 82, 64, 6, 3); c.fillStyle = F.doux; police(c, 600, 25); texte(c, 'Bourses, écoles et emplois pour les jeunes d\'Afrique', M + 84, H - 71); c.fillStyle = F.encre; police(c, 800, 30, T1); texte(c, 'syxafrica.com', W - M, H - 70, 'right'); }
}
const nomDe = s => 'syx-africa-' + s.titre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

const CLE2 = 'syx-fondateur-export', lireStyle = () => { try { return JSON.parse(localStorage.getItem(CLE2)) || {}; } catch (e) { return {}; } };
function ouvrir(id) {
  const x = SPECS.get(id), s0 = typeof x === 'function' ? x() : x; if (!s0) return;
  const s = {...s0, base: s0.base || s0.rows.reduce((t, r) => t + r[1], 0)}, choix = !s.sansPct, G0 = lireStyle(), o = {pct: choix && enPct(), marque: true, fond: FONDS[G0.fond] ? G0.fond : 'clair', relief: G0.relief !== false, images: new Map()};
  const vieux = document.getElementById('gx-d'); if (vieux) vieux.remove();
  const d = document.createElement('dialog'); d.id = 'gx-d'; d.className = 'card kdlg gxd'; d.setAttribute('aria-label', 'Exporter le graphique');
  d.innerHTML = `<div class="gxh"><h3>Exporter le graphique</h3><button type="button" class="btn line" data-a="fermer">Fermer</button></div><canvas role="img" aria-label="Aperçu : ${esc(s.titre)}"></canvas>
    <div class="gxo"><div class="seg" role="group" aria-label="Fond de l'image">${Object.entries(FONDS).map(([k, v]) => `<button type="button" data-fo="${k}">${v.nom}</button>`).join('')}</div>${choix ? `<div class="seg" role="group" aria-label="Chiffres de l'image"><button type="button" data-p="0">Nombres</button><button type="button" data-p="1">Pourcentages</button></div>` : ''}<label><input type="checkbox" data-re ${o.relief ? 'checked' : ''}> Relief 3D</label><label><input type="checkbox" data-m checked> Logo du site</label></div>
    <div class="gxa"><button type="button" class="btn gold" data-a="image">Télécharger l'image</button><button type="button" class="btn line" data-a="envoyer" hidden>Partager</button><button type="button" class="btn line" data-a="copier" hidden>Copier l'image</button><button type="button" class="btn line" data-a="excel">Chiffres pour Excel</button></div><p class="muted sm" role="status"></p>`;
  document.body.appendChild(d); d.onclose = () => d.remove();
  const cv = d.querySelector('canvas'), dire = t => d.querySelector('[role=status]').textContent = t;
  const paint = () => { dessiner(cv, s, o); d.querySelectorAll('[data-fo]').forEach(b => { const on = b.dataset.fo === o.fond; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); d.querySelectorAll('[data-p]').forEach(b => { const on = (b.dataset.p === '1') === o.pct; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); };
  const blob = () => new Promise((ok, non) => cv.toBlob(b => b ? ok(b) : non(new Error('image')), 'image/png')), fichier = async () => new File([await blob()], nomDe(s) + '.png', {type: 'image/png'});
  try { if (navigator.canShare && navigator.canShare({files: [new File(['x'], 'x.png', {type: 'image/png'})]})) d.querySelector('[data-a=envoyer]').hidden = false; } catch (e) {}
  if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) d.querySelector('[data-a=copier]').hidden = false;
  const garder = () => { try { localStorage.setItem(CLE2, JSON.stringify({fond: o.fond, relief: o.relief})); } catch (e) {} };
  d.querySelector('[data-re]').onchange = e => { o.relief = e.target.checked; garder(); paint(); };
  d.querySelector('[data-m]').onchange = e => { o.marque = e.target.checked; paint(); };
  d.onclick = async e => { if (e.target === d) return d.close(); const fo = e.target.closest('[data-fo]'); if (fo) { o.fond = fo.dataset.fo; garder(); return paint(); } const p = e.target.closest('[data-p]'); if (p) { o.pct = p.dataset.p === '1'; return paint(); }
    const b = e.target.closest('[data-a]'), a = b && b.dataset.a; if (!a) return; if (a === 'fermer') return d.close();
    try {
      if (a === 'image') { const u = URL.createObjectURL(await blob()), l = document.createElement('a'); l.href = u; l.download = nomDe(s) + '.png'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); dire('Image téléchargée.'); }
      else if (a === 'envoyer') await navigator.share({files: [await fichier()], title: s.titre});
      else if (a === 'copier') { await navigator.clipboard.write([new ClipboardItem({'image/png': blob()})]); dire('Image copiée. Collez-la dans votre message ou votre document.'); }
      else if (a === 'excel') { dl(nomDe(s) + '.csv', [[s.titre], [s.sous], [], ...(s.table || [[s.colonne || 'Libellé', 'Nombre', ...(choix ? ['Pourcentage'] : [])], ...(s.toutes || s.rows).map(r => [r[0], r[1], ...(choix ? [(s.base ? r[1] / s.base * 100 : 0).toFixed(1).replace('.', ',') + ' %'] : [])])])]); dire('Fichier téléchargé. Il s\'ouvre dans Excel.'); }
    } catch (err) { if (err.name !== 'AbortError') dire('Cela n\'a pas marché sur cet appareil. Utilisez « Télécharger l\'image ».'); } };
  d.showModal(); paint(); Promise.all([document.fonts.load('800 52px "Archivo"').catch(() => {}), ...s.rows.map(r => typeof r[2] === 'string' ? image(r[2]).then(i => i && o.images.set(r[2], i)) : 0), s.type === 'carte' ? carte().then(p => { o.pays = p; }) : 0]).then(() => d.isConnected && paint()).catch(() => {});
}
document.addEventListener('click', e => { const u = e.target.closest('[data-gu]'); if (u) return regler(u.dataset.gu === '1'); const b = e.target.closest('[data-gx]'); if (b) ouvrir(b.dataset.gx); });
addEventListener('storage', e => { if (e.key === CLE) regler(lire()); });
window.SYXGraph = {val, pc, outils, C, TEINTES, GRIS, RAMPE, nuance, melange, drapeauHtml, carte};
})();
