// L'espace des consultants : missions, recommandations, temps, rendez-vous, documents et messages.
// Tout tient dans une seule table (consultants) : une ligne par élément, son contenu en JSON dans donnees.
//   genre : mission | reco | temps | rdv | doc | msg | charte          par : 'fondateur' ou 'consultant'
// Un consultant ne lit que ses propres lignes. Il conseille : il ne publie rien, et le fondateur décide de tout.
// Ce fichier n'exporte aucun gestionnaire de requête : il ne crée donc aucune adresse.

import {json, now, clean, cleanLong, logJ, siteUrl} from '../_base.js';

export const GENRES = ['mission', 'reco', 'temps', 'rdv', 'doc', 'msg', 'charte'];
const MAX_LIGNES = 3000;

const jour = v => { const s = String(v || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) ? s : null; };
const url = v => { const s = clean(v, 500); return /^https?:\/\/[^\s"'<>]+$/i.test(s) ? s : null; };
const parmi = (v, L) => L.includes(v) ? v : L[0];
const entier = (v, min, max) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= min && n <= max ? n : null; };

/* Le contenu d'un élément, champ par champ : tout ce qui n'est pas prévu ici est écarté. null : il manque un champ obligatoire. */
const NETTOIE = {
  mission: b => {
    const d = {titre: clean(b.titre, 160), mandat: cleanLong(b.mandat, 4000), livrables: cleanLong(b.livrables, 2000), debut: jour(b.debut), echeance: jour(b.echeance), jours: entier(b.jours, 1, 366), priorite: parmi(b.priorite, ['normale', 'haute', 'basse'])};
    return d.titre ? d : null;
  },
  reco: b => {
    const d = {titre: clean(b.titre, 160), type: parmi(b.type, ['recommandation', 'risque', 'idee']), domaine: parmi(b.domaine, ['autre', 'contenus', 'site', 'partenariats', 'communication', 'strategie', 'organisation']),
      constat: cleanLong(b.constat, 3000), proposition: cleanLong(b.proposition, 3000), impact: parmi(b.impact, ['moyen', 'fort', 'faible']), effort: parmi(b.effort, ['moyen', 'fort', 'faible']), lien: url(b.lien), mission: entier(b.mission, 1, 1e12)};
    return d.titre && d.proposition ? d : null;
  },
  temps: b => {
    const d = {jour: jour(b.jour), minutes: entier(b.minutes, 5, 1440), activite: clean(b.activite, 300), mission: entier(b.mission, 1, 1e12)};
    return d.jour && d.minutes && d.activite ? d : null;
  },
  rdv: b => {
    const d = {titre: clean(b.titre, 160), debut: entier(b.debut, 1.6e12, 4.2e12), duree: entier(b.duree, 10, 600) || 30, lien: url(b.lien), note: cleanLong(b.note, 1000)};
    return d.titre && d.debut ? d : null;
  },
  doc: b => {
    const d = {titre: clean(b.titre, 160), lien: url(b.lien), note: clean(b.note, 300), mission: entier(b.mission, 1, 1e12)};
    return d.titre && d.lien ? d : null;
  },
  msg: b => { const texte = cleanLong(b.texte, 3000); return texte ? {texte} : null; }
};

const lire = x => { let d = {}; try { d = JSON.parse(x.donnees || '{}'); } catch (e) {} return {...x, donnees: d}; };
export const elements = async (DB, compteId) => (await DB.prepare('SELECT * FROM consultants WHERE compte_id = ? ORDER BY cree_le DESC').bind(compteId).all()).results.map(lire);
export const tousElements = r => r.map(lire);
const un = async (DB, id, compteId) => {
  if (!Number.isInteger(id)) return null;
  const x = await DB.prepare('SELECT * FROM consultants WHERE id = ?').bind(id).first();
  return x && (compteId == null || x.compte_id === compteId) ? lire(x) : null;
};
const ajoute = (DB, compteId, genre, statut, par, d) => { const t = now(); return DB.prepare('INSERT INTO consultants (compte_id, genre, statut, par, donnees, cree_le, maj) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(compteId, genre, statut, par, JSON.stringify(d), t, t).run(); };
const ecrit = (DB, x, statut, d) => DB.prepare('UPDATE consultants SET statut = ?, donnees = ?, maj = ? WHERE id = ?').bind(statut, JSON.stringify(d), now(), x.id).run();
const efface = (DB, id) => DB.prepare('DELETE FROM consultants WHERE id = ?').bind(id).run();

/* Propositions qu'un consultant peut relire : seulement des fiches destinées au site, sans le nom de la personne ou de
   l'organisation qui les envoie, ni les textes libres et les inscriptions, où des coordonnées peuvent se trouver. */
export const PROPS_CONSULTANT = "statut = 'en_attente' AND action IN ('ajout', 'modif', 'suppression') AND rubrique NOT IN ('temoignages', 'pages') AND compte_id != ?";
const CHAMPS_PRIVES = ['contact', 'email', 'telephone', 'whatsapp', 'prenom'];
export const sansCoordonnees = s => {
  if (!s) return s;
  try { const d = JSON.parse(s); if (!d || typeof d !== 'object') return null; CHAMPS_PRIVES.forEach(k => delete d[k]); return JSON.stringify(d); } catch (e) { return null; }
};

/* ----- Ce que fait le consultant ----- */
export const actionConsultant = async ({env, me, b, prevenir}) => {
  const DB = env.DB, t = now(), qui = `${me.prenom || ''} (Consultant)`;
  const ok = () => json({ok: true}), non = (e, s = 400) => json({erreur: e}, s);
  const genre = String(b.genre || ''), op = String(b.op || 'enregistrer');

  if (genre === 'charte') {
    if (await DB.prepare("SELECT 1 FROM consultants WHERE compte_id = ? AND genre = 'charte'").bind(me.id).first()) return ok();
    await ajoute(DB, me.id, 'charte', 'acceptee', 'consultant', {});
    await logJ(env, qui, 'Règles de confidentialité acceptées');
    return ok();
  }
  if (genre === 'msg' && op === 'lu') {
    await DB.prepare("UPDATE consultants SET statut = 'lu' WHERE compte_id = ? AND genre = 'msg' AND par = 'fondateur' AND statut = 'nouveau'").bind(me.id).run();
    return ok();
  }
  if (!NETTOIE[genre]) return non('action');
  const x = b.id ? await un(DB, b.id, me.id) : null;
  if (b.id && (!x || x.genre !== genre)) return non('introuvable', 404);

  // Les étapes d'une mission confiée : commencer, cocher un livrable, remettre le travail
  if (genre === 'mission' && x && op !== 'enregistrer' && op !== 'supprimer') {
    const d = x.donnees;
    if (!['a_faire', 'en_cours', 'a_reprendre'].includes(x.statut)) return non('introuvable', 404);
    if (op === 'commencer') { await ecrit(DB, x, 'en_cours', d); return ok(); }
    if (op === 'livrables') {
      d.faits = (Array.isArray(b.faits) ? b.faits : []).map(n => entier(n, 0, 200)).filter(n => n != null).slice(0, 200);
      await ecrit(DB, x, x.statut === 'a_faire' ? 'en_cours' : x.statut, d); return ok();
    }
    if (op === 'remettre') {
      const rapport = cleanLong(b.rapport, 8000); if (rapport.length < 10) return non('texte');
      if (b.lien && !url(b.lien)) return non('lien');
      Object.assign(d, {rapport, lien: url(b.lien), remis_le: t});
      await ecrit(DB, x, 'remise', d);
      await logJ(env, qui, 'Mission remise', d.titre);
      await prevenir(`Mission remise : ${d.titre}`, `${me.prenom} a remis son travail pour la mission « ${d.titre} ».\n\n${rapport.slice(0, 1500)}`);
      return ok();
    }
    return non('action');
  }

  if (op === 'supprimer') {
    // Le consultant retire ce qu'il a écrit lui-même, tant que le fondateur ne s'est pas prononcé
    const libre = x && x.par === 'consultant' && {mission: ['proposee'], reco: ['envoyee'], temps: ['note'], rdv: ['propose', 'confirme'], doc: ['note']}[genre];
    if (!libre || !libre.includes(x.statut)) return non('acces', 403);
    await efface(DB, x.id); return ok();
  }
  if (genre === 'rdv' && x && op === 'confirmer') {
    if (x.par !== 'fondateur' || x.statut !== 'propose') return non('acces', 403);
    await ecrit(DB, x, 'confirme', x.donnees);
    await prevenir(`Rendez-vous confirmé : ${x.donnees.titre}`, `${me.prenom} confirme le rendez-vous « ${x.donnees.titre} ».`);
    return ok();
  }
  if (op !== 'enregistrer') return non('action');

  if (['reco', 'doc', 'rdv', 'mission'].includes(genre) && b.lien && !url(b.lien)) return non('lien');
  const d = NETTOIE[genre](b); if (!d) return non('champs');
  // Un élément ne peut être rattaché qu'à une mission de la personne
  if (d.mission) { const m = await un(DB, d.mission, me.id); if (!m || m.genre !== 'mission') d.mission = null; }
  if (x) {
    const modifiable = x.par === 'consultant' && {mission: ['proposee'], reco: ['envoyee', 'discussion'], temps: ['note'], rdv: ['propose'], doc: ['note']}[genre];
    if (!modifiable || !modifiable.includes(x.statut)) return non('acces', 403);
    await ecrit(DB, x, genre === 'reco' ? 'envoyee' : x.statut, d); return ok();
  }
  const n = await DB.prepare("SELECT COUNT(*) AS n, SUM(genre = 'msg' AND par = 'consultant' AND statut = 'nouveau') AS msgs FROM consultants WHERE compte_id = ?").bind(me.id).first();
  if (n.n >= MAX_LIGNES) return non('trop', 429);
  await ajoute(DB, me.id, genre, {mission: 'proposee', reco: 'envoyee', temps: 'note', rdv: 'propose', doc: 'note', msg: 'nouveau'}[genre], 'consultant', d);
  if (genre === 'reco') { await logJ(env, qui, 'Recommandation envoyée', d.titre); await prevenir(`Recommandation : ${d.titre}`, `${me.prenom} vous envoie une recommandation.\n\n${d.constat ? d.constat + '\n\n' : ''}${d.proposition}`); }
  if (genre === 'mission') { await logJ(env, qui, 'Mission proposée', d.titre); await prevenir(`Mission proposée : ${d.titre}`, `${me.prenom} vous propose une mission : « ${d.titre} ».\n\n${d.mandat}`); }
  if (genre === 'rdv') await prevenir(`Rendez-vous proposé : ${d.titre}`, `${me.prenom} vous propose un rendez-vous : « ${d.titre} ».`);
  // Un seul e-mail tant que vous n'avez pas lu les messages précédents
  if (genre === 'msg' && !n.msgs) await prevenir('Nouveau message d’un consultant', `${me.prenom} vous écrit :\n\n${d.texte}`);
  return ok();
};

/* ----- Ce que fait le fondateur (depuis /admin, clé déjà vérifiée) ----- */
export const actionFondateur = async ({env, b, compte, ecrire, J}) => {
  const DB = env.DB, t = now(), non = (e, s = 400) => json({erreur: e}, s), ok = () => json({ok: true});
  const genre = String(b.genre || ''), op = String(b.op || 'enregistrer'), msg = cleanLong(b.message, 2000);
  const lienEspace = {fr: {bouton: ['Ouvrir mon espace', `${siteUrl(env)}/espace/#poste`]}, en: {bouton: ['Open my space', `${siteUrl(env)}/espace/#poste`]}};
  const mail = (c, fr, en) => ecrire(c, {sujet: fr[0], titre: fr[1], blocs: [fr[2], msg && {avis: msg}, lienEspace.fr]}, {sujet: en[0], titre: en[1], blocs: [en[2], msg && {avis: msg}, lienEspace.en]});

  const x = b.id ? await un(DB, b.id) : null;
  if (b.id && !x) return non('introuvable', 404);
  const cid = x ? x.compte_id : b.compte_id;
  if (genre === 'msg' && op === 'lu') {
    if (!Number.isInteger(cid)) return non('champs');
    await DB.prepare("UPDATE consultants SET statut = 'lu' WHERE compte_id = ? AND genre = 'msg' AND par = 'consultant' AND statut = 'nouveau'").bind(cid).run();
    return ok();
  }
  const c = Number.isInteger(cid) ? await compte(cid) : null; if (!c) return non('compte-inconnu', 404);
  if (!await DB.prepare("SELECT 1 FROM equipe WHERE compte_id = ? AND poste = 'consultant'").bind(cid).first()) return non('pas-consultant', 403);

  if (op === 'decider') {
    if (!x) return non('introuvable', 404);
    const suite = {
      mission: {accepter: [['proposee'], 'a_faire'], refuser: [['proposee'], 'annulee'], valider: [['remise'], 'validee'], reprendre: [['remise'], 'a_reprendre'], annuler: [['a_faire', 'en_cours', 'a_reprendre'], 'annulee']},
      reco: {accepter: [['envoyee', 'discussion'], 'acceptee'], discuter: [['envoyee'], 'discussion'], refuser: [['envoyee', 'discussion'], 'refusee'], faite: [['acceptee'], 'faite']},
      rdv: {confirmer: [['propose'], 'confirme'], annuler: [['propose', 'confirme'], 'annule']}
    }[x.genre];
    const s = suite && suite[b.decision];
    if (!s || !s[0].includes(x.statut)) return non('introuvable', 404);
    if (x.genre === 'rdv' && b.decision === 'confirmer' && x.par === 'fondateur') return non('acces', 403);
    await DB.prepare('UPDATE consultants SET statut = ?, reponse = COALESCE(?, reponse), decide_le = ?, maj = ? WHERE id = ?').bind(s[1], msg || null, t, t, x.id).run();
    const T = x.donnees.titre;
    const L = {a_faire: ['est acceptée', 'has been accepted'], annulee: ['n’est pas retenue ou s’arrête', 'was not kept or has been stopped'], validee: ['est validée', 'has been approved'], a_reprendre: ['est à compléter', 'needs some more work'],
      acceptee: ['est acceptée', 'has been accepted'], discussion: ['est à discuter', 'is open for discussion'], refusee: ['n’est pas retenue', 'was not kept'], faite: ['est mise en place', 'has been carried out'], confirme: ['est confirmé', 'is confirmed'], annule: ['est annulé', 'is cancelled']}[s[1]];
    const G = {mission: ['Votre mission', 'Your assignment'], reco: ['Votre recommandation', 'Your recommendation'], rdv: ['Le rendez-vous', 'The meeting']}[x.genre];
    await J('Réponse à un consultant', `${T} : ${s[1]}`);
    await mail(c, [`${G[0]} ${L[0]} : ${T}`, 'Une réponse du fondateur', `${G[0]} « ${T} » ${L[0]}.`], [`${G[1]} ${L[1]}: ${T}`, 'A reply from the founder', `${G[1]} "${T}" ${L[1]}.`]);
    return ok();
  }
  if (op === 'supprimer') {
    if (!x || x.par !== 'fondateur' || !['mission', 'rdv', 'doc'].includes(x.genre)) return non('acces', 403);
    // Une mission commencée s'arrête (« annuler ») : le travail déjà noté reste visible
    if (x.genre === 'mission' && x.statut !== 'a_faire') return non('commencee', 409);
    await efface(DB, x.id); await J('Élément retiré (consultant)', x.donnees.titre); return ok();
  }
  if (op !== 'enregistrer' || !['mission', 'rdv', 'doc', 'msg'].includes(genre)) return non('action');
  if (b.lien && !url(b.lien)) return non('lien');
  const d = NETTOIE[genre](b); if (!d) return non('champs');
  if (d.mission) { const m = await un(DB, d.mission, cid); if (!m || m.genre !== 'mission') d.mission = null; }
  if (x) {
    if (x.genre !== genre || genre === 'msg' || ['validee', 'annulee', 'annule'].includes(x.statut)) return non('acces', 403);
    // Le rapport et les livrables cochés par le consultant restent. Si la liste des livrables change, les coches repartent de zéro
    const garde = {...x.donnees, ...d}; if (x.donnees.livrables !== d.livrables) delete garde.faits;
    // Une nouvelle heure est à confirmer par le consultant
    const change = genre === 'rdv' && x.donnees.debut !== d.debut;
    await ecrit(DB, x, change ? 'propose' : x.statut, garde);
    if (change) await DB.prepare("UPDATE consultants SET par = 'fondateur' WHERE id = ?").bind(x.id).run();
    return ok();
  }
  const nonLus = genre === 'msg' && await DB.prepare("SELECT 1 FROM consultants WHERE compte_id = ? AND genre = 'msg' AND par = 'fondateur' AND statut = 'nouveau'").bind(cid).first();
  await ajoute(DB, cid, genre, {mission: 'a_faire', rdv: 'propose', doc: 'note', msg: 'nouveau'}[genre], 'fondateur', d);
  if (genre === 'mission') { await J('Mission confiée', `${d.titre} · ${c.prenom} ${c.nom || ''}`); await mail(c, [`Nouvelle mission : ${d.titre}`, 'Une mission vous est confiée', `Le fondateur vous confie la mission « ${d.titre} ». Le mandat, les livrables et les dates sont dans votre espace.`], [`New assignment: ${d.titre}`, 'You have a new assignment', `The founder entrusts you with the assignment "${d.titre}". The terms, deliverables and dates are in your space.`]); }
  if (genre === 'rdv') await mail(c, [`Rendez-vous proposé : ${d.titre}`, 'Un rendez-vous vous est proposé', `Le fondateur vous propose le rendez-vous « ${d.titre} ». Votre espace l’affiche à votre heure locale : confirmez-le ou proposez un autre moment.`], [`Meeting proposed: ${d.titre}`, 'A meeting is proposed', `The founder proposes the meeting "${d.titre}". Your space shows it in your local time: confirm it or suggest another time.`]);
  if (genre === 'msg' && !nonLus) await mail(c, ['Nouveau message du fondateur', 'Un message vous attend', 'Le fondateur vous a écrit. Lisez son message et répondez depuis votre espace.'], ['New message from the founder', 'A message is waiting for you', 'The founder wrote to you. Read the message and reply from your space.']);
  return ok();
};
