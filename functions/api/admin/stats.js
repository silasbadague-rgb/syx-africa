// Statistiques pour l'espace fondateur (/admin). Réservé : il faut la clé ADMIN_KEY,
// réglée dans Cloudflare (Settings > Variables and Secrets), envoyée dans l'en-tête x-cle-admin.

import {json, ensure, adminCheck, debutCompteur, DEPUIS_ZERO} from '../_base.js';

export async function onRequestGet({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  await ensure(env.DB);

  const url = new URL(request.url);
  const jours = Math.min(366, Math.max(1, parseInt(url.searchParams.get('jours') || '30', 10) || 30));
  const debut = new Date(Date.now() - (jours - 1) * 864e5).toISOString().slice(0, 10);
  const q = (sql, ...p) => env.DB.prepare(sql).bind(debut, ...p);
  const norm = "lower(trim(texte))";

  const [tot, parJour, pages, pays, rech, rares, introuv, quest, questFreq, langues, robots] = await env.DB.batch([
    q(`SELECT
         SUM(type='vue') AS vues, COUNT(DISTINCT CASE WHEN type='vue' THEN visiteur || jour END) AS visiteurs,
         SUM(type='recherche') AS recherches, SUM(type='recherche' AND nb=0) AS sans_resultat,
         SUM(type='question') AS questions FROM visites_confirmees WHERE jour >= ?`),
    q(`SELECT jour, SUM(type='vue') AS vues, COUNT(DISTINCT CASE WHEN type='vue' THEN visiteur END) AS visiteurs,
         SUM(type='recherche') AS recherches, SUM(type='question') AS questions
       FROM visites_confirmees WHERE jour >= ? GROUP BY jour ORDER BY jour`),
    q(`SELECT page, COUNT(*) AS n FROM visites_confirmees WHERE jour >= ? AND type='vue' GROUP BY page ORDER BY n DESC LIMIT 15`),
    // Tous les pays, sans liste fixée d'avance : un nouveau pays apparaît dès sa première visite
    q(`SELECT COALESCE(pays, 'XX') AS pays, SUM(robot IS NULL AND humain = 1) AS confirmees, SUM(robot IS NULL AND humain = 0 AND serveur IS NULL) AS sans_geste,
         SUM(robot IS NULL AND humain = 0 AND serveur IS NOT NULL) AS serveurs, SUM(robot IS NOT NULL) AS robots
       FROM visiteurs WHERE jour >= ? AND vues > 0 AND ${DEPUIS_ZERO} GROUP BY 1 ORDER BY confirmees DESC, sans_geste DESC`),
    q(`SELECT ${norm} AS texte, COUNT(*) AS n, ROUND(AVG(nb)) AS resultats FROM visites_confirmees WHERE jour >= ? AND type='recherche' GROUP BY 1 ORDER BY n DESC LIMIT 20`),
    q(`SELECT ${norm} AS texte, MAX(jour) AS jour, MAX(nb) AS resultats FROM visites_confirmees WHERE jour >= ? AND type='recherche' GROUP BY 1 HAVING COUNT(*) = 1 ORDER BY MAX(ts) DESC LIMIT 20`),
    q(`SELECT ${norm} AS texte, COUNT(*) AS n, MAX(jour) AS jour FROM visites_confirmees WHERE jour >= ? AND type='recherche' AND nb = 0 GROUP BY 1 ORDER BY n DESC, MAX(ts) DESC LIMIT 25`),
    q(`SELECT texte, jour, langue, pays FROM visites_confirmees WHERE jour >= ? AND type='question' ORDER BY ts DESC LIMIT 40`),
    q(`SELECT ${norm} AS texte, COUNT(*) AS n FROM visites_confirmees WHERE jour >= ? AND type='question' GROUP BY 1 HAVING COUNT(*) > 1 ORDER BY n DESC LIMIT 15`),
    q(`SELECT langue, COUNT(DISTINCT visiteur || jour) AS n FROM visites_confirmees WHERE jour >= ? AND type='vue' GROUP BY langue`),
    q(`SELECT COALESCE(robot, 'Serveur ' || serveur || ', aucun geste') AS nom, COUNT(*) AS n FROM visiteurs
       WHERE jour >= ? AND vues > 0 AND ${DEPUIS_ZERO} AND (robot IS NOT NULL OR (humain = 0 AND serveur IS NOT NULL)) GROUP BY 1 ORDER BY n DESC LIMIT 20`)
  ]);
  const fiabilite = await debutCompteur(env.DB);
  ['confirmees', 'sans_geste', 'serveurs', 'robots'].forEach(c => fiabilite[c] = pays.results.reduce((s, p) => s + p[c], 0));
  return json({etat: 'ok', jours, debut, total: tot.results[0] || {}, parJour: parJour.results, pages: pages.results, pays: pays.results, fiabilite, robots: robots.results,
    recherches: rech.results, rares: rares.results, introuvables: introuv.results, questions: quest.results, questionsFrequentes: questFreq.results, langues: langues.results});
}
