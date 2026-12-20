// Espace fondateur : ajouter, modifier ou supprimer une citation du jour (data/citations.json).
// Réservé : clé ADMIN_KEY dans l'en-tête x-cle-admin, et GITHUB_TOKEN réglé dans Cloudflare pour publier.
//  ajouter    { quoi: 'ajouter', citation }             la citation est mise en tête de liste
//  modifier   { quoi: 'modifier', idx, avant, citation }
//  supprimer  { quoi: 'supprimer', idx, avant }
// « avant » est la citation telle que l'espace l'a lue : on retrouve la bonne ligne par son contenu,
// pour ne jamais écraser une citation changée entre-temps (dans l'éditeur, par exemple).
// Cloudflare remet le site en ligne tout seul en une à deux minutes.

import {json, adminCheck, readBody, canPublish, publishChange, logJ} from '../_base.js';

const FICHIER = 'data/citations.json';
const CHAMPS = [['texte_fr', 400], ['texte_en', 400], ['auteur_fr', 120], ['auteur_en', 120], ['contexte_fr', 160], ['contexte_en', 160]];
const txt = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const same = (a, b) => !!a && !!b && CHAMPS.every(([k]) => (a[k] || '') === (b[k] || ''));

// Une citation propre : mêmes champs que dans l'éditeur, les champs anglais vides sont omis (le site reprend le français)
function nettoie(c) {
  const out = {};
  for (const [k, n] of CHAMPS) { const v = txt(c && c[k], n); if (v || !k.endsWith('_en')) out[k] = v; }
  return out;
}

export async function onRequestPost({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  const [b, err] = await readBody(request); if (err) return err;
  if (!canPublish(env)) return json({etat: 'sans-github'}, 503);
  const quoi = b.quoi;
  if (!['ajouter', 'modifier', 'supprimer'].includes(quoi)) return json({erreur: 'action inconnue'}, 400);
  let c = null;
  if (quoi !== 'supprimer') {
    c = nettoie(b.citation);
    if (!c.texte_fr || !c.auteur_fr) return json({erreur: 'incomplet'}, 400);
  }
  let liste = [], introuvable = false;
  try {
    const url = await publishChange(env, FICHIER, data => {
      if (!Array.isArray(data.liste)) data.liste = [];
      const L = data.liste;
      if (quoi === 'ajouter') L.unshift(c);
      else {
        const i = Number.isInteger(b.idx) && same(L[b.idx], b.avant) ? b.idx : L.findIndex(x => same(x, b.avant));
        if (i < 0) { introuvable = true; throw new Error('introuvable'); }
        if (quoi === 'supprimer') L.splice(i, 1);
        else { const o = {...L[i]}; for (const [k] of CHAMPS) { if (k in c) o[k] = c[k]; else delete o[k]; } L[i] = o; }
      }
      liste = L;
    }, quoi === 'ajouter' ? `Citation ajoutée : ${c.auteur_fr}` : quoi === 'modifier' ? `Citation modifiée : ${c.auteur_fr}` : 'Citation supprimée');
    const qui = c ? c.auteur_fr : txt(b.avant && b.avant.auteur_fr, 120);
    await logJ(env, 'Fondateur', quoi === 'ajouter' ? 'Citation ajoutée' : quoi === 'modifier' ? 'Citation modifiée' : 'Citation supprimée', qui);
    return json({ok: true, commit: url, liste});
  } catch (e) {
    if (introuvable) return json({erreur: 'introuvable'}, 409);
    return json({erreur: 'publication', detail: String(e.message || e).slice(0, 200)}, 502);
  }
}
