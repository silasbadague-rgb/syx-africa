// Statistiques pour l'espace fondateur (/admin). Réservé : il faut la clé ADMIN_KEY,
// réglée dans Cloudflare (Settings > Variables and Secrets), envoyée dans l'en-tête x-cle-admin.

import {json, ensure} from '../_base.js';

const same = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

export async function onRequestGet({request, env}) {
  if (!env.ADMIN_KEY) return json({etat: 'sans-cle'}, 503);
  if (!same(request.headers.get('x-cle-admin') || '', env.ADMIN_KEY)) return json({etat: 'refuse'}, 401);
  if (!env.DB) return json({etat: 'sans-base'}, 503);
  await ensure(env.DB);

  const url = new URL(request.url);
  const jours = Math.min(366, Math.max(1, parseInt(url.searchParams.get('jours') || '30', 10) || 30));
  const debut = new Date(Date.now() - (jours - 1) * 864e5).toISOString().slice(0, 10);
  const q = (sql, ...p) => env.DB.prepare(sql).bind(debut, ...p);
  const norm = "lower(trim(texte))";

  const [tot, parJour, pages, pays, rech, rares, introuv, quest, questFreq, langues] = await env.DB.batch([
    q(`SELECT
         SUM(type='vue') AS vues, COUNT(DISTINCT CASE WHEN type='vue' THEN visiteur || jour END) AS visiteurs,
         SUM(type='recherche') AS recherches, SUM(type='recherche' AND nb=0) AS sans_resultat,
         SUM(type='question') AS questions FROM evenements WHERE jour >= ?`),
    q(`SELECT jour, SUM(type='vue') AS vues, COUNT(DISTINCT CASE WHEN type='vue' THEN visiteur END) AS visiteurs,
         SUM(type='recherche') AS recherches, SUM(type='question') AS questions
       FROM evenements WHERE jour >= ? GROUP BY jour ORDER BY jour`),
    q(`SELECT page, COUNT(*) AS n FROM evenements WHERE jour >= ? AND type='vue' GROUP BY page ORDER BY n DESC LIMIT 15`),
    q(`SELECT pays, COUNT(DISTINCT visiteur || jour) AS n FROM evenements WHERE jour >= ? AND type='vue' AND pays IS NOT NULL GROUP BY pays ORDER BY n DESC LIMIT 12`),
    q(`SELECT ${norm} AS texte, COUNT(*) AS n, ROUND(AVG(nb)) AS resultats FROM evenements WHERE jour >= ? AND type='recherche' GROUP BY 1 ORDER BY n DESC LIMIT 20`),
    q(`SELECT ${norm} AS texte, MAX(jour) AS jour, MAX(nb) AS resultats FROM evenements WHERE jour >= ? AND type='recherche' GROUP BY 1 HAVING COUNT(*) = 1 ORDER BY MAX(ts) DESC LIMIT 20`),
    q(`SELECT ${norm} AS texte, COUNT(*) AS n, MAX(jour) AS jour FROM evenements WHERE jour >= ? AND type='recherche' AND nb = 0 GROUP BY 1 ORDER BY n DESC, MAX(ts) DESC LIMIT 25`),
    q(`SELECT texte, jour, langue, pays FROM evenements WHERE jour >= ? AND type='question' ORDER BY ts DESC LIMIT 40`),
    q(`SELECT ${norm} AS texte, COUNT(*) AS n FROM evenements WHERE jour >= ? AND type='question' GROUP BY 1 HAVING COUNT(*) > 1 ORDER BY n DESC LIMIT 15`),
    q(`SELECT langue, COUNT(DISTINCT visiteur || jour) AS n FROM evenements WHERE jour >= ? AND type='vue' GROUP BY langue`)
  ]);
  return json({etat: 'ok', jours, debut, total: tot.results[0] || {}, parJour: parJour.results, pages: pages.results, pays: pays.results,
    recherches: rech.results, rares: rares.results, introuvables: introuv.results, questions: quest.results, questionsFrequentes: questFreq.results, langues: langues.results});
}
