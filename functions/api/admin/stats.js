// Statistiques pour l'espace fondateur (/admin). Réservé : il faut la clé ADMIN_KEY,
// réglée dans Cloudflare (Settings > Variables and Secrets), envoyée dans l'en-tête x-cle-admin.

import {json, ensure, adminCheck, debutCompteur, DEPUIS_ZERO, ZERO_SQL} from '../_base.js';

export async function onRequestGet({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  await ensure(env.DB);

  const url = new URL(request.url);
  const jours = Math.min(366, Math.max(1, parseInt(url.searchParams.get('jours') || '30', 10) || 30));
  const debut = new Date(Date.now() - (jours - 1) * 864e5).toISOString().slice(0, 10);
  const avant = new Date(Date.now() - (2 * jours - 1) * 864e5).toISOString().slice(0, 10); // la période d'avant, de même durée
  const q = (sql, ...p) => env.DB.prepare(sql).bind(debut, ...p);
  const norm = "lower(trim(texte))";

  const [tot, parJour, pages, pays, rech, rares, introuv, quest, questFreq, langues, robots, comptes, ambassadeurs, prec, manques, traites, canaux, heures] = await env.DB.batch([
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
    // Les questions du fondateur (question_moi) figurent dans cette liste seulement, jamais dans les totaux
    q(`SELECT texte, ts, langue, pays, 0 AS moi FROM visites_confirmees WHERE jour >= ?1 AND type='question'
       UNION ALL SELECT texte, ts, langue, pays, 1 FROM evenements WHERE jour >= ?1 AND type='question_moi' AND ts >= ${ZERO_SQL}
       ORDER BY ts DESC LIMIT 40`),
    q(`SELECT ${norm} AS texte, COUNT(*) AS n FROM visites_confirmees WHERE jour >= ? AND type='question' GROUP BY 1 HAVING COUNT(*) > 1 ORDER BY n DESC LIMIT 15`),
    q(`SELECT langue, COUNT(DISTINCT visiteur || jour) AS n FROM visites_confirmees WHERE jour >= ? AND type='vue' GROUP BY langue`),
    q(`SELECT COALESCE(robot, 'Serveur ' || serveur || ', aucun geste') AS nom, COUNT(*) AS n FROM visiteurs
       WHERE jour >= ? AND vues > 0 AND ${DEPUIS_ZERO} AND (robot IS NOT NULL OR (humain = 0 AND serveur IS NOT NULL)) GROUP BY 1 ORDER BY n DESC LIMIT 20`),
    // Croissance : mêmes jours que le reste, et total de la période d'avant pour comparer
    q(`SELECT jour_inscription AS jour, COUNT(*) AS n FROM comptes WHERE jour_inscription >= ? GROUP BY 1`),
    q(`SELECT date(accepte_le / 1000, 'unixepoch') AS jour, COUNT(*) AS n FROM ambassadeurs WHERE accepte_le IS NOT NULL AND date(accepte_le / 1000, 'unixepoch') >= ? GROUP BY 1`),
    env.DB.prepare(`SELECT (SELECT COUNT(DISTINCT visiteur || jour) FROM visites_confirmees WHERE type = 'vue' AND jour >= ?1 AND jour < ?2) AS visites,
      (SELECT COUNT(*) FROM comptes WHERE jour_inscription >= ?1 AND jour_inscription < ?2) AS comptes,
      (SELECT COUNT(*) FROM ambassadeurs WHERE date(accepte_le / 1000, 'unixepoch') >= ?1 AND date(accepte_le / 1000, 'unixepoch') < ?2) AS ambassadeurs`).bind(avant, debut),
    // « À ajouter au site » : recherches sans résultat et questions restées sans réponse. Une demande traitée ne revient que si on la refait après
    q(`SELECT e.type, lower(trim(e.texte)) AS texte, COUNT(*) AS n, MAX(e.ts) AS dernier, MAX(t.le) AS traite_le, GROUP_CONCAT(DISTINCT e.pays) AS pays
       FROM visites_confirmees e LEFT JOIN manques_traites t ON t.type = e.type AND t.texte = lower(trim(e.texte))
       WHERE e.jour >= ? AND ((e.type = 'recherche' AND e.nb = 0) OR e.type = 'manque') AND (t.le IS NULL OR e.ts > t.le) GROUP BY 1, 2 ORDER BY n DESC, dernier DESC LIMIT 200`),
    env.DB.prepare('SELECT type, texte, le FROM manques_traites ORDER BY le DESC LIMIT 50'),
    // Canal par lequel chaque visite est arrivée (absent avant l'ajout de cette mesure), et heure des visites à Douala (UTC+1)
    q(`SELECT source, COUNT(*) AS n FROM visiteurs WHERE jour >= ? AND source IS NOT NULL AND vues > 0 AND humain = 1 AND robot IS NULL AND ${DEPUIS_ZERO} GROUP BY 1 ORDER BY n DESC`),
    q(`SELECT CAST(strftime('%H', ts / 1000 + 3600, 'unixepoch') AS INTEGER) AS h, COUNT(DISTINCT visiteur || jour) AS n FROM visites_confirmees WHERE jour >= ? AND type = 'vue' GROUP BY 1`)
  ]);
  const fiabilite = await debutCompteur(env.DB);
  ['confirmees', 'sans_geste', 'serveurs', 'robots'].forEach(c => fiabilite[c] = pays.results.reduce((s, p) => s + p[c], 0));
  const precedent = prec.results[0];
  if (!fiabilite.depuis || fiabilite.depuis > avant) precedent.visites = null; // compteur parti en cours de route : rien à comparer
  return json({etat: 'ok', jours, debut, comptesParJour: comptes.results, ambassadeursParJour: ambassadeurs.results, precedent, total: tot.results[0] || {}, parJour: parJour.results, pages: pages.results, pays: pays.results, fiabilite, robots: robots.results,
    recherches: rech.results, rares: rares.results, introuvables: introuv.results, questions: quest.results, questionsFrequentes: questFreq.results, langues: langues.results, manques: manques.results, manquesTraites: traites.results, canaux: canaux.results, heures: heures.results});
}
