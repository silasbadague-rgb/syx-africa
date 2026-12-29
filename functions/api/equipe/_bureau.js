// Le bureau de chaque membre de l'équipe : tâches, notes, rapports et cahiers des charges.
// Tout tient dans une seule table (bureau) : une ligne par élément, son contenu en JSON dans donnees.
//   genre : tache | note | rapport | cahier | objectif          par : 'fondateur' ou 'membre'
// Un membre ne lit que ses propres lignes. Le fondateur reçoit ce que le membre lui envoie (rapports, cahiers) et ce qu'il a confié
// lui-même (tâches, cahiers). Les notes, les tâches personnelles et les brouillons ne partent jamais vers /admin.
// Ce fichier n'exporte aucun gestionnaire de requête : il ne crée donc aucune adresse.

import {json, now, clean, cleanLong, logJ, siteUrl, tachesDe} from '../_base.js';

export const GENRES = ['tache', 'note', 'rapport', 'cahier', 'objectif'];
const MAX_LIGNES = 2000, MAX_JSON = 260000;

const jour = v => { const s = String(v || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) ? s : null; };
const parmi = (v, L) => L.includes(v) ? v : L[0];
const liste = (v, n) => (Array.isArray(v) ? v : []).slice(0, n);

export const COULEURS = ['bleu', 'terre', 'vert', 'or', 'violet', 'nuit'], COUVERTURES = ['motifs', 'bandeau', 'sobre'];
/* Un document : une couverture, des parties écrites par la personne et des tableaux joints */
const document_ = b => {
  const d = {modele: clean(b.modele, 30) || 'libre', titre: clean(b.titre, 160), sous_titre: clean(b.sous_titre, 200), fonction: clean(b.fonction, 100), destinataire: clean(b.destinataire, 120),
    lieu: clean(b.lieu, 80), date: jour(b.date), debut: jour(b.debut), fin: jour(b.fin), confidentiel: b.confidentiel === true, sommaire: b.sommaire !== false, langue: b.langue === 'en' ? 'en' : 'fr',
    couverture: parmi(b.couverture, COUVERTURES), couleur: parmi(b.couleur, COULEURS), message: cleanLong(b.message, 3000),
    parties: liste(b.parties, 40).map(p => ({t: clean(p && p.t, 160), x: cleanLong(p && p.x, 15000)})),
    annexes: liste(b.annexes, 8).map(a => ({t: clean(a && a.t, 160), c: liste(a && a.c, 8).map(x => clean(x, 60)), l: liste(a && a.l, 400).map(r => liste(r, 8).map(x => clean(x, 400)))})).filter(a => a.t && a.c.length)};
  return d.titre ? d : null;
};
const NETTOIE = {
  tache: b => { const d = {titre: clean(b.titre, 200), detail: cleanLong(b.detail, 4000), echeance: jour(b.echeance), priorite: parmi(b.priorite, ['normale', 'haute', 'basse']), etapes: liste(b.etapes, 40).map(e => ({t: clean(e && e.t, 200), f: !!(e && e.f)})).filter(e => e.t)}; return d.titre ? d : null; },
  note: b => { const d = {titre: clean(b.titre, 160), texte: cleanLong(b.texte, 20000), couleur: parmi(b.couleur, ['blanc', 'or', 'bleu', 'vert', 'rose', 'violet']), epingle: b.epingle === true}; return d.titre || d.texte ? d : null; },
  // Un objectif du trimestre : ce que l'on veut atteindre, comment on le mesurera, et où on en est (0 à 100)
  objectif: b => { const d = {titre: clean(b.titre, 200), mesure: clean(b.mesure, 300), trimestre: /^\d{4}-T[1-4]$/.test(String(b.trimestre)) ? b.trimestre : null, avance: Math.max(0, Math.min(100, Math.round(Number(b.avance) || 0))), point: cleanLong(b.point, 1500)}; return d.titre && d.trimestre ? d : null; },
  rapport: document_, cahier: document_
};

const lire = x => { let d = {}; try { d = JSON.parse(x.donnees || '{}'); } catch (e) {} return {...x, donnees: d}; };
export const duMembre = async (DB, id) => (await DB.prepare("SELECT k.*, (SELECT COUNT(*) FROM fil_reponses r WHERE r.cible = 'bureau' AND r.cible_id = k.id) AS commentaires FROM bureau k WHERE k.compte_id = ? ORDER BY k.maj DESC").bind(id).all()).results.map(lire);
// Ce que le fondateur peut lire : jamais une note, une tâche personnelle ni un brouillon
export const POUR_FONDATEUR = "((genre IN ('rapport', 'cahier') AND (statut != 'brouillon' OR par = 'fondateur')) OR (genre = 'tache' AND par = 'fondateur') OR genre = 'objectif')";
export const tousBureau = r => r.map(lire);
export const aLeBureau = eq => !!eq && !!(eq.poste || tachesDe(eq).length);

