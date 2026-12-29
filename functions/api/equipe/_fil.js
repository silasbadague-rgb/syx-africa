// La vie de l'équipe : discussions (équipe et ambassadeurs), calendrier, documents partagés, annuaire et engagement de confidentialité.
//   fil           publications ; compte_id vide = le fondateur      fil_reponses   réponses à une publication ou à un élément du bureau
//   fil_membres   réglages d'une personne dans un groupe : invitée, retirée, animatrice, dernière lecture
//   equipe_commun événements et documents                            equipe_fiches  annuaire et engagement accepté
// Le même code sert au membre (/api/equipe/fil) et au fondateur (/api/admin/action, quoi: 'fil') : `moi` dit qui agit.
// Ce fichier n'exporte aucun gestionnaire de requête : il ne crée donc aucune adresse.

import {json, now, clean, cleanLong, lienSur, logJ, siteUrl, tachesDe, POSTES, sendMail, limite, JOUR, salut, nomComplet} from '../_base.js';
import {lettre} from '../_mail.js';
import {fichiersDe, aJoindre, joindre, effaceFichiers, debutFichier} from './_fichiers.js';

export const GROUPES = ['equipe', 'ambassadeurs'];
// Réactions : une seule par personne sur chaque publication ou réponse (une réponse est notée avec son numéro en négatif). 0 = le fondateur
export const REACTIONS = ['merci', 'pouce', 'rire', 'bravo', 'feu', 'oh', 'triste', 'prie'];
// Les huit premières ont un nom ; toute autre réaction est l'emoji lui-même, et rien d'autre qu'un emoji
const estReaction = v => typeof v === 'string' && (REACTIONS.includes(v) || (v.length <= 16 && /^\p{Extended_Pictographic}[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f]*$/u.test(v)));
const GENRES = ['message', 'annonce', 'souci', 'idee'], PAR_PAGE = 15, MAX_MAILS = 40;
export const FONDATEUR = {id: null, fondateur: true};
const jour = v => { const s = String(v || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s)) ? s : null; };
const parmi = (v, L) => L.includes(v) ? v : L[0];
const lire = x => { let d = {}; try { d = JSON.parse(x.donnees || '{}'); } catch (e) {} return {...x, donnees: d}; };
const deLEquipe = eq => !!eq && !!(POSTES[eq.poste] || tachesDe(eq).length);

/* Qui entre dans un groupe : l'équipe d'un côté, les ambassadeurs acceptés et leur coordinateur de l'autre.
   Le fondateur peut inviter quelqu'un en plus, ou retirer quelqu'un. */
const entre = (g, eq, amb, m) => { if (m && m.acces === 'bloque') return null; const base = g === 'equipe' ? deLEquipe(eq) : amb === 'accepte' || (!!eq && tachesDe(eq).includes('ambassadeurs')); return base || (m && m.acces === 'invite') ? {anime: !!(m && m.anime), vu_le: (m && m.vu_le) || 0} : null; };
export const groupesDe = async (DB, id) => {
  const [e, a, m] = await DB.batch([DB.prepare('SELECT * FROM equipe WHERE compte_id = ?').bind(id), DB.prepare('SELECT statut FROM ambassadeurs WHERE compte_id = ?').bind(id), DB.prepare('SELECT * FROM fil_membres WHERE compte_id = ?').bind(id)]);
  const out = {}; GROUPES.forEach(g => { const x = entre(g, e.results[0], (a.results[0] || {}).statut, m.results.find(z => z.groupe === g)); if (x) out[g] = x; });
  return {groupes: out, equipe: deLEquipe(e.results[0]), coord: !!out.ambassadeurs && !!e.results[0] && tachesDe(e.results[0]).includes('ambassadeurs')};
};

/* ----- Réglages du fondateur : qui peut écrire à qui, et joindre des documents ----- */
const REGL = {mp_equipe: true, mp_ambassadeurs: false, docs_equipe: true, docs_ambassadeurs: false};
const reglagesFil = async DB => { const r = await DB.prepare("SELECT valeur FROM reglages WHERE cle = 'fil_reglages'").first(); try { return {...REGL, ...JSON.parse(r.valeur)}; } catch (e) { return {...REGL}; } };
/* Deux personnes peuvent s'écrire : deux membres de l'équipe, un ambassadeur et son coordinateur, deux ambassadeurs si le fondateur le permet */
const seParlent = (A, B, R) => (A.groupes.equipe && B.groupes.equipe && R.mp_equipe) || (A.groupes.ambassadeurs && B.groupes.ambassadeurs && (A.coord || B.coord || R.mp_ambassadeurs));
const paire = (a, b) => Math.min(a, b) + ':' + Math.max(a, b);
export const nonLus = async (DB, id) => (await DB.prepare('SELECT COUNT(*) AS n FROM courrier WHERE a = ? AND lu_le IS NULL').bind(id).first()).n;
/* E-mail à un membre, dans sa langue */
const mailA = (env, c, fr, en) => { const e = c.langue === 'en', x = e ? en : fr, m = lettre(env, {...x, en: e, salut: salut(nomComplet(c), e, c.civilite), blocs: x.blocs.filter(Boolean)}); return sendMail(env, c.email, x.sujet, m.text, m.html); };
/* Un élément du bureau dont on peut parler avec le fondateur : jamais une note, un brouillon ni une tâche personnelle */
const bureauPartage = async (DB, moi, droits, id) => { const x = Number.isInteger(id) ? await DB.prepare('SELECT * FROM bureau WHERE id = ?').bind(id).first() : null; return x && (x.par === 'fondateur' || x.genre === 'objectif' || (['rapport', 'cahier'].includes(x.genre) && x.statut !== 'brouillon')) && (moi.fondateur || (droits.equipe && x.compte_id === moi.id)) ? x : null; };
/* Qui peut lire un document : les mêmes personnes que la publication, la réponse ou le message auquel il est joint */
export const peutLire = async (DB, moi, droits, f) => {
  const F = !!moi.fondateur, id = F ? 0 : moi.id; if (f.cible === 'attente') return f.compte_id === id;
  const post = async n => { const p = await DB.prepare('SELECT groupe FROM fil WHERE id = ?').bind(n).first(); return !!p && (F || !!droits.groupes[p.groupe]); };
  if (f.cible === 'fil') return post(f.cible_id);
  if (f.cible === 'rep') { const r = await DB.prepare('SELECT cible, cible_id FROM fil_reponses WHERE id = ?').bind(f.cible_id).first(); return !!r && (r.cible === 'fil' ? post(r.cible_id) : !!await bureauPartage(DB, moi, droits, r.cible_id)); }
  // Un message privé : ses deux personnes, et le fondateur seulement si l'une d'elles le lui a signalé
  if (f.cible === 'commun') return F || !!droits.equipe; // « Annuaire et documents » : toute l'équipe
  if (f.cible === 'courrier') { const m = await DB.prepare('SELECT de, a, signale FROM courrier WHERE id = ?').bind(f.cible_id).first(); return !!m && (m.de === id || m.a === id || (F && !!m.signale)); }
  return false;
};
/* Pour le menu : les groupes de la personne et ce qui est nouveau depuis sa dernière lecture */
export const resumeFil = async (DB, id) => {
  const {groupes} = await groupesDe(DB, id), L = [];
  for (const [cle, x] of Object.entries(groupes)) L.push({cle, anime: x.anime, nouveaux: (await DB.prepare('SELECT COUNT(*) AS n FROM fil WHERE groupe = ? AND cree_le > ? AND (compte_id IS NULL OR compte_id != ?)').bind(cle, x.vu_le, id).first()).n});
  return L;
};

