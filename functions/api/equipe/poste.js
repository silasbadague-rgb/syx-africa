// Espace équipe : le tableau de bord du poste de la personne connectée (rubrique « Mon poste » de /espace).
// GET lit ce dont le poste a besoin ; POST enregistre un avis ou, pour les partenariats, une fiche partenaire.
// Le membre de l'équipe prépare et donne son avis ; le fondateur garde toujours la décision finale dans /admin.
// Jamais montrés à l'équipe : revenus, abonnés Premium, montants des partenariats, réglages, journal complet.

import {json, ensure, readBody, readSession, now, clean, cleanLong, POSTES, tachesDe, AVIS, ambRules, FILLEULS_SQL, PENDING_SQL, summarize, logJ, expediteur, CONTACT} from '../_base.js';
import {repondre, dejaRepondu} from '../_messages.js';
import {ensureOrg} from '../organisation/_org.js';
import {elements, PROPS_CONSULTANT, sansCoordonnees} from './_consultant.js';

const ETAPES = ['a_contacter', 'contacte', 'repondu', 'discussion', 'signe', 'refuse'];
const TYPES = ['ecole', 'employeur', 'sponsor', 'media', 'institution', 'ong', 'autre'];
const day = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : null;

const membre = async (request, env) => {
  if (!env.DB) return [null, null, json({erreur: 'sans-base'}, 503)];
  await ensureOrg(env.DB);
  const me = await readSession(request, env);
  if (!me) return [null, null, json({connecte: false}, 401)];
  const eq = await env.DB.prepare('SELECT * FROM equipe WHERE compte_id = ?').bind(me.id).first();
  // Les tâches permises sont relues à chaque demande : une case décochée par le fondateur coupe l'accès tout de suite
  const taches = tachesDe(eq);
  if (!taches.length) return [null, null, json({erreur: 'acces'}, 403)];
  return [me, {...eq, taches}, null];
};

// Avis de toute l'équipe sur une liste d'éléments, rangés par élément
const avisDe = async (DB, cible, ids) => {
  if (!ids.length) return {};
  const r = await DB.prepare(`SELECT a.cible_id, a.compte_id, a.avis, a.note, a.cree_le, c.prenom, c.nom, e.poste FROM avis a
    JOIN comptes c ON c.id = a.compte_id LEFT JOIN equipe e ON e.compte_id = a.compte_id
    WHERE a.cible = ? AND a.cible_id IN (${ids.map(() => '?').join(',')}) ORDER BY a.cree_le`).bind(cible, ...ids).all();
  const out = {};
  r.results.forEach(a => (out[a.cible_id] = out[a.cible_id] || []).push({compte_id: a.compte_id, avis: a.avis, note: a.note, le: a.cree_le, qui: [a.prenom, a.nom ? a.nom[0] + '.' : ''].filter(Boolean).join(' '), poste: a.poste}));
  return out;
};
const avecAvis = async (DB, cible, list) => { const A = await avisDe(DB, cible, list.map(x => x.id)); return list.map(x => ({...x, avis: A[x.id] || []})); };

// Propositions en attente, avec le nom de l'organisation quand elles viennent d'une organisation
const PROPS_SQL = `SELECT p.id, p.compte_id, p.rubrique, p.action, p.avant, p.apres, p.texte, p.cree_le, c.prenom, c.nom, o.nom AS org, o.site AS org_site,
    (o.prop_id = p.id) AS inscription, (SELECT 1 FROM une u WHERE u.prop_id = p.id) AS une
  FROM propositions p JOIN comptes c ON c.id = p.compte_id LEFT JOIN organisations o ON o.compte_id = p.compte_id
  WHERE p.statut = 'en_attente'`;