const un = async (DB, id, compteId) => { if (!Number.isInteger(id)) return null; const x = await DB.prepare('SELECT * FROM bureau WHERE id = ?').bind(id).first(); return x && (compteId == null || x.compte_id === compteId) ? lire(x) : null; };
const ajoute = async (DB, compteId, genre, statut, par, s) => { const t = now(); const r = await DB.prepare('INSERT INTO bureau (compte_id, genre, statut, par, donnees, cree_le, maj) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id').bind(compteId, genre, statut, par, s, t, t).first(); return {id: r.id, maj: t}; };
const ecrit = async (DB, x, statut, s) => { const t = Math.max(now(), x.maj + 1); await DB.prepare('UPDATE bureau SET statut = ?, donnees = ?, maj = ? WHERE id = ?').bind(statut, s, t, x.id).run(); return {id: x.id, maj: t}; };

// Les commentaires partent avec l'élément
const efface = (DB, id) => DB.batch([DB.prepare("DELETE FROM fil_marques WHERE fil_id IN (SELECT -id FROM fil_reponses WHERE cible = 'bureau' AND cible_id = ?)").bind(id), DB.prepare("DELETE FROM fil_reponses WHERE cible = 'bureau' AND cible_id = ?").bind(id), DB.prepare('DELETE FROM bureau WHERE id = ?').bind(id)]);

/* ----- Ce que fait le membre ----- */
export const actionMembre = async ({env, me, b, poste, prevenir}) => {
  const DB = env.DB, non = (e, s = 400) => json({erreur: e}, s), ok = (r = {}) => json({ok: true, ...r});
  const genre = String(b.genre || ''), op = String(b.op || 'enregistrer'), qui = `${me.prenom || ''} (${poste})`;
  if (!GENRES.includes(genre)) return non('action');
  const x = b.id ? await un(DB, b.id, me.id) : null;
  if (b.id && (!x || x.genre !== genre)) return non('introuvable', 404);
  const doc = genre === 'rapport' || genre === 'cahier', confie = !!x && x.par === 'fondateur';

  if (op === 'supprimer') {
    // Ce que le fondateur a confié ou reçu reste : seuls les brouillons et les éléments personnels s'effacent
    if (!x || confie || (doc && !['brouillon', 'a_revoir'].includes(x.statut))) return non('acces', 403);
    await efface(DB, x.id); return ok();
  }
  if (genre === 'tache' && op === 'statut') {
    if (!x || !['a_faire', 'en_cours', 'faite'].includes(b.statut)) return non('champs');
    const r = await ecrit(DB, x, b.statut, JSON.stringify(x.donnees));
    if (confie && b.statut === 'faite' && x.statut !== 'faite') { await logJ(env, qui, 'Tâche terminée', x.donnees.titre); await prevenir(`Tâche terminée : ${x.donnees.titre}`, `${me.prenom} a terminé la tâche « ${x.donnees.titre} ».`); }
    return ok(r);
  }
  if (genre === 'tache' && op === 'etapes') {
    if (!x) return non('introuvable', 404);
    const F = new Set(liste(b.faites, 40).map(Number)); (x.donnees.etapes || []).forEach((e, i) => { e.f = F.has(i); });
    return ok(await ecrit(DB, x, x.statut === 'a_faire' && F.size ? 'en_cours' : x.statut, JSON.stringify(x.donnees)));
  }
  // Un cahier des charges préparé par le fondateur : la personne l'accepte ou demande un changement
  if (genre === 'cahier' && confie) {
    if (!['accepter', 'demander'].includes(op) || !['propose', 'a_revoir'].includes(x.statut)) return non('acces', 403);
    const msg = cleanLong(b.message, 3000); if (op === 'demander' && msg.length < 3) return non('texte');
    const r = await ecrit(DB, x, op === 'accepter' ? 'accepte' : 'a_revoir', JSON.stringify({...x.donnees, message: msg}));
    await logJ(env, qui, op === 'accepter' ? 'Cahier des charges accepté' : 'Changement demandé (cahier des charges)', x.donnees.titre);
    await prevenir(`Cahier des charges ${op === 'accepter' ? 'accepté' : ': un changement est demandé'}`, `${me.prenom} ${op === 'accepter' ? 'accepte' : 'demande un changement dans'} le cahier des charges « ${x.donnees.titre} ».${msg ? '\n\n' + msg : ''}`);
    return ok(r);
  }
  // Un objectif fixé par le fondateur : la personne fait seulement le point dessus
  if (genre === 'objectif' && op === 'point') {
    if (!x) return non('introuvable', 404);
    const d = NETTOIE.objectif({...x.donnees, avance: b.avance, point: b.point}); return ok(await ecrit(DB, x, d.avance === 100 ? 'atteint' : 'en_cours', JSON.stringify(d)));
  }
  if (op !== 'enregistrer' && !(doc && op === 'envoyer')) return non('action');
  if (confie) return non('acces', 403);
  if (doc && x && !['brouillon', 'a_revoir'].includes(x.statut)) return non('acces', 403);
  // Le même document ouvert sur deux appareils : le plus ancien n'écrase pas le plus récent
  if (x && b.maj && Number(b.maj) !== x.maj) return json({erreur: 'conflit', maj: x.maj}, 409);
  const d = NETTOIE[genre](b); if (!d) return non('champs');
  if (doc && op === 'envoyer' && !d.parties.some(p => p.x) && !d.annexes.some(a => a.l.length)) return non('vide');
  const s = JSON.stringify(d); if (s.length > MAX_JSON) return non('trop-gros', 413);
  let r;
  if (x) r = await ecrit(DB, x, genre === 'tache' ? (['a_faire', 'en_cours', 'faite'].includes(b.statut) ? b.statut : x.statut) : genre === 'objectif' ? (d.avance === 100 ? 'atteint' : 'en_cours') : op === 'envoyer' ? 'envoye' : x.statut, s);
  else {
    if ((await DB.prepare('SELECT COUNT(*) AS n FROM bureau WHERE compte_id = ?').bind(me.id).first()).n >= MAX_LIGNES) return non('trop', 429);
    r = await ajoute(DB, me.id, genre, genre === 'tache' ? (['a_faire', 'en_cours', 'faite'].includes(b.statut) ? b.statut : 'a_faire') : genre === 'note' ? 'note' : genre === 'objectif' ? 'en_cours' : op === 'envoyer' ? 'envoye' : 'brouillon', 'membre', s);
  }
  if (op === 'envoyer') {
    const quoi = genre === 'rapport' ? 'Rapport' : 'Cahier des charges';
    await logJ(env, qui, quoi + ' envoyé', d.titre);
    await prevenir(`${quoi} : ${d.titre}`, `${me.prenom} vous envoie ${genre === 'rapport' ? 'un rapport' : 'un cahier des charges'} : « ${d.titre} ».${d.message ? '\n\nSon message :\n' + d.message : ''}`);
  }
  return ok(r);
};

