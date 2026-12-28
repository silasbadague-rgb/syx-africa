// Nombre d'écoles affiché sur le site, compté dans les fichiers publiés à chaque nouvelle version : rien à recopier à la main.
// L'accueil lit cette petite réponse au lieu d'attendre tout l'annuaire (data/ecoles.json).
const FICHIERS = {
  'ecoles': j => (Array.isArray(j) ? j : j.liste).length,
  'ecoles-liste': j => Object.values(j).reduce((n, pays) => n + pays.liste.length, 0),
};
const memoire = new Map(); // le résultat reste valable tant que le fichier publié est le même (étiquette ETag)

async function compter(env, origin, nom) {
  const r = await env.ASSETS.fetch(new Request(`${origin}/data/${nom}.json`));
  if (!r.ok) throw new Error(`data/${nom}.json : ${r.status}`);
  const etag = r.headers.get('etag'), connu = memoire.get(nom);
  if (etag && connu && connu.etag === etag) { if (r.body) await r.body.cancel(); return connu.n; }
  const n = FICHIERS[nom](await r.json());
  memoire.set(nom, {etag, n});
  return n;
}

export async function onRequestGet({request, env}) {
  const entetes = {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache'};
  try {
    const {origin} = new URL(request.url);
    const n = await Promise.all(Object.keys(FICHIERS).map(nom => compter(env, origin, nom)));
    return new Response(JSON.stringify({ecoles: n.reduce((a, b) => a + b, 0)}), {headers: entetes});
  } catch (e) {
    return new Response('{}', {status: 503, headers: entetes}); // la page garde alors le dernier nombre connu
  }
}