export async function onRequestGet({request, env}) {
  const [me, eq, deny] = await membre(request, env); if (deny) return deny;
  // L'écran demandé (?tache=…), sinon celui du poste, sinon la première tâche permise
  const voulu = new URL(request.url).searchParams.get('tache');
  if (voulu && !eq.taches.includes(voulu)) return json({erreur: 'acces'}, 403);
  const vue = voulu || (eq.taches.includes(eq.poste) ? eq.poste : eq.taches[0]);
  const DB = env.DB, t = now(), P = POSTES[vue];
  const out = {poste: vue, label: P.label, avis_possibles: P.avis, moi: me.id, taches: eq.taches};

  // Chargé de communication : son tableau de bord se remplit avec les fichiers publics du site. Rien d'autre à envoyer.
  if (vue === 'communication') return json(out);

  // Seulement les messages de la page Contact : jamais les mentors, écoles, témoignages ni opportunités de la même table
  if (vue === 'messages') {
    const r = await DB.prepare("SELECT id, donnees, email, langue, statut, message, repondu_par, repondu_via, cree_le, decide_le FROM participations WHERE type = 'message' AND (statut = 'nouveau' OR (statut = 'repondu' AND decide_le > ?)) ORDER BY (statut = 'nouveau') DESC, COALESCE(decide_le, cree_le) DESC LIMIT 200").bind(t - 60 * 864e5).all();
    out.messages = r.results.map(({donnees, message, ...x}) => { const d = JSON.parse(donnees || '{}'); return {...x, nom: d.nom, pays: d.pays, texte: d.message, reponse: message}; });
    out.expediteur = (await expediteur(env, CONTACT)).adresse;
    return json(out);
  }

  if (vue === 'consultant') {
    // Ses propres missions et échanges, et les fiches en attente sans le nom de qui les envoie ni celui des collègues qui donnent leur avis
    out.elements = await elements(DB, me.id);
    const r = await DB.prepare(`SELECT id, rubrique, action, avant, apres, cree_le FROM propositions WHERE ${PROPS_CONSULTANT} ORDER BY cree_le LIMIT 100`).bind(me.id).all();
    out.propositions = (await avecAvis(DB, 'proposition', r.results.map(p => ({...p, avant: sansCoordonnees(p.avant), apres: sansCoordonnees(p.apres)}))))
      .map(p => ({...p, avis: p.avis.map(a => a.compte_id === me.id ? a : {avis: a.avis, note: null, le: a.le, qui: (POSTES[a.poste] || {label: 'Équipe'}).label})}));
  }

  if (vue === 'contenus') {
    // Propositions (équipe et organisations) sur les rubriques de contenu du poste, sauf les siennes
    const rubs = JSON.parse(eq.rubriques || '[]');
    const all = rubs.includes('*');
    const r = await DB.prepare(PROPS_SQL + ' AND p.compte_id != ? ORDER BY p.cree_le').bind(me.id).all();
    out.propositions = await avecAvis(DB, 'proposition', r.results.filter(p => p.rubrique !== 'pages' && (all || rubs.includes(p.rubrique))));
  }

  if (vue === 'moderation') {
    // Tout ce qu'envoient les organisations (inscriptions comprises), et les signalements des visiteurs
    const r = await DB.prepare(PROPS_SQL + ' AND o.compte_id IS NOT NULL AND (p.rubrique != \'pages\' OR o.prop_id = p.id) ORDER BY p.cree_le').all();
    out.propositions = await avecAvis(DB, 'proposition', r.results);
    const s = await DB.prepare("SELECT id, page, titre, lien, motif, detail, statut, cree_le, decide_le, message FROM signalements WHERE statut = 'nouveau' OR decide_le > ? ORDER BY (statut = 'nouveau') DESC, cree_le DESC LIMIT 200").bind(t - 30 * 864e5).all();
    out.signalements = await avecAvis(DB, 'signalement', s.results);
  }

  if (vue === 'community') {
    const [c, s] = await DB.batch([
      DB.prepare('SELECT COUNT(*) AS comptes, SUM(cree_le > ?) AS nouveaux_7j, SUM(derniere_visite > ?) AS actifs_7j FROM comptes').bind(t - 7 * 864e5, t - 7 * 864e5),
      DB.prepare("SELECT id, page, titre, lien, motif, detail, statut, cree_le FROM signalements WHERE statut = 'nouveau' ORDER BY cree_le DESC LIMIT 50")
    ]);
    out.chiffres = c.results[0] || {};
    try { out.chiffres.alertes = ((await DB.prepare('SELECT COUNT(*) AS n FROM alertes WHERE confirme = 1').first()) || {}).n || 0; } catch (e) { out.chiffres.alertes = 0; }
    out.signalements = await avecAvis(DB, 'signalement', s.results);
  }

  if (vue === 'partenariats') {
    // Les montants restent réservés au fondateur
    const [part, orgs] = await DB.batch([
      DB.prepare('SELECT id, nom, type, contact, email, telephone, pays, statut, prochaine_action, relance, notes, maj, cree_le FROM partenaires ORDER BY (relance IS NULL), relance, maj DESC'),
      DB.prepare(PROPS_SQL + ' AND o.compte_id IS NOT NULL AND (o.prop_id = p.id OR EXISTS (SELECT 1 FROM une u WHERE u.prop_id = p.id)) ORDER BY p.cree_le')
    ]);
    out.partenaires = part.results;
    out.propositions = await avecAvis(DB, 'proposition', orgs.results);
  }

  if (vue === 'ambassadeurs') {
    const [ambs, contribs] = await DB.batch([
      DB.prepare('SELECT a.*, c.prenom, c.nom, c.email, c.pays, c.ville FROM ambassadeurs a JOIN comptes c ON c.id = a.compte_id WHERE a.statut IN (\'candidature\', \'accepte\', \'suspendu\') ORDER BY a.candidate_le DESC'),
      DB.prepare('SELECT k.id, k.compte_id, k.type, k.description, k.lien, k.statut, k.cree_le, c.prenom, c.nom FROM contributions k JOIN comptes c ON c.id = k.compte_id ORDER BY k.cree_le DESC LIMIT 400')
    ]);
    const rules = await ambRules(env, request);
    const cand = [], classement = [];
    for (const a of ambs.results) {
      if (a.statut === 'candidature') { cand.push({id: a.compte_id, prenom: a.prenom, nom: a.nom, email: a.email, pays: a.pays, ville: a.ville, candidate_le: a.candidate_le, formulaire: JSON.parse(a.formulaire || '{}')}); continue; }
      const [f, p] = await DB.batch([DB.prepare(FILLEULS_SQL).bind(a.code), DB.prepare(PENDING_SQL).bind(a.code, t - 7 * 864e5)]);
      const B = summarize(a, f.results, (p.results[0] || {}).n || 0, contribs.results.filter(c => c.compte_id === a.compte_id), rules);
      const top = B.niveaux.filter(n => n.atteint).pop();
      classement.push({prenom: a.prenom, nom: a.nom, email: a.email, pays: a.pays, ville: a.ville, code: a.code, statut: a.statut, points: B.points, actifs: B.actifs, confirmes: B.confirmes, attente: B.attente, mois: B.mois, niveau: top ? top.nom : null, contributions: B.contributions});
    }
    classement.sort((x, y) => y.points - x.points);
    out.candidatures = await avecAvis(DB, 'candidature', cand);
    out.classement = classement;
    out.contributions = await avecAvis(DB, 'contribution', contribs.results.filter(c => c.statut === 'en_attente'));
  }
  return json(out);
}

