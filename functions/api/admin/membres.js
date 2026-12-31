// Espace fondateur : tout ce qui concerne les membres, en une seule lecture.
// Comptes (par catégorie), candidatures, ambassadeurs avec leurs filleuls et leurs points,
// contributions et propositions à valider, attestations, équipe.

import {ensureOrg} from '../organisation/_org.js';
import {json, adminCheck, now, ambRules, FILLEULS_SQL, PENDING_SQL, summarize, canMail, canPublish, expediteur, ADR_FONDATEUR, CONTACT, tachesDe, TACHES_PERSO, POSTES, MAX_CONSULTANTS} from '../_base.js';
import {tousElements} from '../equipe/_consultant.js';
import {tousBureau, POUR_FONDATEUR} from '../equipe/_bureau.js';

export async function onRequestGet({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  await ensureOrg(env.DB);
  const t = now(), DB = env.DB;
  const [tot, cats, pays, recents, ambs, contribs, atts, equipe, props, avis, sigs, atteq, carteq, avisSite, parts, cons, bur, fil, plus] = await DB.batch([
    DB.prepare(`SELECT COUNT(*) AS comptes, SUM(cree_le > ?) AS nouveaux_7j, SUM(derniere_visite > ?) AS actifs_30j, SUM(ref IS NOT NULL) AS parraines FROM comptes`).bind(t - 7 * 864e5, t - 30 * 864e5),
    DB.prepare('SELECT categorie, COUNT(*) AS n FROM comptes GROUP BY categorie ORDER BY n DESC'),
    DB.prepare('SELECT pays, COUNT(*) AS n FROM comptes WHERE pays IS NOT NULL GROUP BY pays ORDER BY n DESC LIMIT 15'),
    // Avec le nom de l'organisation et le statut d'ambassadeur, pour les reconnaître dans la liste (et les supprimer au besoin)
    DB.prepare(`SELECT c.id, c.prenom, c.nom, c.email, c.pays, c.ville, c.categorie, c.ref, c.cree_le, c.derniere_visite, o.nom AS org, o.type AS org_type, a.statut AS amb, a.code AS amb_code, s.jusqu AS susp_jusqu, s.motif AS susp_motif,
        (SELECT SUM(mdp) FROM essais_mdp z WHERE z.compte_id = c.id AND z.dernier > ?2) AS essais, (SELECT SUM(codes) FROM essais_mdp z WHERE z.compte_id = c.id AND z.dernier > ?2) AS codes, (SELECT MAX(dernier) FROM essais_mdp z WHERE z.compte_id = c.id AND z.dernier > ?2) AS dernier_essai
      FROM comptes c LEFT JOIN organisations o ON o.compte_id = c.id LEFT JOIN ambassadeurs a ON a.compte_id = c.id LEFT JOIN suspensions s ON s.compte_id = c.id AND s.jusqu > ?1
      ORDER BY (s.jusqu IS NOT NULL OR COALESCE(essais, 0) >= 10 OR COALESCE(codes, 0) >= 5) DESC, c.cree_le DESC LIMIT 1000`).bind(t, t - 7 * 864e5),
    DB.prepare('SELECT a.*, c.prenom, c.nom, c.email, c.pays, c.ville FROM ambassadeurs a JOIN comptes c ON c.id = a.compte_id ORDER BY a.candidate_le DESC'),
    DB.prepare('SELECT k.*, c.prenom, c.nom FROM contributions k JOIN comptes c ON c.id = k.compte_id ORDER BY k.cree_le DESC LIMIT 300'),
    DB.prepare('SELECT t.*, c.prenom, c.nom FROM attestations t JOIN comptes c ON c.id = t.compte_id ORDER BY t.delivree_le DESC'),
    DB.prepare('SELECT e.*, c.prenom, c.nom, c.email, c.ville AS c_ville, c.pays AS c_pays FROM equipe e JOIN comptes c ON c.id = e.compte_id ORDER BY e.ajoute_le DESC'),
    DB.prepare('SELECT p.*, c.prenom, c.nom, c.email FROM propositions p JOIN comptes c ON c.id = p.compte_id ORDER BY (p.statut = \'en_attente\') DESC, p.cree_le DESC LIMIT 200'),
    // Avis de l'équipe sur ce qui attend une décision, et offres signalées par les visiteurs
    DB.prepare('SELECT a.cible, a.cible_id, a.avis, a.note, a.cree_le, c.prenom, c.nom, e.poste FROM avis a JOIN comptes c ON c.id = a.compte_id LEFT JOIN equipe e ON e.compte_id = a.compte_id WHERE a.cree_le > ? ORDER BY a.cree_le').bind(t - 120 * 864e5),
    DB.prepare('SELECT id, page, titre, lien, motif, detail, contact, statut, cree_le, decide_le, message FROM signalements ORDER BY (statut = \'nouveau\') DESC, cree_le DESC LIMIT 200'),
    // Attestations de fonction de l'équipe
    DB.prepare('SELECT q.*, c.prenom, c.nom, c.email, c.ville, c.pays FROM attestations_equipe q JOIN comptes c ON c.id = q.compte_id ORDER BY q.delivree_le DESC'),
    DB.prepare('SELECT k.*, c.prenom, c.nom, c.email, c.ville, c.pays FROM cartes_equipe k JOIN comptes c ON c.id = k.compte_id ORDER BY k.delivree_le DESC'),
    // Avis des visiteurs sur le site
    DB.prepare("SELECT id, prenom, pays, texte, langue, accord, statut, cree_le, decide_le FROM avis_site ORDER BY (statut = 'nouveau') DESC, cree_le DESC LIMIT 200"),
    // Page Participer : mentors, témoignages, opportunités proposées
    DB.prepare("SELECT id, type, donnees, email, telephone, langue, statut, message, repondu_par, repondu_via, cree_le, decide_le FROM participations ORDER BY (statut = 'nouveau') DESC, cree_le DESC LIMIT 500"),
    // Espace des consultants : missions, recommandations, temps, rendez-vous, documents, messages
    DB.prepare('SELECT k.*, c.prenom, c.nom FROM consultants k JOIN comptes c ON c.id = k.compte_id ORDER BY k.cree_le DESC LIMIT 4000'),
    // Bureau de l'équipe : ce que les membres envoient et ce que le fondateur leur confie, jamais leurs notes ni leurs brouillons. Le texte des documents se lit à l'ouverture (action bureau, op lire)
    DB.prepare(`SELECT k.id, k.compte_id, k.genre, k.statut, k.par, json_remove(k.donnees, '$.parties', '$.annexes') AS donnees, k.reponse, k.cree_le, k.maj, k.decide_le, (SELECT COUNT(*) FROM fil_reponses r WHERE r.cible = 'bureau' AND r.cible_id = k.id) AS commentaires, (SELECT r.compte_id IS NOT NULL FROM fil_reponses r WHERE r.cible = 'bureau' AND r.cible_id = k.id ORDER BY r.id DESC LIMIT 1) AS attend, c.prenom, c.nom, c.email FROM bureau k JOIN comptes c ON c.id = k.compte_id WHERE ${POUR_FONDATEUR} ORDER BY k.maj DESC LIMIT 1000`),
    // Discussions : ce que le fondateur n'a pas encore lu dans chaque groupe
    DB.prepare("SELECT groupe, SUM(compte_id IS NOT NULL AND cree_le > COALESCE((SELECT CAST(valeur AS INTEGER) FROM reglages WHERE cle = 'fil_vu_' || groupe), 0)) AS nouveaux, SUM(signale) AS signales, SUM(genre = 'souci' AND statut = 'ouvert') AS soucis FROM fil GROUP BY groupe"),
    // Messages privés pas encore lus, engagements acceptés depuis la dernière lecture, photo du fondateur
    DB.prepare("SELECT (SELECT COUNT(*) FROM courrier WHERE a = 0 AND lu_le IS NULL) AS messages, (SELECT COUNT(*) FROM courrier WHERE signale = 1) AS signales, (SELECT COUNT(*) FROM engagements WHERE le > COALESCE((SELECT CAST(valeur AS INTEGER) FROM reglages WHERE cle = 'engagements_vu'), 0)) AS engagements, (SELECT jeton FROM photos WHERE compte_id = 0) AS photo")
  ]);
  const rules = await ambRules(env, request);
  const ambassadeurs = [];
  for (const a of ambs.results) {
    const x = {compte_id: a.compte_id, prenom: a.prenom, nom: a.nom, email: a.email, pays: a.pays, ville: a.ville, statut: a.statut, code: a.code,
      candidate_le: a.candidate_le, decide_le: a.decide_le, accepte_le: a.accepte_le, message: a.message, formulaire: JSON.parse(a.formulaire || '{}')};
    if (a.statut === 'accepte' || a.statut === 'suspendu') {
      const [f, p] = await DB.batch([DB.prepare(FILLEULS_SQL).bind(a.code), DB.prepare(PENDING_SQL).bind(a.code, t - 7 * 864e5)]);
      const mine = contribs.results.filter(c => c.compte_id === a.compte_id);
      x.bilan = summarize(a, f.results, (p.results[0] || {}).n || 0, mine, rules);
      x.filleuls = f.results.map(r => ({prenom: r.prenom, nom: r.nom, categorie: r.categorie, pays: r.pays, depuis: r.cree_le, etat: r.jours >= 2 ? 'actif' : 'confirme'}));
      x.attestations = atts.results.filter(z => z.compte_id === a.compte_id && !z.annulee).map(z => z.niveau);
    }
    ambassadeurs.push(x);
  }
  const [exp, expEq] = [await expediteur(env, ADR_FONDATEUR), await expediteur(env, CONTACT)];
  return json({etat: 'ok', reglages: {email: canMail(env), expediteur: exp.adresse, expediteur_fondateur: exp.confirmee, expediteur_equipe: expEq.adresse, retour: exp.repondreA, publication: canPublish(env), admin_email: !!env.ADMIN_EMAIL},
    total: tot.results[0] || {}, categories: cats.results, pays: pays.results, comptes: recents.results, ambassadeurs,
    contributions: contribs.results, attestations: atts.results, attestations_equipe: atteq.results, cartes_equipe: carteq.results, niveaux: rules.niveaux || [],
    equipe: equipe.results.map(e => ({...e, rubriques: JSON.parse(e.rubriques || '[]'), taches: tachesDe(e)})), propositions: props.results,
    consultants: tousElements(cons.results), max_consultants: MAX_CONSULTANTS, bureau: tousBureau(bur.results), vie: plus.results[0] || {}, fil: Object.fromEntries(fil.results.map(x => [x.groupe, x])),
    avis: avis.results, signalements: sigs.results, avis_site: avisSite.results, participations: parts.results.map(p => ({...p, donnees: JSON.parse(p.donnees || '{}')})), postes: Object.fromEntries(Object.entries(POSTES).map(([k, p]) => [k, {label: p.label, role: p.role, rubriques: p.rubriques, perso: TACHES_PERSO[k] || null}]))});
}
