// Données du rapport mensuel (/admin/rapport.html?mois=AAAA-MM), comparées au mois précédent.
// Le rapport peut être montré à des partenaires : il ne compte que les visites confirmées par un geste (ancien = 0).
// Les visites d'avant le filtre contre les robots restent dans la base et dans l'Audience.

import {json, ensure, adminCheck} from '../_base.js';

const bounds = m => { const [y, mo] = m.split('-').map(Number); const a = new Date(Date.UTC(y, mo - 1, 1)), b = new Date(Date.UTC(y, mo, 1)); return [a.toISOString().slice(0, 10), b.toISOString().slice(0, 10), a.getTime(), b.getTime()]; };
const prevMonth = m => { const [y, mo] = m.split('-').map(Number); const d = new Date(Date.UTC(y, mo - 2, 1)); return d.toISOString().slice(0, 7); };

async function month(DB, m) {
  const [d1, d2, t1, t2] = bounds(m);
  const q = (sql, ...p) => DB.prepare(sql).bind(...p);
  const [ev, parJour, pages, rech, introuv, pays, comptes, cats, ambs, filleuls, contribs, props, rev, prem, part] = await DB.batch([
    q(`SELECT SUM(type='vue') AS vues, COUNT(DISTINCT CASE WHEN type='vue' THEN visiteur || jour END) AS visites, SUM(type='recherche') AS recherches,
         SUM(type='recherche' AND nb=0) AS sans_resultat, SUM(type='question') AS questions FROM visites_comptees WHERE ancien = 0 AND jour >= ? AND jour < ?`, d1, d2),
    q(`SELECT jour, COUNT(DISTINCT visiteur) AS n FROM visites_comptees WHERE ancien = 0 AND type='vue' AND jour >= ? AND jour < ? GROUP BY jour ORDER BY jour`, d1, d2),
    q(`SELECT page, COUNT(*) AS n FROM visites_comptees WHERE ancien = 0 AND type='vue' AND jour >= ? AND jour < ? GROUP BY page ORDER BY n DESC LIMIT 6`, d1, d2),
    q(`SELECT lower(trim(texte)) AS texte, COUNT(*) AS n FROM visites_comptees WHERE ancien = 0 AND type='recherche' AND jour >= ? AND jour < ? GROUP BY 1 ORDER BY n DESC LIMIT 8`, d1, d2),
    q(`SELECT lower(trim(texte)) AS texte, COUNT(*) AS n FROM visites_comptees WHERE ancien = 0 AND type='recherche' AND nb=0 AND jour >= ? AND jour < ? GROUP BY 1 ORDER BY n DESC LIMIT 8`, d1, d2),
    q(`SELECT pays, COUNT(DISTINCT visiteur || jour) AS n FROM visites_comptees WHERE ancien = 0 AND type='vue' AND pays IS NOT NULL AND jour >= ? AND jour < ? GROUP BY pays ORDER BY n DESC LIMIT 8`, d1, d2),
    q(`SELECT COUNT(*) AS n, SUM(ref IS NOT NULL) AS parraines, (SELECT COUNT(*) FROM comptes WHERE cree_le < ?) AS total FROM comptes WHERE cree_le >= ? AND cree_le < ?`, t2, t1, t2),
    q(`SELECT categorie, COUNT(*) AS n FROM comptes WHERE cree_le >= ? AND cree_le < ? GROUP BY categorie ORDER BY n DESC`, t1, t2),
    q(`SELECT SUM(candidate_le >= ? AND candidate_le < ?) AS candidatures, SUM(accepte_le >= ? AND accepte_le < ?) AS acceptes, SUM(statut = 'accepte' AND accepte_le < ?) AS actifs FROM ambassadeurs`, t1, t2, t1, t2, t2),
    q(`SELECT a.code, c.prenom, c.nom, COUNT(f.id) AS n FROM ambassadeurs a JOIN comptes c ON c.id = a.compte_id JOIN comptes f ON f.ref = a.code AND f.cree_le >= ? AND f.cree_le < ? GROUP BY a.code ORDER BY n DESC LIMIT 5`, t1, t2),
    q(`SELECT SUM(statut = 'valide') AS valides, COUNT(*) AS total FROM contributions WHERE cree_le >= ? AND cree_le < ?`, t1, t2),
    q(`SELECT SUM(statut = 'publiee') AS publiees, COUNT(*) AS total FROM propositions WHERE cree_le >= ? AND cree_le < ?`, t1, t2),
    q(`SELECT source, SUM(montant) AS montant, COUNT(*) AS n FROM revenus WHERE jour >= ? AND jour < ? GROUP BY source ORDER BY montant DESC`, d1, d2),
    q(`SELECT SUM(statut = 'actif' AND (debut IS NULL OR debut < ?) AND (fin IS NULL OR fin >= ?)) AS actifs, SUM(cree_le >= ? AND cree_le < ?) AS preinscrits FROM premium`, d2, d1, t1, t2),
    q(`SELECT statut, COUNT(*) AS n FROM partenaires GROUP BY statut`),
  ]);
  const signes = await DB.prepare(`SELECT nom, type, montant FROM partenaires WHERE statut = 'signe' AND maj >= ? AND maj < ?`).bind(t1, t2).all();
  return {mois: m, audience: ev.results[0] || {}, parJour: parJour.results, pages: pages.results, recherches: rech.results, introuvables: introuv.results, pays: pays.results,
    comptes: comptes.results[0] || {}, categories: cats.results, ambassadeurs: ambs.results[0] || {}, topAmbassadeurs: filleuls.results,
    contributions: contribs.results[0] || {}, propositions: props.results[0] || {}, revenus: rev.results, premium: prem.results[0] || {},
    partenaires: part.results, signes: signes.results};
}

export async function onRequestGet({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  await ensure(env.DB);
  let m = new URL(request.url).searchParams.get('mois') || '';
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(m)) m = new Date().toISOString().slice(0, 7);
  const [cur, prev] = [await month(env.DB, m), await month(env.DB, prevMonth(m))];
  const journal = await env.DB.prepare('SELECT COUNT(*) AS n FROM journal WHERE ts >= ? AND ts < ?').bind(...bounds(m).slice(2)).first();
  const filtre = await env.DB.prepare('SELECT MIN(jour) AS jour FROM visiteurs').first();
  return json({etat: 'ok', filtreDepuis: filtre ? filtre.jour : null, courant: cur, precedent: prev, actionsEquipe: journal ? journal.n : 0});
}