// Entre ambassadeurs, le prénom et l'initiale suffisent ; dans l'équipe, le nom complet et la fonction
const auteur = (x, g) => x.compte_id == null ? {nom: 'Silas Badagué Yingmon', role: 'fondateur', ph: x.phf || null} : {ph: x.ph || null, nom: g === 'ambassadeurs' ? [x.prenom, x.nom ? x.nom[0] + '.' : ''].filter(Boolean).join(' ') : [x.prenom, x.nom].filter(Boolean).join(' '), role: POSTES[x.poste] ? x.poste : null};

/* ----- Engagement de confidentialité : le texte de départ, que le fondateur peut changer ----- */
const ENGAGEMENTS = {equipe: {
  fr: 'En rejoignant l’équipe SYX Africa, je m’engage à :\n- garder pour moi les informations personnelles des membres, des candidats et des partenaires ;\n- ne partager aucun document de travail en dehors de l’équipe sans l’accord du fondateur ;\n- ne jamais demander d’argent à une personne au nom de SYX Africa ;\n- vérifier chaque information à sa source avant de la proposer ;\n- ne donner mon mot de passe à personne ;\n- dire tout de suite au fondateur si je remarque une erreur ou un accès anormal ;\n- respecter chaque personne, dans l’équipe et en dehors.\n\nCes engagements sur la confidentialité continuent après mon départ de l’équipe.',
  en: 'By joining the SYX Africa team, I commit to:\n- keep the personal information of members, applicants and partners to myself;\n- share no working document outside the team without the founder’s agreement;\n- never ask anyone for money in the name of SYX Africa;\n- check every piece of information at its source before proposing it;\n- never give my password to anyone;\n- tell the founder at once if I notice a mistake or unusual access;\n- respect everyone, inside and outside the team.\n\nThese confidentiality commitments continue after I leave the team.'
}, consultants: {
  fr: 'En tant que consultant de SYX Africa :\n- ce que je vois ici reste entre le fondateur et moi ;\n- je conseille, et le fondateur décide et publie ;\n- je signale tout lien personnel avec une organisation dont je parle ;\n- je cite mes sources.',
  en: 'As a SYX Africa consultant:\n- what I see here stays between the founder and me;\n- I advise, and the founder decides and publishes;\n- I mention any personal link with an organisation I write about;\n- I cite my sources.'
}, ambassadeurs: {
  fr: 'En tant qu’ambassadeur de SYX Africa, je m’engage à :\n- me présenter avec mon vrai nom et ma communauté ;\n- ne jamais demander d’argent, ni promettre une bourse, un visa ou un emploi ;\n- ne partager que des informations vérifiées sur leur source officielle ;\n- protéger les noms, les numéros et les adresses que l’on me confie ;\n- rester poli et respectueux dans les discussions ;\n- signaler au fondateur toute arnaque ou tout comportement gênant.',
  en: 'As a SYX Africa ambassador, I commit to:\n- introduce myself with my real name and community;\n- never ask for money, nor promise a scholarship, a visa or a job;\n- only share information checked at its official source;\n- protect the names, numbers and addresses people give me;\n- stay polite and respectful in the discussions;\n- report any scam or upsetting behaviour to the founder.'
}};
const engagement = async (DB, quoi) => { const r = await DB.prepare('SELECT valeur FROM reglages WHERE cle = ?').bind('engagement_' + quoi).first(); try { const v = JSON.parse(r.valeur); if (v.fr) return v; } catch (e) {} return {v: 1, ...ENGAGEMENTS[quoi]}; };
/* Les textes qui concernent la personne, avec la date où elle a accepté la version actuelle */
const mesEngagements = async (DB, id, quels) => { const L = [], A = (await DB.prepare('SELECT quoi, v, le FROM engagements WHERE compte_id = ?').bind(id).all()).results;
  for (const quoi of quels) { const E = await engagement(DB, quoi), a = A.find(z => z.quoi === quoi && z.v === E.v); L.push({quoi, ...E, accepte_le: a ? a.le : null}); } return L; };

const participants = async (DB, g) => (await DB.prepare(`SELECT c.id, c.prenom, c.nom, c.email, c.langue, c.civilite, c.pays, c.derniere_visite, e.poste, e.taches, e.compte_id AS eq, a.statut AS amb, m.acces, m.anime, m.vu_le, (SELECT jeton FROM photos WHERE compte_id = c.id) AS ph
  FROM comptes c LEFT JOIN equipe e ON e.compte_id = c.id LEFT JOIN ambassadeurs a ON a.compte_id = c.id LEFT JOIN fil_membres m ON m.compte_id = c.id AND m.groupe = ?1
  WHERE e.compte_id IS NOT NULL OR a.statut = 'accepte' OR m.compte_id IS NOT NULL ORDER BY c.prenom LIMIT 3000`).bind(g).all()).results
  .map(x => ({...x, dedans: entre(g, x.eq ? x : null, x.amb, x)})).filter(x => x.dedans || x.acces === 'bloque');

/* ----- Tout ce qui se lit et s'écrit -----
   moi : {id, prenom, …} pour un membre, FONDATEUR pour le fondateur. droits : ce que rend groupesDe. */
