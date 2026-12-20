// Espace fondateur : remplacer une image du site, ou remettre l'image d'origine.
// Réservé : clé ADMIN_KEY dans l'en-tête x-cle-admin, et GITHUB_TOKEN réglé dans Cloudflare pour publier.
//  remplacer  { quoi: 'remplacer', cle, grand: base64, petit?: base64, alt_fr?, alt_en? }
//             Les images arrivent déjà recadrées et compressées par l'espace (WebP ou JPEG).
//             Elles sont déposées dans img/uploads/ sous un nom neuf (les téléphones gardent les anciennes photos
//             en mémoire : un nom neuf garantit que tout le monde voit la nouvelle), et data/images.json est mis à jour,
//             le tout en une seule modification GitHub. L'image remplacée avant est retirée du dossier.
//  origine    { quoi: 'origine', cle } : retire le remplacement, la photo d'origine revient.
// Cloudflare remet le site en ligne tout seul en une à deux minutes.

import {json, adminCheck, readBody, canPublish, logJ} from '../_base.js';

// Les emplacements connus, avec leur forme : page (photo de page, en deux tailles) ou partage (aperçu WhatsApp, une taille)
const EMPLACEMENTS = {
  accueil: ['page', 'Accueil, grande photo du haut'],
  apropos: ['page', 'À propos'],
  filieres: ['page', 'Filières et orientation'],
  formations: ['page', 'Formations'],
  emplois: ['page', 'Stages et emplois'],
  organisations: ['page', 'Organisations et entreprises'],
  eligibilite: ['page', 'Suis-je éligible ?'],
  agriculture: ['page', 'Agriculture'],
  partage: ['partage', 'Aperçu de partage général'],
  'partage-bourse': ['partage', 'Aperçu de partage d’une bourse'],
  'partage-emploi': ['partage', 'Aperçu de partage d’un emploi'],
  'partage-formation': ['partage', 'Aperçu de partage d’une formation']
};
const MAX = 4 * 1024 * 1024;
const FICHIER = 'data/images.json';

const b64bytes = s => { try { return Uint8Array.from(atob(String(s || '')), c => c.charCodeAt(0)); } catch (e) { return null; } };
const kind = b => !b || b.length < 12 ? null
  : (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) ? 'webp'
  : (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) ? 'jpg'
  : (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) ? 'png' : null;
const utf8b64 = s => { const b = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < b.length; i += 0x8000) r += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(r); };
const fromb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, '')), c => c.charCodeAt(0)));
const txt = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

