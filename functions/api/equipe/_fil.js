// La vie de l'équipe : discussions (équipe et ambassadeurs), calendrier, documents partagés, annuaire et engagement de confidentialité.
//   fil           publications ; compte_id vide = le fondateur      fil_reponses   réponses à une publication ou à un élément du bureau
//   fil_membres   réglages d'une personne dans un groupe : invitée, retirée, animatrice, dernière lecture
//   equipe_commun événements et documents                            equipe_fiches  annuaire et engagement accepté
// Le même code sert au membre (/api/equipe/fil) et au fondateur (/api/admin/action, quoi: 'fil') : `moi` dit qui agit.
// Ce fichier n'exporte aucun gestionnaire de requête : il ne crée donc aucune adresse.

import {json, now, clean, cleanLong, lienSur, logJ, siteUrl, tachesDe, POSTES, sendMail, limite, JOUR} from '../_base.js';
import {lettre} from '../_mail.js';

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
  return {groupes: out, equipe: deLEquipe(e.results[0])};
};
/* Pour le menu : les groupes de la personne et ce qui est nouveau depuis sa dernière lecture */
export const resumeFil = async (DB, id) => {
  const {groupes} = await groupesDe(DB, id), L = [];
  for (const [cle, x] of Object.entries(groupes)) L.push({cle, anime: x.anime, nouveaux: (await DB.prepare('SELECT COUNT(*) AS n FROM fil WHERE groupe = ? AND cree_le > ? AND (compte_id IS NULL OR compte_id != ?)').bind(cle, x.vu_le, id).first()).n});
  return L;
};

// Entre ambassadeurs, le prénom et l'initiale suffisent ; dans l'équipe, le nom complet et la fonction
const auteur = (x, g) => x.compte_id == null ? {nom: 'Silas Badagué Yingmon', role: 'fondateur'} : {nom: g === 'ambassadeurs' ? [x.prenom, x.nom ? x.nom[0] + '.' : ''].filter(Boolean).join(' ') : [x.prenom, x.nom].filter(Boolean).join(' '), role: POSTES[x.poste] ? x.poste : null};

/* ----- Engagement de confidentialité : le texte de départ, que le fondateur peut changer ----- */
export const ENGAGEMENT = {
  fr: 'En rejoignant l’équipe SYX Africa, je m’engage à :\n- garder pour moi les informations personnelles des membres, des candidats et des partenaires ;\n- ne partager aucun document de travail en dehors de l’équipe sans l’accord du fondateur ;\n- ne jamais demander d’argent à une personne au nom de SYX Africa ;\n- vérifier chaque information à sa source avant de la proposer ;\n- ne donner mon mot de passe à personne ;\n- dire tout de suite au fondateur si je remarque une erreur ou un accès anormal ;\n- respecter chaque personne, dans l’équipe et en dehors.\n\nCes engagements sur la confidentialité continuent après mon départ de l’équipe.',
  en: 'By joining the SYX Africa team, I commit to:\n- keep the personal information of members, applicants and partners to myself;\n- share no working document outside the team without the founder’s agreement;\n- never ask anyone for money in the name of SYX Africa;\n- check every piece of information at its source before proposing it;\n- never give my password to anyone;\n- tell the founder at once if I notice a mistake or unusual access;\n- respect everyone, inside and outside the team.\n\nThese confidentiality commitments continue after I leave the team.'
};
const engagement = async DB => { const r = await DB.prepare("SELECT valeur FROM reglages WHERE cle = 'engagement_equipe'").first(); try { const v = JSON.parse(r.valeur); if (v.fr) return v; } catch (e) {} return {v: 1, ...ENGAGEMENT}; };