export const actionFil = async ({env, moi, droits, b, prevenir}) => {
  const DB = env.DB, t = now(), F = !!moi.fondateur, op = String(b.op || ''), non = (e, s = 400) => json({erreur: e}, s), ok = (r = {}) => json({ok: true, ...r});
  const G = g => F ? {anime: true} : droits.groupes[g] || null, equipe = F || droits.equipe, animeEquipe = F || !!(droits.groupes.equipe && droits.groupes.equipe.anime);
  // Pour qui la personne peut ajouter une date au calendrier
  const datesPour = () => F ? ['equipe', 'ambassadeurs', 'tous'] : [...(droits.equipe ? ['equipe'] : []), ...(droits.groupes.ambassadeurs && (droits.coord || droits.groupes.ambassadeurs.anime) ? ['ambassadeurs'] : [])];
  // Les textes à accepter selon la place de la personne
  const quels = () => [...(droits.equipe ? ['equipe'] : []), ...(droits.consultant ? ['consultants'] : []), ...(droits.groupes.ambassadeurs && !droits.equipe ? ['ambassadeurs'] : [])];
  const PHF = "(SELECT jeton FROM photos WHERE compte_id = 0) AS phf", PH = c => `(SELECT jeton FROM photos WHERE compte_id = ${c}) AS ph, ${PHF}`;
  const qui = F ? 'Fondateur' : moi.prenom || 'Membre', J = (a, d) => logJ(env, qui, a, d);
  const post = async id => { const p = Number.isInteger(id) ? await DB.prepare('SELECT * FROM fil WHERE id = ?').bind(id).first() : null; return p && G(p.groupe) ? p : null; };
  const moiId = F ? 0 : moi.id;
  /* {numéro: {t: {rire: 3}, m: 'rire'}} : le total de chaque réaction, et celle de la personne */
  const reactions = async ids => { const out = {}; if (!ids.length) return out;
    (await DB.prepare(`SELECT fil_id, quoi, COUNT(*) AS n, MAX(compte_id = ?) AS mienne FROM fil_marques WHERE quoi != 'lu' AND fil_id IN (${ids.map(Number).join(',')}) GROUP BY fil_id, quoi`).bind(moiId).all()).results.forEach(z => { const x = out[z.fil_id] = out[z.fil_id] || {t: {}, m: ''}; x.t[z.quoi] = z.n; if (z.mienne) x.m = z.quoi; }); return out; };
  const duBureau = id => bureauPartage(DB, moi, droits, id);
  const aMoi = x => F ? x.compte_id == null : x.compte_id === moi.id;

  switch (op) {
    /* Lire un groupe, page par page */
    case 'lister': {
      const g = String(b.groupe || ''); if (!GROUPES.includes(g) || !G(g)) return non('acces', 403);
      const v = String(b.vue || ''), avant = Number.isInteger(b.avant) ? b.avant : null;
      const ou = ['p.groupe = ?2', v === 'soucis' ? "p.genre = 'souci' AND p.statut = 'ouvert'" : v === 'signales' && G(g).anime ? 'p.signale = 1' : GENRES.includes(v) ? `p.genre = '${v}'` : '1'];
      if (avant) ou.push(`p.epingle = 0 AND p.id < ${avant}`);
      const L = (await DB.prepare(`SELECT p.*, c.prenom, c.nom, e.poste, ${PH('p.compte_id')},
          (SELECT COUNT(*) FROM fil_reponses r WHERE r.cible = 'fil' AND r.cible_id = p.id) AS reponses,
          (SELECT COUNT(*) FROM fil_marques k WHERE k.fil_id = p.id AND k.quoi = 'lu') AS lus,
          EXISTS (SELECT 1 FROM fil_marques k WHERE k.fil_id = p.id AND k.quoi = 'lu' AND k.compte_id = ?1) AS lu
        FROM fil p LEFT JOIN comptes c ON c.id = p.compte_id LEFT JOIN equipe e ON e.compte_id = p.compte_id
        WHERE ${ou.join(' AND ')} ORDER BY p.epingle DESC, p.id DESC LIMIT ${PAR_PAGE + 1}`).bind(moiId, g).all()).results;
      const suite = L.length > PAR_PAGE; if (suite) L.pop();
      if (!avant && !v) { if (F) await DB.prepare("INSERT INTO reglages (cle, valeur) VALUES (?1, ?2) ON CONFLICT (cle) DO UPDATE SET valeur = ?2").bind('fil_vu_' + g, String(t)).run(); else await DB.prepare("INSERT INTO fil_membres (groupe, compte_id, acces, anime, vu_le) VALUES (?1, ?2, '', 0, ?3) ON CONFLICT (groupe, compte_id) DO UPDATE SET vu_le = ?3").bind(g, moi.id, t).run(); }
      const nb = await DB.prepare("SELECT SUM(genre = 'souci' AND statut = 'ouvert') AS soucis, SUM(signale) AS signales FROM fil WHERE groupe = ?").bind(g).first();
      const RX = await reactions(L.map(p => p.id)), FI = await fichiersDe(DB, 'fil', L.map(p => p.id)), R = await reglagesFil(DB);
      return ok({suite: suite ? L[L.length - 1].id : null, soucis: nb.soucis || 0, signales: G(g).anime ? nb.signales || 0 : 0, anime: G(g).anime, docs: F || R['docs_' + g],
        posts: L.map(p => ({id: p.id, genre: p.genre, statut: p.statut, epingle: !!p.epingle, ferme: !!p.ferme, titre: p.titre, texte: p.texte, cree_le: p.cree_le, modifie: p.maj > p.cree_le, reponses: p.reponses, rx: RX[p.id] || {t: {}, m: ''}, fichiers: FI[p.id] || [], lus: G(g).anime ? p.lus : undefined, lu: !!p.lu, moi: aMoi(p), signale: G(g).anime && !!p.signale, auteur: auteur(p, g)}))});
    }
    /* Écrire ou corriger sa publication */
    case 'publier': {
      const x = b.id ? await post(b.id) : null; if (b.id && (!x || !aMoi(x))) return non('introuvable', 404);
      const g = x ? x.groupe : String(b.groupe || ''); if (!GROUPES.includes(g) || !G(g)) return non('acces', 403);
      const genre = parmi(b.genre, GENRES), titre = clean(b.titre, 160), texte = cleanLong(b.texte, 6000);
      if (genre === 'annonce' && !G(g).anime) return non('acces', 403);
      const docs = x ? [] : await aJoindre(DB, moiId, b.fichiers); if (!docs) return non('fichiers');
      if (docs.length && !F && !(await reglagesFil(DB))['docs_' + g]) return non('acces', 403);
      if ((!texte && !docs.length && !(x && genre === 'message')) || (genre !== 'message' && !titre)) return non('champs');
      if (x) { await DB.prepare("UPDATE fil SET genre = ?, titre = ?, texte = ?, maj = ? WHERE id = ?").bind(genre, titre || null, texte, t, x.id).run(); return ok({id: x.id}); }
      if (!F && await limite(env, 'fil-post', String(moi.id), 30, JOUR)) return non('trop', 429);
      const r = await DB.prepare("INSERT INTO fil (groupe, compte_id, genre, statut, titre, texte, epingle, ferme, signale, cree_le, maj) VALUES (?, ?, ?, 'ouvert', ?, ?, ?, 0, 0, ?, ?) RETURNING id").bind(g, moi.id, genre, titre || null, texte, G(g).anime && b.epingle === true ? 1 : 0, t, t).first();
      await joindre(DB, docs, 'fil', r.id);
      if (genre === 'annonce') await J('Annonce publiée', `${titre} (${g === 'equipe' ? 'équipe' : 'ambassadeurs'})`);
      // Un souci signalé dans l'équipe arrive tout de suite au fondateur
      if (!F && genre === 'souci' && g === 'equipe') await prevenir(`Un souci signalé : ${titre}`, `${moi.prenom} signale un souci dans le fil de l'équipe : « ${titre} ».\n\n${texte.slice(0, 600)}`, 'discussions');
      let envois = 0;
      if (F && genre === 'annonce' && g === 'equipe' && b.email === true) {
        const L = (await participants(DB, g)).filter(z => z.dedans).slice(0, MAX_MAILS), lien = `${siteUrl(env)}/espace/#discussions`;
        envois = (await Promise.all(L.map(c => mailA(env, c, {sujet: titre, titre: 'Une annonce du fondateur', blocs: [texte, {bouton: ['Ouvrir les discussions', lien]}]}, {sujet: titre, titre: 'An announcement from the founder', blocs: [texte, {bouton: ['Open the discussions', lien]}]}).catch(() => false)))).filter(Boolean).length;
      }
      return ok({id: r.id, envois});
    }
    case 'supprimer': {
      const x = await post(b.id); if (!x) return non('introuvable', 404);
      // L'animateur peut retirer la publication d'un membre, jamais celle du fondateur
      if (!aMoi(x) && !(G(x.groupe).anime && (F || x.compte_id != null))) return non('acces', 403);
      await DB.batch([...effaceFichiers(DB, "(cible = 'fil' AND cible_id = ?1) OR (cible = 'rep' AND cible_id IN (SELECT id FROM fil_reponses WHERE cible = 'fil' AND cible_id = ?1))", x.id), DB.prepare("DELETE FROM fil_marques WHERE fil_id IN (SELECT -id FROM fil_reponses WHERE cible = 'fil' AND cible_id = ?)").bind(x.id), DB.prepare("DELETE FROM fil_reponses WHERE cible = 'fil' AND cible_id = ?").bind(x.id), DB.prepare('DELETE FROM fil_marques WHERE fil_id = ?').bind(x.id), DB.prepare('DELETE FROM fil WHERE id = ?').bind(x.id)]);
      if (!aMoi(x)) await J('Publication retirée', x.titre || x.texte.slice(0, 80)); return ok();
    }
    /* Réagir par un emoji : le même emoji une deuxième fois retire la réaction, un autre la remplace */
    case 'reagir': {
      let cle = null;
      if (b.reponse) { const r = Number.isInteger(b.reponse) ? await DB.prepare('SELECT * FROM fil_reponses WHERE id = ?').bind(b.reponse).first() : null; if (r && (r.cible === 'fil' ? await post(r.cible_id) : await duBureau(r.cible_id))) cle = -r.id; }
      else { const x = await post(b.id); if (x) cle = x.id; }
      if (!cle) return non('introuvable', 404); if (b.champ && !estReaction(b.champ)) return non('champs');
      await DB.batch([DB.prepare("DELETE FROM fil_marques WHERE fil_id = ? AND compte_id = ? AND quoi != 'lu'").bind(cle, moiId), ...(b.champ ? [DB.prepare('INSERT OR IGNORE INTO fil_marques (fil_id, compte_id, quoi, cree_le) VALUES (?, ?, ?, ?)').bind(cle, moiId, b.champ, t)] : [])]);
      return ok({rx: (await reactions([cle]))[cle] || {t: {}, m: ''}});
    }
    /* J'ai lu, signaler ; épingler, fermer les réponses, souci réglé */
    case 'marque': {
      const x = await post(b.id); if (!x || F || b.champ !== 'lu') return non('introuvable', 404);
      await DB.prepare('INSERT OR IGNORE INTO fil_marques (fil_id, compte_id, quoi, cree_le) VALUES (?, ?, ?, ?)').bind(x.id, moi.id, 'lu', t).run();
      return ok();
    }
    case 'signaler': {
      const x = await post(b.id); if (!x || F || x.compte_id == null) return non('introuvable', 404);
      if (!x.signale) { await DB.prepare('UPDATE fil SET signale = 1 WHERE id = ?').bind(x.id).run(); await J('Publication signalée', x.titre || x.texte.slice(0, 80)); await prevenir('Une publication est signalée', `${moi.prenom} vous signale une publication (${x.groupe === 'equipe' ? 'équipe' : 'ambassadeurs'}) :\n\n${(x.titre ? x.titre + '\n' : '') + x.texte.slice(0, 600)}`, 'discussions'); }
      return ok();
    }
    case 'etat': {
      const x = await post(b.id); if (!x) return non('introuvable', 404); const A = G(x.groupe).anime;
      if (b.champ === 'statut') { if (x.genre !== 'souci' || !(A || aMoi(x))) return non('acces', 403); await DB.prepare('UPDATE fil SET statut = ? WHERE id = ?').bind(b.oui === true ? 'regle' : 'ouvert', x.id).run(); return ok(); }
      if (!A || !['epingle', 'ferme', 'signale'].includes(b.champ) || (b.champ === 'signale' && b.oui === true)) return non('acces', 403);
      await DB.prepare(`UPDATE fil SET ${b.champ} = ? WHERE id = ?`).bind(b.oui === true ? 1 : 0, x.id).run(); return ok();
    }
    case 'lecteurs': {
      const x = await post(b.id); if (!x || !G(x.groupe).anime) return non('acces', 403);
      const lu = new Set((await DB.prepare("SELECT compte_id FROM fil_marques WHERE fil_id = ? AND quoi = 'lu'").bind(x.id).all()).results.map(z => z.compte_id));
      const P = (await participants(DB, x.groupe)).filter(z => z.dedans && z.id !== x.compte_id), nom = z => auteur({...z, compte_id: z.id}, x.groupe).nom;
      return ok({lu: P.filter(z => lu.has(z.id)).map(nom), pas_lu: P.filter(z => !lu.has(z.id)).map(nom)});
    }
    /* Réponses : sous une publication, ou sous une tâche, un rapport, un cahier ou un objectif partagé avec le fondateur */
    case 'reponses': case 'repondre': case 'effacer_reponse': {
      const c = b.cible === 'bureau' ? 'bureau' : 'fil', id = b.id; let x, g = null;
      if (c === 'fil') { x = await post(id); if (!x) return non('introuvable', 404); g = x.groupe; }
      else {
        x = await duBureau(id); if (!x) return non('introuvable', 404);
      }
      if (op === 'effacer_reponse') {
        const r = Number.isInteger(b.reponse) ? await DB.prepare('SELECT * FROM fil_reponses WHERE id = ? AND cible = ? AND cible_id = ?').bind(b.reponse, c, x.id).first() : null;
        if (!r) return non('introuvable', 404); if (!aMoi(r) && !(c === 'fil' && G(g).anime && (F || r.compte_id != null))) return non('acces', 403);
        await DB.batch([...effaceFichiers(DB, "cible = 'rep' AND cible_id = ?", r.id), DB.prepare('DELETE FROM fil_marques WHERE fil_id = ?').bind(-r.id), DB.prepare('DELETE FROM fil_reponses WHERE id = ?').bind(r.id)]);
      }
      if (op === 'repondre') {
        const texte = cleanLong(b.texte, 3000), docs = await aJoindre(DB, moiId, b.fichiers); if (!docs) return non('fichiers'); if (!texte && !docs.length) return non('champs');
        if (docs.length && !F && c === 'fil' && !(await reglagesFil(DB))['docs_' + g]) return non('acces', 403);
        if (c === 'fil' && x.ferme && !G(g).anime) return non('ferme', 403);
        if (!F && await limite(env, 'fil-rep', String(moi.id), 200, JOUR)) return non('trop', 429);
        const nr = await DB.prepare('INSERT INTO fil_reponses (cible, cible_id, compte_id, texte, cree_le) VALUES (?, ?, ?, ?, ?) RETURNING id').bind(c, x.id, moi.id, texte, t).first(); await joindre(DB, docs, 'rep', nr.id);
        if (c === 'bureau') {
          const T = lire(x).donnees.titre, h = {tache: 'taches', rapport: 'rapports', cahier: 'cahier', objectif: 'objectifs'}[x.genre];
          if (!F) await prevenir(`Commentaire : ${T}`, `${moi.prenom} écrit à propos de « ${T} » :\n\n${texte || 'Un document est joint.'}`, 'bureau');
          else { const m = await DB.prepare('SELECT * FROM comptes WHERE id = ?').bind(x.compte_id).first(), u = `${siteUrl(env)}/espace/#${h}`; if (m) await mailA(env, m, {sujet: `Commentaire du fondateur : ${T}`, titre: 'Un commentaire du fondateur', blocs: [`À propos de « ${T} » :`, {avis: texte || 'Un document est joint.'}, {bouton: ['Ouvrir mon espace', u]}]}, {sujet: `Comment from the founder: ${T}`, titre: 'A comment from the founder', blocs: [`About "${T}":`, {avis: texte || 'A document is attached.'}, {bouton: ['Open my space', u]}]}); }
        }
      }
      const R = (await DB.prepare(`SELECT r.*, c.prenom, c.nom, e.poste, ${PH('r.compte_id')} FROM fil_reponses r LEFT JOIN comptes c ON c.id = r.compte_id LEFT JOIN equipe e ON e.compte_id = r.compte_id WHERE r.cible = ? AND r.cible_id = ? ORDER BY r.id LIMIT 500`).bind(c, x.id).all()).results, RX = await reactions(R.map(r => -r.id)), FI = await fichiersDe(DB, 'rep', R.map(r => r.id));
      return ok({docs: F || c === 'bureau' || (await reglagesFil(DB))['docs_' + g], reponses: R.map(r => ({id: r.id, texte: r.texte, cree_le: r.cree_le, rx: RX[-r.id] || {t: {}, m: ''}, fichiers: FI[r.id] || [], moi: aMoi(r), auteur: auteur(r, g || 'equipe')}))});
    }

    /* ----- La vie de l'équipe : réservée à l'équipe ----- */
    case 'commun': {
      const amb = !F && !!droits.groupes.ambassadeurs, pour = F ? ['equipe', 'ambassadeurs', 'tous'] : [...(droits.equipe ? ['equipe'] : []), ...(amb ? ['ambassadeurs'] : []), 'tous'];
      if (!equipe && !amb) return non('acces', 403);
      const ev = (await DB.prepare(`SELECT k.*, c.prenom, c.nom, e.poste, ${PH('k.compte_id')} FROM equipe_commun k LEFT JOIN comptes c ON c.id = k.compte_id LEFT JOIN equipe e ON e.compte_id = k.compte_id WHERE k.genre = 'evenement' AND json_extract(k.donnees, '$.fin') >= ? ORDER BY json_extract(k.donnees, '$.debut') LIMIT 600`).bind(new Date(t - 62 * JOUR).toISOString().slice(0, 10)).all()).results
        .map(lire).filter(z => pour.includes(z.donnees.pour || 'equipe')).map(z => ({id: z.id, ...z.donnees, pour: z.donnees.pour || 'equipe', auteur: auteur(z, equipe ? 'equipe' : 'ambassadeurs'), moi: aMoi(z)}));
      const engagements = F ? [] : await mesEngagements(DB, moi.id, quels()), dates = datesPour();
      if (!equipe) return ok({anime: false, dates, engagements, evenements: ev, documents: [], membres: []});
      const [dc, fi, eq] = await DB.batch([
        DB.prepare("SELECT * FROM equipe_commun WHERE genre = 'document' ORDER BY maj DESC LIMIT 300"),
        DB.prepare('SELECT * FROM equipe_fiches'),
        DB.prepare('SELECT e.*, c.prenom, c.nom, c.email, c.pays AS cpays, (SELECT jeton FROM photos WHERE compte_id = c.id) AS ph FROM equipe e JOIN comptes c ON c.id = e.compte_id ORDER BY c.prenom')]);
      const FD = await fichiersDe(DB, 'commun', dc.results.map(z => z.id));
      const fiches = Object.fromEntries(fi.results.map(z => [z.compte_id, lire(z).donnees])), mienne = F ? null : fiches[moi.id] || {};
      const dit = F || !!await DB.prepare("SELECT 1 FROM fil WHERE groupe = 'equipe' AND compte_id = ? LIMIT 1").bind(moi.id).first();
      return ok({anime: animeEquipe, a_publie: dit, dates, engagements, fiche: mienne, evenements: ev, documents: dc.results.map(lire).map(z => ({id: z.id, ...z.donnees, maj: z.maj, fichiers: FD[z.id] || []})),
        membres: eq.results.filter(deLEquipe).map(z => { const f = fiches[z.compte_id] || {}; return {id: z.compte_id, ph: z.ph, nom: [z.prenom, z.nom].filter(Boolean).join(' '), poste: POSTES[z.poste] ? z.poste : null, depuis: z.ajoute_le, pays: z.cpays, moi: z.compte_id === moi.id, bio: f.bio, langues: f.langues, savoirs: f.savoirs, whatsapp: f.whatsapp, email: f.montre_email || F ? z.email : null}; })});
    }
    case 'fiche': {
      if (F || !droits.equipe) return non('acces', 403);
      const w = clean(b.whatsapp, 24).replace(/[^\d+ ]/g, ''), d = {bio: cleanLong(b.bio, 600), langues: clean(b.langues, 120), savoirs: clean(b.savoirs, 200), whatsapp: w.replace(/\D/g, '').length >= 8 ? w : '', montre_email: b.montre_email === true};
      await DB.prepare('INSERT INTO equipe_fiches (compte_id, donnees, maj) VALUES (?1, ?2, ?3) ON CONFLICT (compte_id) DO UPDATE SET donnees = ?2, maj = ?3').bind(moi.id, JSON.stringify(d), t).run(); return ok();
    }
    case 'engager': {
      const quoi = String(b.sujet || 'equipe'); if (F || !quels().includes(quoi)) return non('acces', 403);
      const E = await engagement(DB, quoi); if (b.v !== E.v) return non('change', 409);
      const r = await DB.prepare('INSERT OR IGNORE INTO engagements (compte_id, quoi, v, le) VALUES (?, ?, ?, ?)').bind(moi.id, quoi, E.v, t).run();
      if (!r.meta || r.meta.changes) { const N = {equipe: 'de l’équipe', consultants: 'des consultants', ambassadeurs: 'des ambassadeurs'}[quoi]; await J('Engagement accepté', `${moi.prenom} ${moi.nom || ''} · texte ${N}`); await prevenir(`Engagement accepté : ${moi.prenom} ${moi.nom || ''}`.trim(), `${moi.prenom} ${moi.nom || ''} vient d'accepter l'engagement ${N}.`, 'engagements'); }
      return ok({accepte_le: t});
    }
    case 'evenement': {
      const dates = datesPour(); if (!dates.length) return non('acces', 403);
      const x = b.id ? await DB.prepare("SELECT * FROM equipe_commun WHERE id = ? AND genre = 'evenement'").bind(b.id).first() : null; if (b.id && !x) return non('introuvable', 404);
      const deja = x ? lire(x).donnees.pour || 'equipe' : null;
      if (x && !aMoi(x) && !(dates.includes(deja) && (F || (x.compte_id != null && (deja === 'ambassadeurs' || animeEquipe))))) return non('acces', 403);
      if (b.suppr === true) { if (x) await DB.prepare('DELETE FROM equipe_commun WHERE id = ?').bind(x.id).run(); return ok(); }
      const debut = jour(b.debut); let fin = jour(b.fin) || debut; if (fin < debut) fin = debut;
      const type = parmi(b.type, ['reunion', 'echeance', 'absence', 'autre']), d = {type, pour: type === 'absence' ? 'equipe' : dates.includes(b.pour) ? b.pour : deja && dates.includes(deja) ? deja : dates[0], titre: type === 'absence' ? '' : clean(b.titre, 160), debut, fin, heure: type !== 'absence' && Number.isFinite(b.heure) && b.heure > 0 ? Math.round(b.heure) : null, lieu: type === 'absence' ? '' : clean(b.lieu, 160), lien: type === 'absence' ? '' : lienSur(clean(b.lien, 600)), detail: type === 'absence' ? '' : cleanLong(b.detail, 2000)};
      if (type === 'absence' && !equipe) return non('acces', 403);
      if (!debut || (type !== 'absence' && !d.titre)) return non('champs');
      if (x) await DB.prepare('UPDATE equipe_commun SET donnees = ?, maj = ? WHERE id = ?').bind(JSON.stringify(d), t, x.id).run();
      else { if (!F && await limite(env, 'fil-ev', String(moi.id), 40, JOUR)) return non('trop', 429); await DB.prepare("INSERT INTO equipe_commun (genre, compte_id, donnees, cree_le, maj) VALUES ('evenement', ?, ?, ?, ?)").bind(moi.id, JSON.stringify(d), t, t).run(); }
      return ok();
    }
    case 'document': {
      if (!animeEquipe) return non('acces', 403);
      const x = b.id ? await DB.prepare("SELECT * FROM equipe_commun WHERE id = ? AND genre = 'document'").bind(b.id).first() : null; if (b.id && !x) return non('introuvable', 404);
      if (b.suppr === true) { if (x) await DB.batch([...effaceFichiers(DB, "cible = 'commun' AND cible_id = ?", x.id), DB.prepare('DELETE FROM equipe_commun WHERE id = ?').bind(x.id)]); return ok(); }
      const lien = lienSur(clean(b.lien, 600)), d = {titre: clean(b.titre, 160), rayon: parmi(b.rayon, ['guide', 'modele', 'image', 'autre']), detail: cleanLong(b.detail, 400), texte: cleanLong(b.texte, 20000), lien: lien.startsWith('#') ? '' : lien};
      const docs = await aJoindre(DB, moi.id, b.fichiers); if (!docs) return non('fichiers');
      const oter = (Array.isArray(b.oter) ? b.oter : []).filter(Number.isInteger), restent = x ? ((await fichiersDe(DB, 'commun', [x.id]))[x.id] || []).filter(f => !oter.includes(f.id)).length : 0;
      if (!d.titre || (!d.lien && !d.texte && !docs.length && !restent)) return non('champs');
      if (x) for (const f of oter.slice(0, 20)) await DB.batch(effaceFichiers(DB, "cible = 'commun' AND cible_id = ? AND id = ?", x.id, f));
      if (x) await joindre(DB, docs, 'commun', x.id);
      if (x) await DB.prepare('UPDATE equipe_commun SET donnees = ?, maj = ? WHERE id = ?').bind(JSON.stringify(d), t, x.id).run();
      else { const n = await DB.prepare("INSERT INTO equipe_commun (genre, compte_id, donnees, cree_le, maj) VALUES ('document', ?, ?, ?, ?) RETURNING id").bind(moi.id, JSON.stringify(d), t, t).first(); await joindre(DB, docs, 'commun', n.id); }
      return ok();
    }

    /* ----- Réservé au fondateur : qui participe, qui anime, et le texte de l'engagement ----- */
    case 'participants': { const g = String(b.groupe || ''); if (!F || !GROUPES.includes(g)) return non('acces', 403);
      return ok({participants: (await participants(DB, g)).map(z => ({id: z.id, nom: [z.prenom, z.nom].filter(Boolean).join(' '), email: z.email, poste: POSTES[z.poste] ? z.poste : null, acces: z.acces || '', anime: !!z.anime, vu_le: z.vu_le, ph: z.ph}))}); }
    case 'regler': { const g = String(b.groupe || ''); if (!F || !GROUPES.includes(g)) return non('acces', 403);
      const c = Number.isInteger(b.compte_id) ? await DB.prepare('SELECT * FROM comptes WHERE id = ?').bind(b.compte_id).first() : await DB.prepare('SELECT * FROM comptes WHERE email = ?').bind(clean(b.email, 254).toLowerCase()).first(); if (!c) return non('compte-inconnu', 404);
      const m = await DB.prepare('SELECT * FROM fil_membres WHERE groupe = ? AND compte_id = ?').bind(g, c.id).first() || {acces: '', anime: 0};
      const acces = ['', 'invite', 'bloque'].includes(b.acces) ? b.acces : m.acces || '', anime = acces === 'bloque' ? 0 : typeof b.anime === 'boolean' ? +b.anime : m.anime;
      await DB.prepare('INSERT INTO fil_membres (groupe, compte_id, acces, anime) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (groupe, compte_id) DO UPDATE SET acces = ?3, anime = ?4').bind(g, c.id, acces, anime).run();
      const ou = g === 'equipe' ? 'équipe' : 'ambassadeurs'; await J(acces === 'bloque' ? 'Retiré des discussions' : anime && !m.anime ? 'Animation confiée' : acces === 'invite' && m.acces !== 'invite' ? 'Invité aux discussions' : 'Discussions : réglage modifié', `${c.prenom} ${c.nom || ''} (${ou})`);
      if (acces !== 'bloque' && ((anime && !m.anime) || (acces === 'invite' && m.acces !== 'invite'))) { const u = `${siteUrl(env)}/espace/#discussions`, A = anime && !m.anime;
        await mailA(env, c, {sujet: A ? 'Vous animez un groupe SYX Africa' : 'Bienvenue dans les discussions SYX Africa', titre: A ? 'Un groupe vous est confié' : 'Vous êtes invité', blocs: [A ? `Le fondateur vous confie l’animation du groupe « ${g === 'equipe' ? 'Équipe' : 'Ambassadeurs'} ». Vous pouvez y publier des annonces, épingler une publication et retirer celles qui n’y ont pas leur place.` : `Le fondateur vous invite dans le groupe « ${g === 'equipe' ? 'Équipe' : 'Ambassadeurs'} ». Vous pouvez y lire, publier et répondre.`, {bouton: ['Ouvrir les discussions', u]}]},
          {sujet: A ? 'You now lead a SYX Africa group' : 'Welcome to the SYX Africa discussions', titre: A ? 'A group is yours to lead' : 'You are invited', blocs: [A ? `The founder has asked you to lead the "${g === 'equipe' ? 'Team' : 'Ambassadors'}" group. You can post announcements, pin a post and remove those that do not belong.` : `The founder invites you to the "${g === 'equipe' ? 'Team' : 'Ambassadors'}" group. You can read, post and reply.`, {bouton: ['Open the discussions', u]}]}); }
      return ok(); }
    case 'engagements': { if (!F) return non('acces', 403); const out = [];
      for (const quoi of Object.keys(ENGAGEMENTS)) { const E = await engagement(DB, quoi), dedans = (await participants(DB, quoi === 'ambassadeurs' ? 'ambassadeurs' : 'equipe')).filter(z => z.dedans && (quoi === 'consultants' ? z.poste === 'consultant' : quoi === 'equipe' ? deLEquipe(z.eq ? z : null) : !deLEquipe(z.eq ? z : null)));
        const A = (await DB.prepare('SELECT compte_id, v, le FROM engagements WHERE quoi = ? ORDER BY le').bind(quoi).all()).results;
        out.push({quoi, ...E, personnes: dedans.map(z => { const m = A.filter(k => k.compte_id === z.id), a = m.find(k => k.v === E.v), d = m[m.length - 1]; return {nom: [z.prenom, z.nom].filter(Boolean).join(' '), ph: z.ph, le: a ? a.le : null, avant: !a && d ? d.le : null}; })}); }
      const vu = await DB.prepare("SELECT valeur FROM reglages WHERE cle = 'engagements_vu'").first();
      await DB.prepare("INSERT INTO reglages (cle, valeur) VALUES ('engagements_vu', ?1) ON CONFLICT (cle) DO UPDATE SET valeur = ?1").bind(String(t)).run();
      return ok({engagements: out, vu_le: vu ? Number(vu.valeur) || 0 : 0}); }
    case 'engagement': { const quoi = String(b.sujet || ''); if (!F || !ENGAGEMENTS[quoi]) return non('acces', 403); const fr = cleanLong(b.fr, 8000), en = cleanLong(b.en, 8000); if (fr.length < 40) return non('champs'); const E = await engagement(DB, quoi);
      // Une petite correction (faute, virgule) peut garder les accords déjà donnés ; un vrai changement les redemande
      const v = b.garder === true ? E.v : E.v + 1;
      await DB.prepare('INSERT INTO reglages (cle, valeur) VALUES (?1, ?2) ON CONFLICT (cle) DO UPDATE SET valeur = ?2').bind('engagement_' + quoi, JSON.stringify({v, fr, en: en || fr, maj: t})).run(); await J('Texte d\'engagement modifié', `${quoi}, version ${v}`); return ok(); }

    /* ----- Messages privés : deux personnes, et personne d'autre. Le fondateur ne lit que les siens et ceux qu'on lui signale ----- */
    case 'fichier': { if (!F) { const R = await reglagesFil(DB); if (!(droits.equipe && R.docs_equipe) && !Object.keys(droits.groupes).length) return non('acces', 403); } return debutFichier(env, moiId, b); }
    case 'reglages': { if (!F) return non('acces', 403); const R = await reglagesFil(DB); if (b.valeurs && typeof b.valeurs === 'object') { Object.keys(REGL).forEach(k => { if (typeof b.valeurs[k] === 'boolean') R[k] = b.valeurs[k]; }); await DB.prepare("INSERT INTO reglages (cle, valeur) VALUES ('fil_reglages', ?1) ON CONFLICT (cle) DO UPDATE SET valeur = ?1").bind(JSON.stringify(R)).run(); await J('Réglages des échanges modifiés', Object.entries(R).map(([k, v]) => `${k} : ${v ? 'oui' : 'non'}`).join(', ')); }
      const p = await DB.prepare('SELECT COALESCE(SUM(taille), 0) AS n FROM fichiers').first(); return ok({reglages: R, place: p.n}); }
    case 'contacts': case 'conversations': case 'conversation': case 'ecrire': {
      const R = await reglagesFil(DB), L = {};
      if (op !== 'conversation' && op !== 'ecrire') for (const g of GROUPES) if (F || droits.groupes[g]) for (const z of await participants(DB, g)) if (z.dedans && z.id !== moi.id) { const x = L[z.id] = L[z.id] || {z, d: {groupes: {}, coord: false}, g}; x.d.groupes[g] = z.dedans; if (g === 'ambassadeurs' && z.eq && tachesDe(z).includes('ambassadeurs')) x.d.coord = true; }
      const court = (z, g) => !F && !(droits.equipe && g === 'equipe'), carte = (z, g) => ({id: z.id, ...auteur({...z, compte_id: z.id}, court(z, g) ? 'ambassadeurs' : 'equipe'), groupe: g});
      const fo = {id: 0, ...auteur({compte_id: null, phf: (await DB.prepare('SELECT jeton FROM photos WHERE compte_id = 0').first() || {}).jeton}, 'equipe')};
      if (op === 'contacts') return ok({contacts: [...(F ? [] : [fo]), ...Object.values(L).filter(x => F || seParlent(droits, x.d, R)).map(x => carte(x.z, x.g))]});
      if (op === 'conversations') {
        const D = (await DB.prepare(`SELECT m.*, (SELECT COUNT(*) FROM courrier n WHERE n.paire = m.paire AND n.a = ?1 AND n.lu_le IS NULL) AS neufs, (SELECT COUNT(*) FROM fichiers f WHERE f.cible = 'courrier' AND f.cible_id = m.id) AS docs FROM courrier m WHERE m.id IN (SELECT MAX(id) FROM courrier WHERE de = ?1 OR a = ?1 GROUP BY paire) ORDER BY m.id DESC LIMIT 200`).bind(moiId).all()).results, out = [];
        for (const m of D) { const id = m.de === moiId ? m.a : m.de, x = L[id]; let c = id === 0 ? fo : x ? carte(x.z, x.g) : null;
          if (!c) { const z = await DB.prepare('SELECT c.id, c.prenom, c.nom, e.poste, (SELECT jeton FROM photos WHERE compte_id = c.id) AS ph FROM comptes c LEFT JOIN equipe e ON e.compte_id = c.id WHERE c.id = ?').bind(id).first(); if (!z) continue; c = carte(z, droits.equipe ? 'equipe' : 'ambassadeurs'); }
          out.push({avec: c, extrait: m.texte.slice(0, 120), docs: m.docs, moi: m.de === moiId, neufs: m.neufs, le: m.cree_le}); }
        const S = F ? (await DB.prepare('SELECT m.*, d.prenom, d.nom, r.prenom AS ap, r.nom AS an FROM courrier m LEFT JOIN comptes d ON d.id = m.de LEFT JOIN comptes r ON r.id = m.a WHERE m.signale = 1 ORDER BY m.id DESC LIMIT 100').all()).results : [], FS = await fichiersDe(DB, 'courrier', S.map(m => m.id));
        return ok({conversations: out, signales: S.map(m => ({id: m.id, texte: m.texte, le: m.cree_le, de: [m.prenom, m.nom].filter(Boolean).join(' ') || 'Vous', a: [m.ap, m.an].filter(Boolean).join(' ') || 'vous', fichiers: FS[m.id] || []}))}); }
      // Une conversation : l'autre personne doit être joignable pour écrire ; les anciens messages restent lisibles
      const id = Number.isInteger(b.avec) && b.avec >= 0 && b.avec !== moiId ? b.avec : null; if (id === null) return non('introuvable', 404);
      const c = id ? await DB.prepare('SELECT c.*, e.poste, (SELECT jeton FROM photos WHERE compte_id = c.id) AS ph FROM comptes c LEFT JOIN equipe e ON e.compte_id = c.id WHERE c.id = ?').bind(id).first() : null; if (id && !c) return non('introuvable', 404);
      const eux = id ? await groupesDe(DB, id) : null, lib = id === 0 ? Object.keys(droits.groupes).length > 0 : Object.keys(eux.groupes).length > 0 && (F || seParlent(droits, eux, R)), P = paire(moiId, id);
      const docsOk = F || id === 0 || (droits.groupes.equipe && eux && eux.groupes.equipe ? R.docs_equipe : R.docs_ambassadeurs);
      if (op === 'ecrire') {
        const texte = cleanLong(b.texte, 5000), docs = await aJoindre(DB, moiId, b.fichiers); if (!docs) return non('fichiers'); if (!lib || (docs.length && !docsOk)) return non('acces', 403); if (!texte && !docs.length) return non('champs');
        if (!F && await limite(env, 'courrier', String(moi.id), 150, JOUR)) return non('trop', 429);
        // Un seul e-mail tant que la personne n'a pas ouvert la conversation, et sans le texte du message
        const attend = await DB.prepare('SELECT 1 FROM courrier WHERE paire = ? AND a = ? AND lu_le IS NULL LIMIT 1').bind(P, id).first();
        const m = await DB.prepare('INSERT INTO courrier (paire, de, a, texte, cree_le) VALUES (?, ?, ?, ?, ?) RETURNING id').bind(P, moiId, id, texte, t).first(); await joindre(DB, docs, 'courrier', m.id);
        if (!attend) { if (id === 0) await prevenir(`Message de ${moi.prenom} ${moi.nom || ''}`.trim(), `${moi.prenom} ${moi.nom || ''} vous a écrit dans votre espace.${docs.length ? ' Un document est joint.' : ''}`, 'messages');
          else if (!await limite(env, 'courrier-mail', 'tous', 60, JOUR)) { const u = `${siteUrl(env)}/espace/#messages`, qn = F ? ['Le fondateur', 'The founder'] : [moi.prenom, moi.prenom]; await mailA(env, c, {sujet: `${qn[0]} vous a écrit sur SYX Africa`, titre: 'Un nouveau message', blocs: [`${qn[0]} vous a envoyé un message${docs.length ? ' avec un document' : ''}. Vous pouvez le lire et répondre dans votre espace.`, {bouton: ['Lire le message', u]}]}, {sujet: `${qn[1]} wrote to you on SYX Africa`, titre: 'A new message', blocs: [`${qn[1]} sent you a message${docs.length ? ' with a document' : ''}. You can read it and reply in your space.`, {bouton: ['Read the message', u]}]}).catch(() => {}); } }
      }
      const avant = Number.isInteger(b.avant) ? b.avant : 9e15, M = (await DB.prepare('SELECT * FROM courrier WHERE paire = ? AND id < ? ORDER BY id DESC LIMIT 41').bind(P, avant).all()).results, suite = M.length > 40; if (suite) M.pop();
      await DB.prepare('UPDATE courrier SET lu_le = ? WHERE paire = ? AND a = ? AND lu_le IS NULL').bind(t, P, moiId).run(); const FM = await fichiersDe(DB, 'courrier', M.map(m => m.id));
      return ok({avec: id ? {id, groupe: eux.groupes.equipe ? 'equipe' : 'ambassadeurs', ...auteur({...c, compte_id: id}, F || (droits.equipe && eux.equipe) ? 'equipe' : 'ambassadeurs')} : fo, libre: lib, docs: docsOk, suite, messages: M.reverse().map(m => ({id: m.id, texte: m.texte, le: m.cree_le, moi: m.de === moiId, lu: !!m.lu_le, signale: !!m.signale, fichiers: FM[m.id] || []}))});
    }
    case 'message': { const m = Number.isInteger(b.id) ? await DB.prepare('SELECT * FROM courrier WHERE id = ?').bind(b.id).first() : null;
      if (!m || !(m.de === moiId || m.a === moiId || (F && m.signale))) return non('introuvable', 404);
      if (b.champ === 'effacer' && m.de === moiId) { await DB.batch([...effaceFichiers(DB, "cible = 'courrier' AND cible_id = ?", m.id), DB.prepare('DELETE FROM courrier WHERE id = ?').bind(m.id)]); return ok(); }
      if (b.champ === 'signaler' && !F && m.a === moi.id && m.de !== 0) { if (!m.signale) { await DB.prepare('UPDATE courrier SET signale = 1 WHERE id = ?').bind(m.id).run(); await prevenir('Un message privé est signalé', `${moi.prenom} vous signale un message reçu.`, 'messages'); } return ok(); }
      if (b.champ === 'classer' && F) { await DB.prepare('UPDATE courrier SET signale = 0 WHERE id = ?').bind(m.id).run(); return ok(); }
      return non('acces', 403); }
  }
  return non('action');
};
