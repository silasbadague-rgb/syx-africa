/* SYX Africa : lien de partage d'une offre, par exemple /o/bourses/chevening.
   WhatsApp, Facebook et LinkedIn lisent cette petite page pour afficher un bel aperçu
   (titre, date limite, image). Le visiteur, lui, est aussitôt envoyé sur l'offre dans le site. */

import {SECURITE} from '../_securite.js';
import {PROVENANCE} from '../_provenance.js';

const SOURCES = {
  bourses: [['bourses', 'nom', 'texte', 'bourse']],
  formations: [['formations', 'nom', 'texte', 'formation']],
  concours: [['concours', 'nom', 'texte', 'concours']],
  emplois: [['offres', 'nom', 'conditions', 'emploi'], ['emplois', 'nom', 'texte', 'emploi']],
  agriculture: [['agriculture', 'nom', 'conditions', 'agriculture']],
  ecoles: [['ecoles', 'nom', 'texte', 'ecole']]
};
const PAGES = {
  accueil: ['Bourses, emplois et formations pour les jeunes d’Afrique', 'Scholarships, jobs and courses for young Africans'],
  bourses: ['Bourses d’études', 'Scholarships'], formations: ['Formations gratuites', 'Free courses'], concours: ['Concours et prix', 'Competitions'],
  emplois: ['Stages et emplois', 'Internships and jobs'], agriculture: ['Agriculture', 'Agriculture'], ecoles: ['Écoles et universités', 'Schools and universities']
};
const IMAGES = {bourse: 'partage-bourse.jpg', emploi: 'partage-emploi.jpg', formation: 'partage-formation.jpg'};

const slugOf = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
const two = (o, k, en) => (en && (o[k + '_en'])) || o[k + '_fr'] || o[k] || '';
const fmt = (iso, en) => { const d = new Date(String(iso).slice(0, 10) + 'T12:00:00Z'); return isNaN(d) ? '' : d.toLocaleDateString(en ? 'en-GB' : 'fr-FR', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'}); };

async function find(env, origin, page, slug) {
  for (const [file, kName, kText, kind] of SOURCES[page] || []) {
    try {
      const r = await env.ASSETS.fetch(new Request(origin + '/data/' + file + '.json'));
      if (!r.ok) continue;
      const j = await r.json(); const list = Array.isArray(j) ? j : (j.liste || []);
      const hit = list.find(x => [x[kName], x[kName + '_fr'], x[kName + '_en']].some(v => v && slugOf(v) === slug));
      if (hit) return {x: hit, kName, kText, kind};
    } catch (e) {}
  }
  return null;
}

export async function onRequestGet({request, env, params}) {
  const url = new URL(request.url), origin = url.origin, en = url.searchParams.get('l') === 'en';
  const parts = [].concat(params.path || []).map(p => slugOf(decodeURIComponent(p)));
  const page = PAGES[parts[0]] ? parts[0] : 'accueil', slug = parts[1] || '';
  let title = (en ? PAGES[page][1] : PAGES[page][0]) + ' · SYX Africa', desc = en ? 'Clearly explained for young Africans. Free, no sign-up.' : 'Expliqué simplement pour les jeunes d’Afrique. Gratuit, sans inscription.', img = 'partage.jpg';
  let target = origin + '/' + (en ? '?lang=en' : '') + (page === 'accueil' ? '' : '#' + page + (slug ? '/' + slug : ''));
  if (slug && env.ASSETS) {
    const f = await find(env, origin, page, slug);
    if (f) {
      const x = f.x, name = two(x, f.kName, en), dl = x.date_limite && !x.cloturee ? fmt(x.date_limite, en) : '';
      title = name + ' · SYX Africa';
      desc = (dl ? (en ? 'Deadline: ' : 'Date limite : ') + dl + '. ' : '') + cut(two(x, f.kText, en), 190);
      img = IMAGES[f.kind] || img;
    }
  }
  // Image de partage remplacée depuis l'espace fondateur (data/images.json, clés partage, partage-bourse…)
  let im = origin + '/img/' + img;
  if (env.ASSETS) try {
    const r = await env.ASSETS.fetch(new Request(origin + '/data/images.json'));
    const hit = r.ok ? ((await r.json()).liste || []).find(x => x && x.cle === img.replace(/\.jpg$/, '') && x.grand) : null;
    if (hit && /^img\/uploads\/[\w.-]+$/.test(hit.grand)) im = origin + '/' + hit.grand;
  } catch (e) {}
  const html = `<!DOCTYPE html><html lang="${en ? 'en' : 'fr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="SYX Africa"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url.href)}"><meta property="og:image" content="${esc(im)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:locale" content="${en ? 'en_GB' : 'fr_FR'}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(im)}">
<meta http-equiv="refresh" content="0;url=${esc(target)}"><link rel="canonical" href="${esc(target)}">
</head><body style="font-family:system-ui,sans-serif;padding:24px"><p><a href="${esc(target)}">${esc(title)}</a></p><script>${PROVENANCE};(function(){var c=${JSON.stringify(target).replace(/</g, '\\u003c')};try{var s=syxDe();if(s){var u=new URL(c);u.searchParams.set('de',s);c=u.href}}catch(e){}location.replace(c)})()</script></body></html>`;
  return new Response(html, {headers: {...SECURITE, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600'}});
}