const participants = async (DB, g) => (await DB.prepare(`SELECT c.id, c.prenom, c.nom, c.email, c.langue, c.civilite, c.pays, c.derniere_visite, e.poste, e.taches, e.compte_id AS eq, a.statut AS amb, m.acces, m.anime, m.vu_le
  FROM comptes c LEFT JOIN equipe e ON e.compte_id = c.id LEFT JOIN ambassadeurs a ON a.compte_id = c.id LEFT JOIN fil_membres m ON m.compte_id = c.id AND m.groupe = ?1
  WHERE e.compte_id IS NOT NULL OR a.statut = 'accepte' OR m.compte_id IS NOT NULL ORDER BY c.prenom LIMIT 3000`).bind(g).all()).results
  .map(x => ({...x, dedans: entre(g, x.eq ? x : null, x.amb, x)})).filter(x => x.dedans || x.acces === 'bloque');

/* ----- Tout ce qui se lit et s'écrit -----
   moi : {id, prenom, …} pour un membre, FONDATEUR pour le fondateur. droits : ce que rend groupesDe. ecrire : e-mail à un membre (fondateur seulement). */
export const actionFil = async ({env, moi, droits, b, prevenir, ecrire}) => {
  const DB = env.DB, t = now(), F = !!moi.fondateur, op = String(b.op || ''), non = (e, s = 400) => json({erreur: e}, s), ok = (r = {}) => json({ok: true, ...r});
  const G = g => F ? {anime: true} : droits.groupes[g] || null, equipe = F || droits.equipe, animeEquipe = F || !!(droits.groupes.equipe && droits.groupes.equipe.anime);
  const qui = F ? 'Fondateur' : moi.prenom || 'Membre', J = (a, d) => logJ(env, qui, a, d);
  const post = async id => { const p = Number.isInteger(id) ? await DB.prepare('SELECT * FROM fil WHERE id = ?').bind(id).first() : null; return p && G(p.groupe) ? p : null; };
  const moiId = F ? 0 : moi.id;
  /* {numéro: {t: {rire: 3}, m: 'rire'}} : le total de chaque réaction, et celle de la personne */
  const reactions = async ids => { const out = {}; if (!ids.length) return out;
    (await DB.prepare(`SELECT fil_id, quoi, COUNT(*) AS n, MAX(compte_id = ?) AS mienne FROM fil_marques WHERE quoi != 'lu' AND fil_id IN (${ids.map(Number).join(',')}) GROUP BY fil_id, quoi`).bind(moiId).all()).results.forEach(z => { const x = out[z.fil_id] = out[z.fil_id] || {t: {}, m: ''}; x.t[z.quoi] = z.n; if (z.mienne) x.m = z.quoi; }); return out; };
  // Un élément du bureau dont on peut parler avec le fondateur : jamais une note, un brouillon ni une tâche personnelle
  const duBureau = async id => { const x = Number.isInteger(id) ? await DB.prepare('SELECT * FROM bureau WHERE id = ?').bind(id).first() : null; return x && (x.par === 'fondateur' || x.genre === 'objectif' || (['rapport', 'cahier'].includes(x.genre) && x.statut !== 'brouillon')) && (F || (droits.equipe && x.compte_id === moi.id)) ? x : null; };
  const aMoi = x => F ? x.compte_id == null : x.compte_id === moi.id;

  switch (op) {
    /* Lire un groupe, page par page */
    case 'lister': {
      const g = String(b.groupe || ''); if (!GROUPES.includes(g) || !G(g)) return non('acces', 403);
      const v = String(b.vue || ''), avant = Number.isInteger(b.avant) ? b.avant : null;
      const ou = ['p.groupe = ?2', v === 'soucis' ? "p.genre = 'souci' AND p.statut = 'ouvert'" : v === 'signales' && G(g).anime ? 'p.signale = 1' : GENRES.includes(v) ? `p.genre = '${v}'` : '1'];
      if (avant) ou.push(`p.epingle = 0 AND p.id < ${avant}`);
      const L = (await DB.prepare(`SELECT p.*, c.prenom, c.nom, e.poste,
          (SELECT COUNT(*) FROM fil_reponses r WHERE r.cible = 'fil' AND r.cible_id = p.id) AS reponses,
          (SELECT COUNT(*) FROM fil_marques k WHERE k.fil_id = p.id AND k.quoi = 'lu') AS lus,
          EXISTS (SELECT 1 FROM fil_marques k WHERE k.fil_id = p.id AND k.quoi = 'lu' AND k.compte_id = ?1) AS lu
        FROM fil p LEFT JOIN comptes c ON c.id = p.compte_id LEFT JOIN equipe e ON e.compte_id = p.compte_id
        WHERE ${ou.join(' AND ')} ORDER BY p.epingle DESC, p.id DESC LIMIT ${PAR_PAGE + 1}`).bind(moiId, g).all()).results;
      const suite = L.length > PAR_PAGE; if (suite) L.pop();
      if (!avant && !v) { if (F) await DB.prepare("INSERT INTO reglages (cle, valeur) VALUES (?1, ?2) ON CONFLICT (cle) DO UPDATE SET valeur = ?2").bind('fil_vu_' + g, String(t)).run(); else await DB.prepare("INSERT INTO fil_membres (groupe, compte_id, acces, anime, vu_le) VALUES (?1, ?2, '', 0, ?3) ON CONFLICT (groupe, compte_id) DO UPDATE SET vu_le = ?3").bind(g, moi.id, t).run(); }
      const nb = await DB.prepare("SELECT SUM(genre = 'souci' AND statut = 'ouvert') AS soucis, SUM(signale) AS signales FROM fil WHERE groupe = ?").bind(g).first();
      const RX = await reactions(L.map(p => p.id));
      return ok({suite: suite ? L[L.length - 1].id : null, soucis: nb.soucis || 0, signales: G(g).anime ? nb.signales || 0 : 0, anime: G(g).anime,
        posts: L.map(p => ({id: p.id, genre: p.genre, statut: p.statut, epingle: !!p.epingle, ferme: !!p.ferme, titre: p.titre, texte: p.texte, cree_le: p.cree_le, modifie: p.maj > p.cree_le, reponses: p.reponses, rx: RX[p.id] || {t: {}, m: ''}, lus: G(g).anime ? p.lus : undefined, lu: !!p.lu, moi: aMoi(p), signale: G(g).anime && !!p.signale, auteur: auteur(p, g)}))});
    }
    /* Écrire ou corriger sa publication */
    case 'publier': {
      const x = b.id ? await post(b.id) : null; if (b.id && (!x || !aMoi(x))) return non('introuvable', 404);
      const g = x ? x.groupe : String(b.groupe || ''); if (!GROUPES.includes(g) || !G(g)) return non('acces', 403);
      const genre = parmi(b.genre, GENRES), titre = clean(b.titre, 160), texte = cleanLong(b.texte, 6000);
      if (genre === 'annonce' && !G(g).anime) return non('acces', 403);
      if (!texte || (genre !== 'message' && !titre)) return non('champs');
      if (x) { await DB.prepare("UPDATE fil SET genre = ?, titre = ?, texte = ?, maj = ? WHERE id = ?").bind(genre, titre || null, texte, t, x.id).run(); return ok({id: x.id}); }
      if (!F && await limite(env, 'fil-post', String(moi.id), 30, JOUR)) return non('trop', 429);
      const r = await DB.prepare("INSERT INTO fil (groupe, compte_id, genre, statut, titre, texte, epingle, ferme, signale, cree_le, maj) VALUES (?, ?, ?, 'ouvert', ?, ?, ?, 0, 0, ?, ?) RETURNING id").bind(g, moi.id, genre, titre || null, texte, G(g).anime && b.epingle === true ? 1 : 0, t, t).first();
      if (genre === 'annonce') await J('Annonce publiée', `${titre} (${g === 'equipe' ? 'équipe' : 'ambassadeurs'})`);
      // Un souci signalé dans l'équipe arrive tout de suite au fondateur
      if (!F && genre === 'souci' && g === 'equipe') await prevenir(`Un souci signalé : ${titre}`, `${moi.prenom} signale un souci dans le fil de l'équipe : « ${titre} ».\n\n${texte.slice(0, 600)}`, 'discussions');
      let envois = 0;
      if (F && genre === 'annonce' && g === 'equipe' && b.email === true) {
        const L = (await participants(DB, g)).filter(z => z.dedans).slice(0, MAX_MAILS), lien = `${siteUrl(env)}/espace/#discussions`;
        envois = (await Promise.all(L.map(c => ecrire(c, {sujet: titre, titre: 'Une annonce du fondateur', blocs: [texte, {bouton: ['Ouvrir les discussions', lien]}]}, {sujet: titre, titre: 'An announcement from the founder', blocs: [texte, {bouton: ['Open the discussions', lien]}]}).catch(() => false)))).filter(Boolean).length;
      }
      return ok({id: r.id, envois});
    }
    case 'supprimer': {
      const x = await post(b.id); if (!x) return non('introuvable', 404);
      // L'animateur peut retirer la publication d'un membre, jamais celle du fondateur
      if (!aMoi(x) && !(G(x.groupe).anime && (F || x.compte_id != null))) return non('acces', 403);
      await DB.batch([DB.prepare("DELETE FROM fil_marques WHERE fil_id IN (SELECT -id FROM fil_reponses WHERE cible = 'fil' AND cible_id = ?)").bind(x.id), DB.prepare("DELETE FROM fil_reponses WHERE cible = 'fil' AND cible_id = ?").bind(x.id), DB.prepare('DELETE FROM fil_marques WHERE fil_id = ?').bind(x.id), DB.prepare('DELETE FROM fil WHERE id = ?').bind(x.id)]);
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
        await DB.batch([DB.prepare('DELETE FROM fil_marques WHERE fil_id = ?').bind(-r.id), DB.prepare('DELETE FROM fil_reponses WHERE id = ?').bind(r.id)]);
      }
      if (op === 'repondre') {
        const texte = cleanLong(b.texte, 3000); if (!texte) return non('champs');
        if (c === 'fil' && x.ferme && !G(g).anime) return non('ferme', 403);
        if (!F && await limite(env, 'fil-rep', String(moi.id), 200, JOUR)) return non('trop', 429);
        await DB.prepare('INSERT INTO fil_reponses (cible, cible_id, compte_id, texte, cree_le) VALUES (?, ?, ?, ?, ?)').bind(c, x.id, moi.id, texte, t).run();
        if (c === 'bureau') {
          const T = lire(x).donnees.titre, h = {tache: 'taches', rapport: 'rapports', cahier: 'cahier', objectif: 'objectifs'}[x.genre];
          if (!F) await prevenir(`Commentaire : ${T}`, `${moi.prenom} écrit à propos de « ${T} » :\n\n${texte}`, 'bureau');
          else { const m = await DB.prepare('SELECT * FROM comptes WHERE id = ?').bind(x.compte_id).first(), u = `${siteUrl(env)}/espace/#${h}`; if (m) await ecrire(m, {sujet: `Commentaire du fondateur : ${T}`, titre: 'Un commentaire du fondateur', blocs: [`À propos de « ${T} » :`, {avis: texte}, {bouton: ['Ouvrir mon espace', u]}]}, {sujet: `Comment from the founder: ${T}`, titre: 'A comment from the founder', blocs: [`About "${T}":`, {avis: texte}, {bouton: ['Open my space', u]}]}); }
        }
      }
      const R = (await DB.prepare('SELECT r.*, c.prenom, c.nom, e.poste FROM fil_reponses r LEFT JOIN comptes c ON c.id = r.compte_id LEFT JOIN equipe e ON e.compte_id = r.compte_id WHERE r.cible = ? AND r.cible_id = ? ORDER BY r.id LIMIT 500').bind(c, x.id).all()).results, RX = await reactions(R.map(r => -r.id));
      return ok({reponses: R.map(r => ({id: r.id, texte: r.texte, cree_le: r.cree_le, rx: RX[-r.id] || {t: {}, m: ''}, moi: aMoi(r), auteur: auteur(r, g || 'equipe')}))});
    }

    /* ----- La vie de l'équipe : réservée à l'équipe ----- */
    case 'commun': {
      if (!equipe) return non('acces', 403);
      const [ev, dc, fi, eq] = await DB.batch([
        DB.prepare("SELECT k.*, c.prenom, c.nom, e.poste FROM equipe_commun k LEFT JOIN comptes c ON c.id = k.compte_id LEFT JOIN equipe e ON e.compte_id = k.compte_id WHERE k.genre = 'evenement' AND json_extract(k.donnees, '$.fin') >= ? ORDER BY json_extract(k.donnees, '$.debut') LIMIT 600").bind(new Date(t - 62 * JOUR).toISOString().slice(0, 10)),
        DB.prepare("SELECT * FROM equipe_commun WHERE genre = 'document' ORDER BY maj DESC LIMIT 300"),
        DB.prepare('SELECT * FROM equipe_fiches'),
        DB.prepare('SELECT e.*, c.prenom, c.nom, c.email, c.pays AS cpays FROM equipe e JOIN comptes c ON c.id = e.compte_id ORDER BY c.prenom')]);
      const E = await engagement(DB), fiches = Object.fromEntries(fi.results.map(z => [z.compte_id, {...lire(z).donnees, engage_v: z.engage_v, engage_le: z.engage_le}])), mienne = F ? null : fiches[moi.id] || {};
      const dit = F || !!await DB.prepare("SELECT 1 FROM fil WHERE groupe = 'equipe' AND compte_id = ? LIMIT 1").bind(moi.id).first();
      return ok({anime: animeEquipe, a_publie: dit, engagement: {...E, accepte_le: !F && mienne.engage_v === E.v ? mienne.engage_le : null}, fiche: mienne,
        evenements: ev.results.map(lire).map(z => ({id: z.id, ...z.donnees, auteur: auteur(z, 'equipe'), moi: aMoi(z)})),
        documents: dc.results.map(lire).map(z => ({id: z.id, ...z.donnees, maj: z.maj})),
        membres: eq.results.filter(deLEquipe).map(z => { const f = fiches[z.compte_id] || {}; return {nom: [z.prenom, z.nom].filter(Boolean).join(' '), poste: POSTES[z.poste] ? z.poste : null, depuis: z.ajoute_le, pays: z.cpays, moi: z.compte_id === moi.id, bio: f.bio, langues: f.langues, savoirs: f.savoirs, whatsapp: f.whatsapp, email: f.montre_email || F ? z.email : null, engage_le: F && f.engage_v === E.v ? f.engage_le : undefined}; })});
    }
    case 'fiche': {
      if (F || !droits.equipe) return non('acces', 403);
      const w = clean(b.whatsapp, 24).replace(/[^\d+ ]/g, ''), d = {bio: cleanLong(b.bio, 600), langues: clean(b.langues, 120), savoirs: clean(b.savoirs, 200), whatsapp: w.replace(/\D/g, '').length >= 8 ? w : '', montre_email: b.montre_email === true};
      await DB.prepare('INSERT INTO equipe_fiches (compte_id, donnees, maj) VALUES (?1, ?2, ?3) ON CONFLICT (compte_id) DO UPDATE SET donnees = ?2, maj = ?3').bind(moi.id, JSON.stringify(d), t).run(); return ok();
    }
    case 'engager': {
      if (F || !droits.equipe) return non('acces', 403); const E = await engagement(DB); if (b.v !== E.v) return non('change', 409);
      await DB.prepare("INSERT INTO equipe_fiches (compte_id, donnees, maj, engage_v, engage_le) VALUES (?1, '{}', ?2, ?3, ?2) ON CONFLICT (compte_id) DO UPDATE SET engage_v = ?3, engage_le = ?2").bind(moi.id, t, E.v).run(); await J('Engagement de confidentialité accepté', `${moi.prenom} ${moi.nom || ''}`); return ok({accepte_le: t});
    }
    case 'evenement': {
      if (!equipe) return non('acces', 403);
      const x = b.id ? await DB.prepare("SELECT * FROM equipe_commun WHERE id = ? AND genre = 'evenement'").bind(b.id).first() : null; if (b.id && !x) return non('introuvable', 404);
      if (x && !aMoi(x) && !(animeEquipe && (F || x.compte_id != null))) return non('acces', 403);
      if (b.suppr === true) { if (x) await DB.prepare('DELETE FROM equipe_commun WHERE id = ?').bind(x.id).run(); return ok(); }
      const debut = jour(b.debut); let fin = jour(b.fin) || debut; if (fin < debut) fin = debut;
      const type = parmi(b.type, ['reunion', 'echeance', 'absence', 'autre']), d = {type, titre: type === 'absence' ? '' : clean(b.titre, 160), debut, fin, heure: type !== 'absence' && Number.isFinite(b.heure) && b.heure > 0 ? Math.round(b.heure) : null, lieu: type === 'absence' ? '' : clean(b.lieu, 160), lien: type === 'absence' ? '' : lienSur(clean(b.lien, 600)), detail: type === 'absence' ? '' : cleanLong(b.detail, 2000)};
      if (!debut || (type !== 'absence' && !d.titre)) return non('champs');
      if (x) await DB.prepare('UPDATE equipe_commun SET donnees = ?, maj = ? WHERE id = ?').bind(JSON.stringify(d), t, x.id).run();
      else { if (!F && await limite(env, 'fil-ev', String(moi.id), 40, JOUR)) return non('trop', 429); await DB.prepare("INSERT INTO equipe_commun (genre, compte_id, donnees, cree_le, maj) VALUES ('evenement', ?, ?, ?, ?)").bind(moi.id, JSON.stringify(d), t, t).run(); }
      return ok();
    }
    case 'document': {
      if (!animeEquipe) return non('acces', 403);
      const x = b.id ? await DB.prepare("SELECT * FROM equipe_commun WHERE id = ? AND genre = 'document'").bind(b.id).first() : null; if (b.id && !x) return non('introuvable', 404);
      if (b.suppr === true) { if (x) await DB.prepare('DELETE FROM equipe_commun WHERE id = ?').bind(x.id).run(); return ok(); }
      const lien = lienSur(clean(b.lien, 600)), d = {titre: clean(b.titre, 160), rayon: parmi(b.rayon, ['guide', 'modele', 'image', 'autre']), detail: cleanLong(b.detail, 400), texte: cleanLong(b.texte, 20000), lien: lien.startsWith('#') ? '' : lien};
      if (!d.titre || (!d.lien && !d.texte)) return non('champs');
      if (x) await DB.prepare('UPDATE equipe_commun SET donnees = ?, maj = ? WHERE id = ?').bind(JSON.stringify(d), t, x.id).run();
      else await DB.prepare("INSERT INTO equipe_commun (genre, compte_id, donnees, cree_le, maj) VALUES ('document', ?, ?, ?, ?)").bind(moi.id, JSON.stringify(d), t, t).run();
      return ok();
    }

    /* ----- Réservé au fondateur : qui participe, qui anime, et le texte de l'engagement ----- */
    case 'participants': { const g = String(b.groupe || ''); if (!F || !GROUPES.includes(g)) return non('acces', 403);
      return ok({participants: (await participants(DB, g)).map(z => ({id: z.id, nom: [z.prenom, z.nom].filter(Boolean).join(' '), email: z.email, poste: POSTES[z.poste] ? z.poste : null, acces: z.acces || '', anime: !!z.anime, vu_le: z.vu_le}))}); }
    case 'regler': { const g = String(b.groupe || ''); if (!F || !GROUPES.includes(g)) return non('acces', 403);
      const c = Number.isInteger(b.compte_id) ? await DB.prepare('SELECT * FROM comptes WHERE id = ?').bind(b.compte_id).first() : await DB.prepare('SELECT * FROM comptes WHERE email = ?').bind(clean(b.email, 254).toLowerCase()).first(); if (!c) return non('compte-inconnu', 404);
      const m = await DB.prepare('SELECT * FROM fil_membres WHERE groupe = ? AND compte_id = ?').bind(g, c.id).first() || {acces: '', anime: 0};
      const acces = ['', 'invite', 'bloque'].includes(b.acces) ? b.acces : m.acces || '', anime = acces === 'bloque' ? 0 : typeof b.anime === 'boolean' ? +b.anime : m.anime;
      await DB.prepare('INSERT INTO fil_membres (groupe, compte_id, acces, anime) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (groupe, compte_id) DO UPDATE SET acces = ?3, anime = ?4').bind(g, c.id, acces, anime).run();
      const ou = g === 'equipe' ? 'équipe' : 'ambassadeurs'; await J(acces === 'bloque' ? 'Retiré des discussions' : anime && !m.anime ? 'Animation confiée' : acces === 'invite' && m.acces !== 'invite' ? 'Invité aux discussions' : 'Discussions : réglage modifié', `${c.prenom} ${c.nom || ''} (${ou})`);
      if (acces !== 'bloque' && ((anime && !m.anime) || (acces === 'invite' && m.acces !== 'invite'))) { const u = `${siteUrl(env)}/espace/#discussions`, A = anime && !m.anime;
        await ecrire(c, {sujet: A ? 'Vous animez un groupe SYX Africa' : 'Bienvenue dans les discussions SYX Africa', titre: A ? 'Un groupe vous est confié' : 'Vous êtes invité', blocs: [A ? `Le fondateur vous confie l’animation du groupe « ${g === 'equipe' ? 'Équipe' : 'Ambassadeurs'} ». Vous pouvez y publier des annonces, épingler une publication et retirer celles qui n’y ont pas leur place.` : `Le fondateur vous invite dans le groupe « ${g === 'equipe' ? 'Équipe' : 'Ambassadeurs'} ». Vous pouvez y lire, publier et répondre.`, {bouton: ['Ouvrir les discussions', u]}]},
          {sujet: A ? 'You now lead a SYX Africa group' : 'Welcome to the SYX Africa discussions', titre: A ? 'A group is yours to lead' : 'You are invited', blocs: [A ? `The founder has asked you to lead the "${g === 'equipe' ? 'Team' : 'Ambassadors'}" group. You can post announcements, pin a post and remove those that do not belong.` : `The founder invites you to the "${g === 'equipe' ? 'Team' : 'Ambassadors'}" group. You can read, post and reply.`, {bouton: ['Open the discussions', u]}]}); }
      return ok(); }
    case 'engagement': { if (!F) return non('acces', 403); const fr = cleanLong(b.fr, 8000), en = cleanLong(b.en, 8000); if (fr.length < 40) return non('champs'); const E = await engagement(DB);
      await DB.prepare("INSERT INTO reglages (cle, valeur) VALUES ('engagement_equipe', ?1) ON CONFLICT (cle) DO UPDATE SET valeur = ?1").bind(JSON.stringify({v: E.v + 1, fr, en: en || fr})).run(); await J('Texte de l\'engagement modifié', `version ${E.v + 1}`); return ok(); }
  }
  return non('action');
};
