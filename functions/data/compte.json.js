// Les nombres affichés sur le site, comptés dans les fichiers publiés à chaque nouvelle version : rien à recopier à la main.
// L'accueil lit cette petite réponse au lieu d'attendre tout l'annuaire (data/ecoles.json). Les règles sont dans compteurs.js,
// partagé avec l'espace fondateur : les deux affichent donc toujours les mêmes chiffres.
import '../../compteurs.js';

const {FICHIERS, nombres} = globalThis.SYX_COMPTE;
let memoire = {cle: '', n: null}; // le résultat reste valable tant que les fichiers publiés (étiquettes ETag) et le jour sont les mêmes

export async function onRequestGet({request, env}) {
  const entetes = {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache'};
  try {
    const {origin} = new URL(request.url), jour = new Date().toISOString().slice(0, 10);
    const R = await Promise.all(FICHIERS.map(f => env.ASSETS.fetch(new Request(`${origin}/data/${f}.json`))));
    const rate = R.findIndex(r => !r.ok); if (rate >= 0) throw new Error(`data/${FICHIERS[rate]}.json : ${R[rate].status}`);
    const tags = R.map(r => r.headers.get('etag')), cle = tags.every(Boolean) ? [jour, ...tags].join('|') : '';
    if (cle && cle === memoire.cle) await Promise.all(R.map(r => r.body && r.body.cancel()));
    else { const D = {}; for (let i = 0; i < R.length; i++) D[FICHIERS[i]] = await R[i].json(); memoire = {cle, n: nombres(D, jour)}; }
    return new Response(JSON.stringify(memoire.n), {headers: entetes});
  } catch (e) {
    return new Response('{}', {status: 503, headers: entetes}); // la page garde alors le dernier nombre connu
  }
}