export async function onRequestPost({request, env}) {
  const [b, err] = await readBody(request); if (err) return err;
  const [me, eq, deny] = await membre(request, env); if (deny) return deny;
  const DB = env.DB, t = now();
  const qui = `${me.prenom || ''} (${(POSTES[eq.poste] || POSTES[eq.taches[0]]).label})`;

  if (b.quoi === 'avis') {
    const cible = String(b.cible || ''), id = Number(b.id);
    if (!eq.taches.some(k => POSTES[k].avis.includes(cible)) || !Number.isInteger(id)) return json({erreur: 'acces'}, 403);
    const T = {proposition: ["SELECT 1 FROM propositions WHERE id = ? AND statut = 'en_attente' AND compte_id != ?", [id, me.id]],
      candidature: ["SELECT 1 FROM ambassadeurs WHERE compte_id = ? AND statut = 'candidature'", [id]],
      contribution: ["SELECT 1 FROM contributions WHERE id = ? AND statut = 'en_attente'", [id]],
      signalement: ["SELECT 1 FROM signalements WHERE id = ? AND statut = 'nouveau'", [id]]}[cible];
    if (!await DB.prepare(T[0]).bind(...T[1]).first()) return json({erreur: 'introuvable'}, 404);
    // Un consultant ne se prononce que sur les fiches qu'il peut lire
    if (!eq.taches.some(k => k !== 'consultant' && POSTES[k].avis.includes(cible)) && !await DB.prepare(`SELECT 1 FROM propositions WHERE id = ?2 AND ${PROPS_CONSULTANT.replace('?', '?1')}`).bind(me.id, id).first()) return json({erreur: 'acces'}, 403);
    if (b.avis === null || b.avis === '') {
      await DB.prepare('DELETE FROM avis WHERE cible = ? AND cible_id = ? AND compte_id = ?').bind(cible, id, me.id).run();
      return json({ok: true});
    }
    if (!AVIS[b.avis]) return json({erreur: 'champs'}, 400);
    const note = clean(b.note, 500) || null;
    await DB.prepare(`INSERT INTO avis (cible, cible_id, compte_id, avis, note, cree_le) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(cible, cible_id, compte_id) DO UPDATE SET avis = excluded.avis, note = excluded.note, cree_le = excluded.cree_le`).bind(cible, id, me.id, b.avis, note, t).run();
    await logJ(env, qui, 'Avis donné', `${cible} n° ${id} : ${AVIS[b.avis]}${note ? ' · ' + note : ''}`);
    return json({ok: true});
  }

  if (b.quoi === 'partenaire' && eq.taches.includes('partenariats')) {
    const id = Number.isInteger(b.id) ? b.id : null, nom = clean(b.nom, 120);
    if (!nom) return json({erreur: 'champs'}, 400);
    const prev = id ? await DB.prepare('SELECT statut FROM partenaires WHERE id = ?').bind(id).first() : null;
    if (id && !prev) return json({erreur: 'introuvable'}, 404);
    // Seul le fondateur marque un partenariat « signé » (ou le change une fois signé)
    let statut = ETAPES.includes(b.statut) ? b.statut : 'a_contacter';
    if (prev && prev.statut === 'signe') statut = 'signe';
    else if (statut === 'signe') return json({erreur: 'signe'}, 403);
    const v = [nom, TYPES.includes(b.type) ? b.type : 'autre', clean(b.contact, 120) || null, clean(b.email, 254) || null, clean(b.telephone, 40) || null, clean(b.pays, 60) || null, statut, clean(b.prochaine_action, 200) || null, day(b.relance), cleanLong(b.notes, 3000) || null, t];
    if (id) await DB.prepare('UPDATE partenaires SET nom = ?, type = ?, contact = ?, email = ?, telephone = ?, pays = ?, statut = ?, prochaine_action = ?, relance = ?, notes = ?, maj = ? WHERE id = ?').bind(...v, id).run();
    else await DB.prepare('INSERT INTO partenaires (nom, type, contact, email, telephone, pays, statut, prochaine_action, relance, notes, maj, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(...v, t).run();
    await logJ(env, qui, id ? 'Partenaire mis à jour' : 'Partenaire ajouté', `${nom} · ${statut}${b.prochaine_action ? ' · ' + clean(b.prochaine_action, 120) : ''}`);
    return json({ok: true});
  }

  if (b.quoi === 'message') {
    if (!eq.taches.includes('messages')) return json({erreur: 'acces'}, 403);
    const p = Number.isInteger(b.id) ? await DB.prepare("SELECT * FROM participations WHERE id = ? AND type = 'message'").bind(b.id).first() : null;
    if (!p) return json({erreur: 'introuvable'}, 404);
    const nom = [me.prenom, me.nom].filter(Boolean).join(' ') || 'Équipe', visiteur = JSON.parse(p.donnees).nom || 'Visiteur';
    const deja = b.decision === 'deja_repondu';
    if (!deja && b.decision !== 'repondre') return json({erreur: 'action'}, 400);
    const r = deja ? await dejaRepondu(env, p, nom) : await repondre(env, p, b.reponse, {nom, adresse: CONTACT});
    if (r.ok) await logJ(env, qui, deja ? 'Message noté répondu par e-mail' : 'Message répondu', visiteur);
    return r;
  }
  return json({erreur: 'action'}, 400);
}
