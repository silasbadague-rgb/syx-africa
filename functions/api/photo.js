// Photo de profil : GET /api/photo?j=<jeton>. Le jeton est tiré au hasard et change avec chaque photo ; il n'est donné qu'aux personnes qui voient ce membre.
import {json, ensure} from './_base.js';
export async function onRequestGet({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503); await ensure(env.DB);
  const j = new URL(request.url).searchParams.get('j') || '';
  const p = /^[a-f0-9]{32}$/.test(j) ? await env.DB.prepare('SELECT type, donnees FROM photos WHERE jeton = ?').bind(j).first() : null;
  if (!p) return json({erreur: 'introuvable'}, 404);
  return new Response(Uint8Array.from(atob(p.donnees), c => c.charCodeAt(0)), {headers: {'content-type': p.type, 'x-content-type-options': 'nosniff', 'cache-control': 'private, max-age=604800, immutable', 'x-robots-tag': 'noindex'}});
}