// Une seule modification GitHub pour tout : les images, le retrait des anciennes et data/images.json
async function commit(env, change, message) {
  const repo = env.GITHUB_REPO || 'silasbadague-rgb/syx-africa', branch = env.GITHUB_BRANCH || 'main';
  const api = `https://api.github.com/repos/${repo}`;
  const h = {authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': 'syx-africa-espace', 'x-github-api-version': '2022-11-28', 'content-type': 'application/json'};
  const gh = async (path, opt) => { const r = await fetch(api + path, {headers: h, ...opt}); if (!r.ok) throw new Error(`GitHub ${r.status} (${path.split('?')[0]})`); return r.json(); };
  const ref = await gh(`/git/ref/heads/${branch}`);
  const head = ref.object.sha, base = (await gh(`/git/commits/${head}`)).tree.sha;
  let data = {liste: []};
  const cur = await fetch(`${api}/contents/${FICHIER}?ref=${head}`, {headers: h});
  if (cur.ok) { try { data = JSON.parse(fromb64((await cur.json()).content)); } catch (e) {} }
  if (!Array.isArray(data.liste)) data.liste = [];
  const {files, remove} = change(data);
  const tree = [];
  for (const [path, bytesB64] of files) {
    const blob = await gh('/git/blobs', {method: 'POST', body: JSON.stringify({content: bytesB64, encoding: 'base64'})});
    tree.push({path, mode: '100644', type: 'blob', sha: blob.sha});
  }
  const jb = await gh('/git/blobs', {method: 'POST', body: JSON.stringify({content: utf8b64(JSON.stringify(data, null, 1) + '\n'), encoding: 'base64'})});
  tree.push({path: FICHIER, mode: '100644', type: 'blob', sha: jb.sha});
  // On ne retire que des images déposées par l'espace, jamais une photo d'origine
  for (const p of new Set(remove)) if (/^img\/uploads\/site-[\w.-]+$/.test(p) && !files.some(f => f[0] === p)) {
    const ex = await fetch(`${api}/contents/${p}?ref=${head}`, {method: 'HEAD', headers: h});
    if (ex.ok) tree.push({path: p, mode: '100644', type: 'blob', sha: null});
  }
  const t = await gh('/git/trees', {method: 'POST', body: JSON.stringify({base_tree: base, tree})});
  const c = await gh('/git/commits', {method: 'POST', body: JSON.stringify({message, tree: t.sha, parents: [head]})});
  await gh(`/git/refs/heads/${branch}`, {method: 'PATCH', body: JSON.stringify({sha: c.sha})});
  return {url: c.html_url || '', liste: data.liste};
}

export async function onRequestPost({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  const [b, err] = await readBody(request); if (err) return err;
  if (!canPublish(env)) return json({etat: 'sans-github'}, 503);
  const cle = String(b.cle || ''), E = EMPLACEMENTS[cle];
  if (!E) return json({erreur: 'emplacement inconnu'}, 400);
  const old = it => it ? [it.grand, it.petit].filter(Boolean) : [];

  try {
    if (b.quoi === 'remplacer') {
      const g = b64bytes(b.grand), p = E[0] === 'page' && b.petit ? b64bytes(b.petit) : null;
      const kg = kind(g), kp = p ? kind(p) : null;
      if (!kg || (p && !kp)) return json({erreur: 'image illisible'}, 400);
      if (g.length > MAX || (p && p.length > MAX)) return json({erreur: 'image trop lourde'}, 413);
      const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
      const nomG = `img/uploads/site-${cle}-${stamp}-1200.${kg}`, nomP = p ? `img/uploads/site-${cle}-${stamp}-720.${kp}` : '';
      const files = [[nomG, b.grand]]; if (p) files.push([nomP, b.petit]);
      let remove = [];
      const r = await commit(env, data => {
        const i = data.liste.findIndex(x => x && x.cle === cle);
        if (i >= 0) remove = old(data.liste[i]);
        const it = {cle, grand: nomG};
        if (nomP) it.petit = nomP;
        const af = txt(b.alt_fr, 220), ae = txt(b.alt_en, 220);
        if (af) it.alt_fr = af; if (ae) it.alt_en = ae;
        it.change_le = new Date().toISOString().slice(0, 10);
        if (i >= 0) data.liste[i] = it; else data.liste.push(it);
        return {files, remove};
      }, `Image du site : ${E[1]}`);
      await logJ(env, 'Fondateur', 'Image du site remplacée', E[1]);
      return json({ok: true, commit: r.url, liste: r.liste});
    }
    if (b.quoi === 'origine') {
      const r = await commit(env, data => {
        const i = data.liste.findIndex(x => x && x.cle === cle);
        const remove = i >= 0 ? old(data.liste[i]) : [];
        if (i >= 0) data.liste.splice(i, 1);
        return {files: [], remove};
      }, `Image du site remise d'origine : ${E[1]}`);
      await logJ(env, 'Fondateur', 'Image du site remise d’origine', E[1]);
      return json({ok: true, commit: r.url, liste: r.liste});
    }
    return json({erreur: 'action inconnue'}, 400);
  } catch (e) {
    return json({erreur: 'publication', detail: String(e.message || e).slice(0, 200)}, 502);
  }
}