/* ----- Ce que fait le fondateur (depuis /admin, clé déjà vérifiée) ----- */
export const bureauFondateur = async ({env, b, compte, ecrire, J}) => {
  const DB = env.DB, t = now(), non = (e, s = 400) => json({erreur: e}, s), ok = () => json({ok: true});
  const genre = String(b.genre || ''), op = String(b.op || 'enregistrer'), msg = cleanLong(b.message, 3000);
  const x = b.id ? await un(DB, b.id) : null; if (b.id && !x) return non('introuvable', 404);
  // Un brouillon, une note ou une tâche personnelle n'est jamais accessible, même en devinant son numéro
  if (x && !(x.par === 'fondateur' || x.genre === 'objectif' || (['rapport', 'cahier'].includes(x.genre) && x.statut !== 'brouillon'))) return non('introuvable', 404);
  const cid = x ? x.compte_id : b.compte_id, c = Number.isInteger(cid) ? await compte(cid) : null; if (!c) return non('compte-inconnu', 404);
  if (!['supprimer', 'lire'].includes(op) && !aLeBureau(await DB.prepare('SELECT * FROM equipe WHERE compte_id = ?').bind(cid).first())) return non('pas-membre', 403);
  if (op === 'lire') return json({ok: true, element: x});
  const lien = h => ({fr: {bouton: ['Ouvrir mon espace', `${siteUrl(env)}/espace/#${h}`]}, en: {bouton: ['Open my space', `${siteUrl(env)}/espace/#${h}`]}});
  const mail = (h, fr, en) => ecrire(c, {sujet: fr[0], titre: fr[1], blocs: [fr[2], msg && {avis: msg}, lien(h).fr]}, {sujet: en[0], titre: en[1], blocs: [en[2], msg && {avis: msg}, lien(h).en]});

  if (op === 'decider') {
    if (!x || x.par !== 'membre' || x.statut !== 'envoye' || !['valider', 'reprendre'].includes(b.decision)) return non('introuvable', 404);
    const s = b.decision === 'valider' ? 'valide' : 'a_revoir', T = x.donnees.titre, R = x.genre === 'rapport';
    await DB.prepare('UPDATE bureau SET statut = ?, reponse = ?, decide_le = ?, maj = ? WHERE id = ?').bind(s, msg || null, t, Math.max(t, x.maj + 1), x.id).run();
    await J(R ? 'Réponse à un rapport' : 'Réponse à un cahier des charges', `${T} : ${s === 'valide' ? 'validé' : 'à compléter'}`);
    await mail(R ? 'rapports' : 'cahier', [`${R ? 'Votre rapport' : 'Votre cahier des charges'} ${s === 'valide' ? 'est validé' : 'est à compléter'} : ${T}`, 'Une réponse du fondateur', `${R ? 'Votre rapport' : 'Votre cahier des charges'} « ${T} » ${s === 'valide' ? 'est validé. Merci pour votre travail.' : 'est à compléter. Il est de nouveau modifiable dans votre espace.'}`],
      [`Your ${R ? 'report' : 'specifications'} ${s === 'valide' ? 'approved' : 'to complete'}: ${T}`, 'A reply from the founder', `Your ${R ? 'report' : 'specifications document'} "${T}" ${s === 'valide' ? 'has been approved. Thank you for your work.' : 'needs some more work. You can edit it again in your space.'}`]);
    return ok();
  }
  if (op === 'supprimer') {
    if (!x || x.par !== 'fondateur') return non('acces', 403);
    await efface(DB, x.id); await J({tache: 'Tâche retirée', objectif: 'Objectif retiré'}[x.genre] || 'Cahier des charges retiré', x.donnees.titre); return ok();
  }
  if (op !== 'enregistrer' || !['tache', 'cahier', 'objectif'].includes(genre) || (x && (x.genre !== genre || x.par !== 'fondateur'))) return non('action');
  const d = NETTOIE[genre](x && genre === 'objectif' ? {...b, avance: x.donnees.avance, point: x.donnees.point} : b); if (!d) return non('champs');
  const s = JSON.stringify(d); if (s.length > MAX_JSON) return non('trop-gros', 413);
  if (x) {
    // Un cahier modifié est à accepter de nouveau
    await ecrit(DB, x, genre === 'cahier' ? 'propose' : x.statut, s);
    if (genre === 'cahier') await mail('cahier', [`Cahier des charges modifié : ${d.titre}`, 'Votre cahier des charges a changé', `Le fondateur a modifié le cahier des charges « ${d.titre} ». Lisez-le, puis acceptez-le ou demandez un changement.`], [`Specifications updated: ${d.titre}`, 'Your specifications have changed', `The founder has updated the specifications "${d.titre}". Please read them, then accept or ask for a change.`]);
    return ok();
  }
  await ajoute(DB, cid, genre, genre === 'tache' ? 'a_faire' : genre === 'objectif' ? 'en_cours' : 'propose', 'fondateur', s);
  await J(genre === 'objectif' ? 'Objectif fixé' : genre === 'tache' ? 'Tâche confiée' : 'Cahier des charges envoyé', `${d.titre} · ${c.prenom} ${c.nom || ''}`);
  if (genre === 'objectif') await mail('objectifs', [`Un objectif pour vous : ${d.titre}`, 'Un nouvel objectif', `Le fondateur vous propose un objectif pour le trimestre : « ${d.titre} ». Vous pouvez faire le point dessus dans votre espace.`], [`A goal for you: ${d.titre}`, 'A new goal', `The founder has set a goal for you this quarter: "${d.titre}". You can update your progress in your space.`]);
  else if (genre === 'tache') await mail('taches', [`Nouvelle tâche : ${d.titre}`, 'Une tâche vous est confiée', `Le fondateur vous confie la tâche « ${d.titre} ». Le détail et la date sont dans votre espace.`], [`New task: ${d.titre}`, 'You have a new task', `The founder has given you the task "${d.titre}". The details and the date are in your space.`]);
  else await mail('cahier', [`Votre cahier des charges : ${d.titre}`, 'Un cahier des charges vous attend', `Le fondateur a préparé le cahier des charges « ${d.titre} ». Lisez-le, puis acceptez-le ou demandez un changement.`], [`Your specifications: ${d.titre}`, 'Specifications are waiting for you', `The founder has prepared the specifications "${d.titre}". Please read them, then accept or ask for a change.`]);
  return ok();
};
