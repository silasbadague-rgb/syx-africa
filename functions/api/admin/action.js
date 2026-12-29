// Espace fondateur : toutes les décisions.
//  candidature   accepter ou refuser une candidature d'ambassadeur (l'acceptation crée la carte et son code)
//  ambassadeur   suspendre ou réactiver un ambassadeur
//  contribution  valider ou refuser une contribution déclarée
//  attestation   délivrer une attestation (niveau) ou l'annuler
//  carte_equipe  délivrer la carte de membre d'un membre de l'équipe (poste, validité) ou l'annuler
//  attestation_equipe  délivrer l'attestation de fonction d'un membre de l'équipe (poste, dates) ou l'annuler
//  equipe        donner, modifier ou retirer un accès à des rubriques
//  consultant    confier une mission à un consultant, lui répondre, lui proposer un rendez-vous (voir equipe/_consultant.js)
//  bureau        confier une tâche ou un cahier des charges à un membre, répondre à ses rapports (voir equipe/_bureau.js)
//  fil           discussions, calendrier, documents et annuaire de l'équipe et des ambassadeurs (voir equipe/_fil.js)
//  proposition   publier ou refuser une proposition de modification
//  signalement   clore un signalement d'offre (traité : l'offre a été corrigée ou retirée ; classé : sans suite)
//  avis_site     publier l'avis d'un visiteur dans les témoignages (seulement avec son accord), le garder sans le publier, ou l'effacer
//  participation accepter ou refuser un mentor, publier un témoignage, publier la fiche envoyée par une école, classer une opportunité proposée, ou effacer l'envoi
//                répondre par e-mail à un message de la page Contact (envoyé avec l'adresse du site)
//  supprimer     supprimer définitivement un ou plusieurs comptes (membre, organisation, ambassadeur) et tout ce qui s'y rattache

import {ensureOrg} from '../organisation/_org.js';
import {json, ensure, adminCheck, readBody, now, clean, randCode, sendMail, rubriques, CORRECTIONS, canPublish, publishChange, applyProposal, logJ, POSTES, siteUrl, salut, nomComplet, cleanLong, CONTACT, cleanItem, missingFields, effacerTraces, ficheEcole, MAX_CONSULTANTS} from '../_base.js';
import {lettre} from '../_mail.js';
import {actionFondateur} from '../equipe/_consultant.js';
import {bureauFondateur} from '../equipe/_bureau.js';
import {actionFil, FONDATEUR} from '../equipe/_fil.js';
import {enregistrePhoto} from '../equipe/_fichiers.js';

// Rubriques où le fondateur peut publier une opportunité proposée par un visiteur
const RUB_OPP = ['bourses', 'offres', 'concours', 'formations', 'evenements'];
const ROLES = ['contributeur', 'gestionnaire'];
// Accès donné automatiquement à chaque ambassadeur accepté : les fiches de son pays, en mode validation
export const AMB_RUBRIQUES = ['evenements', 'ecoles'];
// Une mise à jour publiée, proposée par un ambassadeur actif, compte comme une contribution validée (et rapporte ses points)
const creditAmb = async (DB, p, label, t) => {
  if (!await DB.prepare("SELECT 1 FROM ambassadeurs WHERE compte_id = ? AND statut = 'accepte'").bind(p.compte_id).first()) return;
  const quoi = {ajout: 'ajout', modif: 'modification', suppression: 'retrait', correction: 'correction'}[p.action] || p.action;
  await DB.prepare("INSERT INTO contributions (compte_id, type, description, statut, cree_le, decide_le, message) VALUES (?, 'contribution', ?, 'valide', ?, ?, ?)")
    .bind(p.compte_id, `Mise à jour publiée : ${label} (${quoi})`, p.cree_le || t, t, `Proposition n° ${p.id}`).run();
};

// Tout ce qui se rattache à un compte. Le contenu déjà publié sur le site (dans data/) n'est pas touché,
// ni les fiches de la base « Partenaires », que le fondateur gère lui-même.
const effacer = (DB, c) => [
  // Avis de l'équipe portant sur la candidature, les actions déclarées ou les propositions de la personne, puis ceux qu'elle a donnés
  DB.prepare("DELETE FROM avis WHERE cible = 'candidature' AND cible_id = ?").bind(c.id),
  DB.prepare("DELETE FROM avis WHERE cible = 'contribution' AND cible_id IN (SELECT id FROM contributions WHERE compte_id = ?)").bind(c.id),
  DB.prepare("DELETE FROM avis WHERE cible = 'proposition' AND cible_id IN (SELECT id FROM propositions WHERE compte_id = ?)").bind(c.id),
  DB.prepare('DELETE FROM avis WHERE compte_id = ?').bind(c.id),
  DB.prepare('DELETE FROM sessions WHERE compte_id = ?').bind(c.id),
  DB.prepare('DELETE FROM identifiants WHERE compte_id = ?').bind(c.id),
  DB.prepare('DELETE FROM visites WHERE compte_id = ?').bind(c.id),
  DB.prepare('DELETE FROM contributions WHERE compte_id = ?').bind(c.id),
  DB.prepare('DELETE FROM attestations WHERE compte_id = ?').bind(c.id),
  DB.prepare('DELETE FROM attestations_equipe WHERE compte_id = ?').bind(c.id),
  DB.prepare('DELETE FROM cartes_equipe WHERE compte_id = ?').bind(c.id),
  DB.prepare('DELETE FROM ambassadeurs WHERE compte_id = ?').bind(c.id),
  DB.prepare('DELETE FROM equipe WHERE compte_id = ?').bind(c.id),
  DB.prepare('DELETE FROM propositions WHERE compte_id = ?').bind(c.id),
  DB.prepare('DELETE FROM une WHERE compte_id = ?').bind(c.id),
  DB.prepare('DELETE FROM organisations WHERE compte_id = ?').bind(c.id),
  DB.prepare('DELETE FROM codes WHERE email = ?').bind(c.email),
  DB.prepare('DELETE FROM comptes WHERE id = ?').bind(c.id)
];

export async function onRequestPost({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  const [b, err] = await readBody(request); if (err) return err;
  await ensure(env.DB);
  const DB = env.DB, t = now(), site = siteUrl(env);
  const msg = clean(b.message, 1000);
  const compte = id => DB.prepare('SELECT * FROM comptes WHERE id = ?').bind(id).first();
  // E-mail à un membre, dans sa langue, appelé par son nom complet, avec la formule d'aide et la signature
  // fr / en : {sujet, titre, apercu, blocs} (voir lettre dans _mail.js)
  const ecrire = (c, fr, en) => { const e = c.langue === 'en', x = e ? en : fr; const m = lettre(env, {...x, en: e, salut: salut(nomComplet(c), e, c.civilite), blocs: x.blocs.filter(Boolean)}); return sendMail(env, c.email, x.sujet, m.text, m.html); };
  const espace = (fr, en, hash = '') => ({fr: {bouton: ['Ouvrir mon espace', `${site}/espace/${hash}`]}, en: {bouton: ['Open my space', `${site}/espace/${hash}`]}});

  const J = (action, detail) => logJ(env, 'Fondateur', action, detail);
  switch (b.quoi) {
    case 'candidature': {
      const a = await DB.prepare('SELECT * FROM ambassadeurs WHERE compte_id = ?').bind(b.id).first();
      if (!a || a.statut !== 'candidature') return json({erreur: 'introuvable'}, 404);
      const c = await compte(b.id);
      if (b.decision === 'accepter') {
        const cc = /^[A-Z]{2}$/.test(c.pays || '') ? c.pays : 'AF';
        let code; for (let i = 0; i < 8; i++) { code = `SYX-${cc}-${randCode(4)}`; if (!await DB.prepare('SELECT 1 FROM ambassadeurs WHERE code = ?').bind(code).first()) break; }
        await DB.prepare("UPDATE ambassadeurs SET statut = 'accepte', code = ?, decide_le = ?, accepte_le = ?, message = ? WHERE compte_id = ?").bind(code, t, t, msg || null, b.id).run();
        // Accès automatique aux événements et aux écoles de son pays, chaque proposition passant par le fondateur
        const acces = /^[A-Z]{2}$/.test(c.pays || '') && !await DB.prepare('SELECT 1 FROM equipe WHERE compte_id = ?').bind(b.id).first();
        if (acces) await DB.prepare("INSERT INTO equipe (compte_id, role, rubriques, mode, ajoute_le, note, poste, pays) VALUES (?, 'contributeur', ?, 'validation', ?, ?, NULL, ?)")
          .bind(b.id, JSON.stringify(AMB_RUBRIQUES), t, 'Accès automatique d\'ambassadeur', c.pays).run();
        await ecrire(c,
          {sujet: 'Bienvenue parmi les ambassadeurs SYX Africa', titre: 'Bienvenue parmi les ambassadeurs', apercu: 'Votre candidature est acceptée. Voici votre code d’ambassadeur.', blocs: [
            'Merci pour votre candidature. Nous avons le plaisir de vous annoncer qu’elle est acceptée : vous faites désormais partie des ambassadeurs SYX Africa.', msg,
            {recap: [['Votre code', code], ['Votre lien de parrainage', `${site}/?ref=${code}`]], titre: 'Vos informations d’ambassadeur'},
            'Votre carte, vos filleuls et vos points vous attendent dans votre espace.', espace().fr,
            acces ? 'Vous pouvez aussi mettre à jour les événements, les portes ouvertes et les écoles de votre pays depuis la rubrique « Contribuer » de votre espace. Chaque mise à jour publiée après validation vous rapporte les points d’une contribution.' : '',
            {avis: 'Pour rappel, un ambassadeur ne demande jamais d’argent, à personne.'}]},
          {sujet: 'Welcome to the SYX Africa ambassadors', titre: 'Welcome to the ambassadors', apercu: 'Your application has been accepted. Here is your ambassador code.', blocs: [
            'Thank you for your application. We are pleased to tell you that it has been accepted: you are now a SYX Africa ambassador.', msg,
            {recap: [['Your code', code], ['Your referral link', `${site}/?ref=${code}`]], titre: 'Your ambassador details'},
            'Your card, your referrals and your points are waiting for you in your space.', espace().en,
            acces ? 'You can also update the events, open days and schools of your country from the "Contribute" section of your space. Each update published after review earns you the points of a contribution.' : '',
            {avis: 'As a reminder, an ambassador never asks anyone for money.'}]});
        await J('Ambassadeur accepté', `${c.prenom} ${c.nom || ''} · ${code}`);
        return json({ok: true, code});
      }
      if (b.decision === 'refuser') {
        await DB.prepare("UPDATE ambassadeurs SET statut = 'refuse', decide_le = ?, message = ? WHERE compte_id = ?").bind(t, msg || null, b.id).run();
        await ecrire(c,
          {sujet: 'Votre candidature au programme Ambassadeurs', titre: 'Merci pour votre candidature', blocs: [
            'Merci sincèrement pour votre candidature et pour l’intérêt que vous portez à SYX Africa. Après examen, nous ne pouvons pas la retenir pour le moment.', msg,
            'Cette décision n’enlève rien à votre engagement. Vous pourrez déposer une nouvelle candidature plus tard depuis votre espace, et nous la lirons avec la même attention.', espace().fr]},
          {sujet: 'Your application to the Ambassadors programme', titre: 'Thank you for your application', blocs: [
            'Thank you sincerely for your application and for your interest in SYX Africa. After careful review, we are unable to accept it at this time.', msg,
            'This decision takes nothing away from your commitment. You may apply again later from your space, and we will read your application with the same care.', espace().en]});
        await J('Candidature refusée', `${c.prenom} ${c.nom || ''}`);
        return json({ok: true});
      }
      break;
    }
    case 'ambassadeur': {
      const to = b.decision === 'suspendre' ? 'suspendu' : b.decision === 'reactiver' ? 'accepte' : null;
      if (!to) break;
      await DB.prepare("UPDATE ambassadeurs SET statut = ?, message = COALESCE(?, message) WHERE compte_id = ? AND statut IN ('accepte', 'suspendu')").bind(to, msg || null, b.id).run();
      await J(to === 'suspendu' ? 'Ambassadeur suspendu' : 'Ambassadeur réactivé', `compte ${b.id}`);
      return json({ok: true});
    }
    case 'contribution': {
      const to = b.decision === 'valider' ? 'valide' : b.decision === 'refuser' ? 'refuse' : null;
      if (!to) break;
      await DB.prepare("UPDATE contributions SET statut = ?, decide_le = ?, message = ? WHERE id = ?").bind(to, t, msg || null, b.id).run();
      await J(to === 'valide' ? 'Action validée' : 'Action refusée', `n° ${b.id}`);
      return json({ok: true});
    }
    case 'attestation': {
      if (b.decision === 'annuler') {
        await DB.prepare('UPDATE attestations SET annulee = 1, motif = ? WHERE id = ?').bind(msg || 'Annulée par le fondateur', b.id).run();
        await J('Attestation annulée', msg || '');
        return json({ok: true});
      }
      if (b.decision === 'delivrer') {
        const a = await DB.prepare("SELECT * FROM ambassadeurs WHERE compte_id = ? AND statut = 'accepte'").bind(b.id).first();
        const niveau = parseInt(b.niveau, 10);
        if (!a || !(niveau >= 1 && niveau <= 9)) return json({erreur: 'introuvable'}, 404);
        if (await DB.prepare('SELECT 1 FROM attestations WHERE compte_id = ? AND niveau = ? AND annulee = 0').bind(b.id, niveau).first()) return json({erreur: 'deja'}, 409);
        const n = ((await DB.prepare('SELECT COUNT(*) AS n FROM attestations').first()).n || 0) + 1;
        const numero = `SYX-ATT-${new Date(t).getUTCFullYear()}-${String(n).padStart(4, '0')}`, code = randCode(8);
        await DB.prepare('INSERT INTO attestations (compte_id, niveau, numero, code, delivree_le) VALUES (?, ?, ?, ?, ?)').bind(b.id, niveau, numero, code, t).run();
        const c = await compte(b.id);
        await ecrire(c,
          {sujet: 'Votre attestation d’ambassadeur SYX Africa', titre: 'Félicitations, votre attestation est prête', blocs: [
            `Félicitations, et merci pour votre engagement auprès des jeunes. Votre attestation d’ambassadeur de niveau ${niveau} vient de vous être délivrée.`,
            {recap: [['Numéro', numero], ['Code de vérification', code]], titre: 'Votre attestation'},
            'Vous pouvez la télécharger depuis votre espace. Toute personne peut en vérifier l’authenticité sur le site avec ce code.', espace().fr, msg]},
          {sujet: 'Your SYX Africa ambassador certificate', titre: 'Congratulations, your certificate is ready', blocs: [
            `Congratulations, and thank you for your commitment to young people. Your level ${niveau} ambassador certificate has just been issued.`,
            {recap: [['Number', numero], ['Verification code', code]], titre: 'Your certificate'},
            'You can download it from your space. Anyone can check that it is genuine on the site with this code.', espace().en, msg]});
        await J('Attestation délivrée', `${numero} · niveau ${niveau} · ${c.prenom}`);
        return json({ok: true, numero, code});
      }
      break;
    }
    case 'carte_equipe': {
      if (b.decision === 'annuler') {
        const x = await DB.prepare('SELECT code FROM cartes_equipe WHERE id = ?').bind(b.id).first();
        if (!x) return json({erreur: 'introuvable'}, 404);
        await DB.prepare('UPDATE cartes_equipe SET annulee = 1, motif = ? WHERE id = ?').bind(msg || 'Annulée par le fondateur', b.id).run();
        await J('Carte d\'équipe annulée', `${x.code}${msg ? ' · ' + msg : ''}`);
        return json({ok: true});
      }
      if (b.decision === 'delivrer') {
        const c = await compte(b.id);
        if (!c) return json({erreur: 'compte-inconnu'}, 404);
        const poste = POSTES[b.poste] ? b.poste : null, label = clean(b.poste_label, 80) || (poste ? POSTES[poste].label : ''); // intitulé modifiable par le fondateur
        const iso = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : null;
        const depuis = iso(b.depuis), jusqu = iso(b.jusqu_au);
        if (!label) return json({erreur: 'poste'}, 400);
        if (!depuis || !jusqu || jusqu < depuis) return json({erreur: 'dates'}, 400);
        let code; for (let i = 0; i < 8; i++) { code = `SYX-EQ-${randCode(6)}`; if (!await DB.prepare('SELECT 1 FROM cartes_equipe WHERE code = ?').bind(code).first()) break; }
        // Une seule carte valable à la fois : la précédente est remplacée
        await DB.prepare("UPDATE cartes_equipe SET annulee = 1, motif = 'Remplacée par une nouvelle carte' WHERE compte_id = ? AND annulee = 0").bind(c.id).run();
        // Nationalité (code pays à deux lettres), choisie par le fondateur, sinon le pays du compte
        const nat = /^[A-Z]{2}$/.test(String(b.nationalite || '')) ? b.nationalite : (/^[A-Z]{2}$/.test(c.pays || '') ? c.pays : null);
        const r = await DB.prepare('INSERT INTO cartes_equipe (compte_id, poste, poste_label, depuis, jusqu_au, code, delivree_le, nationalite) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(c.id, poste, label, depuis, jusqu, code, t, nat).run();
        await ecrire(c,
          {sujet: 'Votre carte de membre de l’équipe SYX Africa', titre: 'Votre carte de membre est prête', blocs: [
            'Merci pour votre engagement au sein de l’équipe. Le fondateur de SYX Africa vient de vous délivrer votre carte de membre.',
            {recap: [['Fonction', label], ['Numéro de carte', code]]},
            'Elle se trouve dans votre espace privé, rubrique « Mes documents ». Vous pouvez y ajouter votre photo et la télécharger.', espace(0, 0, '#attestation').fr,
            {petit: 'Elle n’est visible que par vous. Toute personne à qui vous la montrez peut la vérifier sur le site avec son numéro ou son QR code.'}, msg]},
          {sujet: 'Your SYX Africa team member card', titre: 'Your member card is ready', blocs: [
            'Thank you for your commitment to the team. The founder of SYX Africa has just issued your member card.',
            {recap: [['Role', label], ['Card number', code]]},
            'It is in your private space, in "My documents", where you can add your photo and download it.', espace(0, 0, '#attestation').en,
            {petit: 'Only you can see it. Anyone you show it to can check it on the site with its number or QR code.'}, msg]});
        await J('Carte d\'équipe délivrée', `${code} · ${label} · ${c.prenom} ${c.nom || ''}`);
        return json({ok: true, id: r.meta && r.meta.last_row_id, code});
      }
      break;
    }
    case 'attestation_equipe': {
      if (b.decision === 'annuler') {
        const x = await DB.prepare('SELECT numero FROM attestations_equipe WHERE id = ?').bind(b.id).first();
        if (!x) return json({erreur: 'introuvable'}, 404);
        await DB.prepare('UPDATE attestations_equipe SET annulee = 1, motif = ? WHERE id = ?').bind(msg || 'Annulée par le fondateur', b.id).run();
        await J('Attestation d\'équipe annulée', `${x.numero}${msg ? ' · ' + msg : ''}`);
        return json({ok: true});
      }
      if (b.decision === 'delivrer') {
        const c = await compte(b.id);
        if (!c) return json({erreur: 'compte-inconnu'}, 404);
        const poste = POSTES[b.poste] ? b.poste : null, label = clean(b.poste_label, 80) || (poste ? POSTES[poste].label : ''); // intitulé modifiable par le fondateur
        const iso = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : null;
        const debut = iso(b.debut), fin = iso(b.fin);
        if (!label) return json({erreur: 'poste'}, 400);
        if (!debut || (b.fin && !fin) || (fin && fin < debut)) return json({erreur: 'dates'}, 400);
        const engagement = ['benevole', 'stage', 'autre'].includes(b.engagement) ? b.engagement : 'benevole';
        const n = ((await DB.prepare('SELECT COUNT(*) AS n FROM attestations_equipe').first()).n || 0) + 1;
        const numero = `SYX-EQ-${new Date(t).getUTCFullYear()}-${String(n).padStart(4, '0')}`, code = randCode(8);
        const r = await DB.prepare('INSERT INTO attestations_equipe (compte_id, poste, poste_label, engagement, debut, fin, missions, lieu, numero, code, delivree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(c.id, poste, label, engagement, debut, fin, clean(b.missions, 600) || null, clean(b.lieu, 80) || null, numero, code, t).run();
        await ecrire(c,
          {sujet: 'Votre attestation de fonction SYX Africa', titre: 'Votre attestation de fonction est prête', blocs: [
            'Merci pour le travail accompli au sein de SYX Africa. Le fondateur vient de vous délivrer votre attestation de fonction.',
            {recap: [['Fonction', label], ['Numéro', numero], ['Code de vérification', code]]},
            'Elle se trouve dans votre espace privé, rubrique « Mes documents », où vous pouvez la consulter et l’enregistrer en PDF.', espace(0, 0, '#attestation').fr,
            {petit: 'Elle n’est visible que par vous. Toute personne à qui vous la montrez peut en vérifier l’authenticité sur le site avec le code imprimé dessus.'}, msg]},
          {sujet: 'Your SYX Africa certificate of role', titre: 'Your certificate of role is ready', blocs: [
            'Thank you for your work with SYX Africa. The founder has just issued your certificate of role.',
            {recap: [['Role', label], ['Number', numero], ['Verification code', code]]},
            'It is in your private space, in "My documents", where you can view it and save it as a PDF.', espace(0, 0, '#attestation').en,
            {petit: 'Only you can see it. Anyone you show it to can check that it is genuine on the site with the code printed on it.'}, msg]});
        await J('Attestation d\'équipe délivrée', `${numero} · ${label} · ${c.prenom} ${c.nom || ''}`);
        return json({ok: true, id: r.meta && r.meta.last_row_id, numero});
      }
      break;
    }
    case 'equipe': {
      if (b.decision === 'retirer') { await DB.prepare('DELETE FROM equipe WHERE compte_id = ?').bind(b.id).run(); await J('Accès retiré', `compte ${b.id}`); return json({ok: true}); }
      // Donner ou modifier un accès, à partir de l'e-mail d'un compte existant
      const c = b.id ? await compte(b.id) : await DB.prepare('SELECT * FROM comptes WHERE email = ?').bind(clean(b.email, 254).toLowerCase()).first();
      if (!c) return json({erreur: 'compte-inconnu'}, 404);
      const R = await rubriques(env, request);
      // Un poste (Responsable contenus, Modérateur…) ouvre son tableau de bord dans /espace ; les rubriques restent au choix du fondateur
      const poste = POSTES[b.poste] ? b.poste : null;
      const rubs = (Array.isArray(b.rubriques) ? b.rubriques : []).filter(r => r === '*' || R[r] || CORRECTIONS[r]);
      const role = ROLES.includes(b.role) ? b.role : 'contributeur', mode = b.mode === 'directe' && poste !== 'consultant' ? 'directe' : 'validation'; // un consultant ne publie jamais lui-même
      if (poste === 'consultant') {
        const n = await DB.prepare("SELECT COUNT(*) AS n FROM equipe WHERE poste = 'consultant' AND compte_id != ?").bind(c.id).first();
        if (n.n >= MAX_CONSULTANTS) return json({erreur: 'consultants-complet', detail: `les ${MAX_CONSULTANTS} places de consultant sont prises. Retirez d'abord l'accès de l'un d'eux.`}, 409);
      }
      // Tâches cochées une par une. Sans liste envoyée, le poste garde sa tâche d'origine
      const taches = Array.isArray(b.taches) ? Object.keys(POSTES).filter(k => b.taches.includes(k)) : null;
      if (!rubs.length && !(taches ? taches.length : poste)) return json({erreur: 'rubriques'}, 400);
      const prev = await DB.prepare('SELECT 1 FROM equipe WHERE compte_id = ?').bind(c.id).first();
      await DB.prepare(`INSERT INTO equipe (compte_id, role, rubriques, mode, ajoute_le, note, poste, taches) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(compte_id) DO UPDATE SET role = excluded.role, rubriques = excluded.rubriques, mode = excluded.mode, note = excluded.note, poste = excluded.poste, taches = excluded.taches`)
        .bind(c.id, role, JSON.stringify(rubs), mode, t, msg || null, poste, taches ? JSON.stringify(taches) : null).run();
      await J(prev ? 'Accès modifié' : 'Accès donné', `${c.prenom} (${c.email}) · ${poste ? POSTES[poste].label + ' · ' : ''}${role} · tâches : ${(taches || (poste ? [poste] : [])).join(', ') || 'aucune'} · ${rubs.join(', ') || 'aucune rubrique'} · ${mode}`);
      if (!prev) await ecrire(c,
        {sujet: 'Bienvenue dans l’équipe SYX Africa', titre: 'Bienvenue dans l’équipe', blocs: [
          'Nous sommes heureux de vous accueillir dans l’équipe SYX Africa, et nous vous remercions de votre engagement.',
          poste ? `Le fondateur vous confie le poste « ${POSTES[poste].label} ». Votre tableau de bord vous attend dans la rubrique « Mon poste » de votre espace.` : 'Le fondateur vous donne accès à la mise à jour de certaines rubriques du site.', msg,
          espace().fr]},
        {sujet: 'Welcome to the SYX Africa team', titre: 'Welcome to the team', blocs: [
          'We are glad to welcome you to the SYX Africa team, and we thank you for your commitment.',
          poste ? `The founder entrusts you with the role "${POSTES[poste].label}". Your dashboard is waiting for you in the "My role" section of your space.` : 'The founder gives you access to update some sections of the site.', msg,
          espace().en]});
      return json({ok: true});
    }
    case 'consultant': return actionFondateur({env, b, compte, ecrire, J});
    case 'bureau': return bureauFondateur({env, b, compte, ecrire, J});
    case 'fil': return actionFil({env, moi: FONDATEUR, droits: {groupes: {}, equipe: true}, b, prevenir: async () => {}});
    // La photo du fondateur, ou le retrait de celle d'un membre
    case 'photo': if (Number.isInteger(b.compte_id) && b.compte_id > 0) { await J('Photo de profil retirée', `compte ${b.compte_id}`); return enregistrePhoto(DB, b.compte_id, null); } return enregistrePhoto(DB, 0, b.image);
    case 'proposition': {
      const p = await DB.prepare('SELECT * FROM propositions WHERE id = ?').bind(b.id).first();
      if (!p || p.statut !== 'en_attente') return json({erreur: 'introuvable'}, 404);
      if (b.decision === 'refuser' || (b.decision === 'traitee' && p.action === 'correction')) {
        await DB.prepare('UPDATE propositions SET statut = ?, decide_le = ?, message = ? WHERE id = ?').bind(b.decision === 'refuser' ? 'refusee' : 'publiee', t, msg || null, p.id).run();
        if (b.decision === 'traitee') await creditAmb(DB, p, CORRECTIONS[p.rubrique] || ((await rubriques(env, request))[p.rubrique] || {}).label || p.rubrique, t);
        await J(b.decision === 'refuser' ? 'Proposition refusée' : 'Correction traitée', `${p.rubrique} · n° ${p.id}`);
        return json({ok: true});
      }
      if (b.decision === 'publier') {
        if (!canPublish(env)) return json({erreur: 'sans-github'}, 503);
        const R = (await rubriques(env, request))[p.rubrique];
        if (!R) return json({erreur: 'rubrique'}, 400);
        const c = await compte(p.compte_id);
        // Le fondateur peut corriger la fiche avant de la publier
        const prop = {...p, apres: b.apres ? JSON.stringify(b.apres) : p.apres};
        try {
          const url = await publishChange(env, R.file, d => applyProposal(d, prop, R.fields), `${R.label} : ${p.action} proposée par ${c ? c.prenom : 'un membre'}, validée par le fondateur`);
          await DB.prepare("UPDATE propositions SET statut = 'publiee', decide_le = ?, message = ?, commit_url = ?, apres = ? WHERE id = ?").bind(t, msg || null, url, prop.apres, p.id).run();
          await creditAmb(DB, p, R.label, t);
          await J('Proposition publiée', `${R.label} · ${p.action} · proposée par ${c ? c.prenom : '?'}`);
          return json({ok: true, url});
        } catch (e) { return json({erreur: 'publication', detail: e.message}, 502); }
      }
      break;
    }
    case 'supprimer': {
      // Un compte (id) ou plusieurs (ids), 100 au plus à la fois. L'interface demande de taper SUPPRIMER avant d'envoyer.
      const ids = [...new Set((Array.isArray(b.ids) ? b.ids : [b.id]).map(Number).filter(n => Number.isInteger(n) && n > 0))].slice(0, 100);
      if (!ids.length || b.confirmation !== 'SUPPRIMER') break;
      await ensureOrg(DB);
      const faits = [];
      for (const id of ids) {
        const c = await compte(id); if (!c) continue;
        const org = await DB.prepare('SELECT nom FROM organisations WHERE compte_id = ?').bind(id).first();
        const amb = await DB.prepare('SELECT code FROM ambassadeurs WHERE compte_id = ?').bind(id).first();
        await DB.batch(effacer(DB, c));
        await effacerTraces(DB, c);
        faits.push(id);
        await J('Compte supprimé', `${[c.prenom, c.nom].filter(Boolean).join(' ')} (${c.email})${org ? ' · organisation ' + org.nom : ''}${amb && amb.code ? ' · ambassadeur ' + amb.code : ''}`);
      }
      if (!faits.length) return json({erreur: 'introuvable'}, 404);
      return json({ok: true, supprimes: faits.length});
    }
    case 'avis_site': {
      const a = await DB.prepare('SELECT * FROM avis_site WHERE id = ?').bind(b.id).first();
      if (!a) return json({erreur: 'introuvable'}, 404);
      if (b.decision === 'effacer') {
        await DB.prepare('DELETE FROM avis_site WHERE id = ?').bind(a.id).run();
        await J('Avis effacé', `n° ${a.id}`);
        return json({ok: true});
      }
      if (a.statut !== 'nouveau') return json({erreur: 'introuvable'}, 404);
      if (b.decision === 'garder') {
        await DB.prepare("UPDATE avis_site SET statut = 'garde', decide_le = ? WHERE id = ?").bind(t, a.id).run();
        await J('Avis gardé sans publication', `${a.prenom} · n° ${a.id}`);
        return json({ok: true});
      }
      if (b.decision === 'publier') {
        if (!a.accord) return json({erreur: 'sans-accord'}, 403);
        if (!canPublish(env)) return json({erreur: 'sans-github'}, 503);
        // Le fondateur peut corriger une faute avant de publier. Un avis écrit en anglais s'affiche tel quel dans les deux langues.
        const texte = cleanLong(b.texte, 600) || a.texte;
        const fiche = {prenom: a.prenom, pays: a.pays, texte_fr: texte, ...(a.langue === 'en' ? {texte_en: texte} : {})};
        try {
          const url = await publishChange(env, 'data/temoignages.json', d => { if (!Array.isArray(d.liste)) d.liste = []; d.liste.unshift(fiche); }, 'Témoignages : avis d\'un visiteur, validé par le fondateur');
          await DB.prepare("UPDATE avis_site SET statut = 'publie', decide_le = ?, texte = ? WHERE id = ?").bind(t, texte, a.id).run();
          await J('Avis publié', `${a.prenom} · n° ${a.id}`);
          return json({ok: true, url});
        } catch (e) { return json({erreur: 'publication', detail: e.message}, 502); }
      }
      break;
    }
    case 'participation': {
      const p = await DB.prepare('SELECT * FROM participations WHERE id = ?').bind(b.id).first();
      if (!p) return json({erreur: 'introuvable'}, 404);
      const d = JSON.parse(p.donnees), nom = d.nom && p.type === 'mentor' ? d.nom : p.type === 'ecole' ? d.ecole : d.prenom || d.titre || d.nom || 'Visiteur';
      const statut = (st, m = msg) => DB.prepare('UPDATE participations SET statut = ?, message = ?, decide_le = ? WHERE id = ?').bind(st, m || null, t, p.id).run();
      if (b.decision === 'effacer') {
        await DB.prepare('DELETE FROM participations WHERE id = ?').bind(p.id).run();
        await J('Envoi effacé', `${p.type} · n° ${p.id}`);
        return json({ok: true});
      }
      if (p.type === 'mentor' && p.statut === 'accepte' && b.decision === 'retirer') {
        await statut('retire'); await J('Mentor retiré', nom);
        return json({ok: true});
      }
      if (p.statut !== 'nouveau') return json({erreur: 'introuvable'}, 404);
      if (p.type === 'message' && b.decision === 'repondre') {
        const reponse = cleanLong(b.reponse, 5000), en = p.langue === 'en', sujet = en ? 'Your message to SYX Africa' : 'Votre message à SYX Africa';
        if (!reponse) return json({erreur: 'champs', detail: 'écrivez d\'abord votre réponse'}, 400);
        if (!p.email) return json({erreur: 'contact', detail: 'cette personne n\'a pas laissé d\'e-mail'}, 400);
        const m = lettre(env, {en, titre: en ? 'Our reply to your message' : 'Notre réponse à votre message', salut: salut(d.nom, en), blocs: [reponse, {petit: `${en ? 'Your message:' : 'Votre message :'}\n${d.message}`}], banniere: false});
        // Le message n'est marqué « répondu » que si l'e-mail est vraiment parti
        const parti = await sendMail(env, p.email, sujet, m.text, m.html, CONTACT).catch(() => false);
        if (!parti) return json({erreur: 'mail', detail: 'l\'e-mail n\'est pas parti. Votre texte est toujours là : réessayez dans un moment.'}, 502);
        await statut('repondu', reponse); await J('Message répondu', nom);
        return json({ok: true});
      }
      if (p.type === 'mentor' && (b.decision === 'accepter' || b.decision === 'refuser')) {
        const oui = b.decision === 'accepter';
        // Des mineurs utilisent le site : pas d'accord sans vérification déclarée de l'identité et du parcours
        if (oui && b.verifie !== true) return json({erreur: 'a-verifier', detail: 'cochez d\'abord la vérification de l\'identité et du parcours'}, 400);
        await statut(oui ? 'accepte' : 'refuse');
        await J(oui ? 'Mentor accepté' : 'Mentor refusé', nom);
        const c = {email: p.email, langue: p.langue, prenom: d.nom};
        const envoye = p.email ? await (oui ? ecrire(c,
          {sujet: 'Votre candidature de mentor est acceptée', titre: 'Bienvenue parmi les mentors', blocs: ['Merci pour votre candidature. Nous avons le plaisir de vous annoncer qu’elle est acceptée.', msg, 'Nous vous écrirons lorsqu’un jeune aura besoin de votre aide. Vos coordonnées restent privées.', {avis: 'Pour rappel, un mentor ne demande jamais d’argent ni de service en échange de son aide.'}]},
          {sujet: 'Your mentor application has been accepted', titre: 'Welcome to our mentors', blocs: ['Thank you for your application. We are pleased to tell you that it has been accepted.', msg, 'We will write to you when a young person needs your help. Your contact details stay private.', {avis: 'As a reminder, a mentor never asks for money or favours in return for their help.'}]})
          : ecrire(c,
          {sujet: 'Votre candidature de mentor', titre: 'Merci pour votre candidature', blocs: ['Merci sincèrement pour votre candidature et pour l’intérêt que vous portez aux jeunes. Après examen, nous ne pouvons pas la retenir pour le moment.', msg]},
          {sujet: 'Your mentor application', titre: 'Thank you for your application', blocs: ['Thank you sincerely for your application and for your interest in young people. After careful review, we are unable to accept it at this time.', msg]})).catch(() => false) : false;
        return json({ok: true, envoye: !!envoye});
      }
      if (p.type === 'temoignage' && b.decision === 'publier') {
        if (b.verifie !== true) return json({erreur: 'a-verifier', detail: 'cochez d\'abord la vérification de la réussite'}, 400);
        if (!canPublish(env)) return json({erreur: 'sans-github'}, 503);
        const texte = cleanLong(b.texte, 3500), conseil = cleanLong(b.conseil, 800), en = p.langue === 'en';
        if (!texte) return json({erreur: 'champs'}, 400);
        const annee = /^20\d{2}$/.test(String(b.annee || '')) ? Number(b.annee) : null;
        const fiche = {prenom: d.anonyme ? 'Anonyme' : d.prenom, pays: d.pays, programme: d.quoi, ...(annee ? {annee} : {}), texte_fr: texte, ...(en ? {texte_en: texte} : {}), ...(conseil ? {conseil_fr: conseil, ...(en ? {conseil_en: conseil} : {})} : {})};
        try {
          const url = await publishChange(env, 'data/temoignages.json', x => { if (!Array.isArray(x.liste)) x.liste = []; x.liste.unshift(fiche); }, 'Témoignages : parcours vérifié et validé par le fondateur');
          await statut('publie'); await J('Témoignage publié', fiche.prenom);
          return json({ok: true, url});
        } catch (e) { return json({erreur: 'publication', detail: e.message}, 502); }
      }
      if (p.type === 'opportunite' && b.decision === 'publier') {
        // La fiche préremplie depuis l'envoi, relue et complétée par le fondateur, devient une offre de la rubrique choisie
        if (b.verifie !== true) return json({erreur: 'a-verifier', detail: 'cochez d\'abord la vérification de la source officielle'}, 400);
        const R = RUB_OPP.includes(b.rubrique) ? (await rubriques(env, request))[b.rubrique] : null;
        if (!R) return json({erreur: 'rubrique'}, 400);
        const fiche = cleanItem(R.fields, b.fiche), manque = missingFields(R.fields, fiche);
        if (manque.length) return json({erreur: 'champs', detail: 'à remplir : ' + manque.join(', ')}, 400);
        if (fiche.lien && !/^https?:\/\/[^\s"'<>]+$/i.test(fiche.lien)) return json({erreur: 'lien', detail: 'le lien officiel doit commencer par https://'}, 400);
        if (!canPublish(env)) return json({erreur: 'sans-github'}, 503);
        try {
          const url = await publishChange(env, R.file, x => { if (!Array.isArray(x.liste)) throw new Error('liste absente'); if (fiche.lien && x.liste.some(y => y.lien === fiche.lien)) throw new Error('une offre avec ce lien existe déjà dans cette rubrique'); x.liste.unshift(fiche); }, `${R.label} : opportunité proposée par un visiteur, validée par le fondateur`);
          await statut('publie'); await J('Opportunité publiée', `${R.label} · ${nom}`);
          return json({ok: true, url});
        } catch (e) { return json({erreur: 'publication', detail: e.message}, 502); }
      }
      if (p.type === 'ecole' && b.decision === 'publier') {
        // Rien ne paraît sans vérification déclarée : n'importe qui peut remplir le formulaire au nom d'une école
        if (b.verifie !== true) return json({erreur: 'a-verifier', detail: 'cochez d\'abord la vérification auprès de l\'école'}, 400);
        const f = {...ficheEcole({...(b.fiche || {}), ecole: d.ecole, pays: d.pays}), le: new Date(t).toISOString().slice(0, 10)};
        if (!f.filieres) return json({erreur: 'champs', detail: 'les filières sont à remplir'}, 400);
        if (!canPublish(env)) return json({erreur: 'sans-github'}, 503);
        Object.keys(f).forEach(k => { if (!f[k]) delete f[k]; });
        if (d.nouvelle) f.nouvelle = true;
        try {
          const url = await publishChange(env, 'data/ecoles-fiches.json', x => { const L = Array.isArray(x.liste) ? x.liste : [], meme = y => y.pays === f.pays && y.ecole === f.ecole; if (L.some(y => meme(y) && y.nouvelle)) f.nouvelle = true; x.liste = [f, ...L.filter(y => !meme(y))]; }, 'Écoles : fiche complétée par une école, vérifiée par le fondateur');
          await statut('publie'); await J('Fiche d\'école publiée', nom);
          const c = {email: p.email, langue: p.langue, prenom: d.nom};
          const envoye = p.email ? await ecrire(c,
            {sujet: 'La fiche de votre école est en ligne', titre: 'Votre fiche est en ligne', blocs: [`Merci. Les informations que vous avez envoyées pour ${d.ecole} ont été vérifiées. Elles apparaîtront sur SYX Africa dans quelques minutes.`, {bouton: ['Voir l’annuaire', `${site}/#ecoles`]}, 'Pour les mettre à jour, remplissez de nouveau le formulaire depuis la fiche de votre école.']},
            {sujet: 'Your school’s page is online', titre: 'Your page is online', blocs: [`Thank you. The information you sent for ${d.ecole} has been checked. It will appear on SYX Africa in a few minutes.`, {bouton: ['See the directory', `${site}/#ecoles`]}, 'To update it, fill in the form again from your school’s page.']}).catch(() => false) : false;
          return json({ok: true, url, envoye: !!envoye});
        } catch (e) { return json({erreur: 'publication', detail: e.message}, 502); }
      }
      if (p.type !== 'mentor' && (b.decision === 'traiter' || b.decision === 'classer')) {
        await statut(b.decision === 'traiter' ? 'traite' : 'classe'); await J(b.decision === 'traiter' ? 'Opportunité ajoutée' : 'Envoi classé', nom);
        return json({ok: true});
      }
      break;
    }
    case 'signalement': {
      const to = b.decision === 'traite' ? 'traite' : b.decision === 'classe' ? 'classe' : null;
      if (!to) break;
      await DB.prepare("UPDATE signalements SET statut = ?, decide_le = ?, message = ? WHERE id = ?").bind(to, t, msg || null, b.id).run();
      await J(to === 'traite' ? 'Signalement traité' : 'Signalement classé', `n° ${b.id}${msg ? ' · ' + msg : ''}`);
      return json({ok: true});
    }
  }
  return json({erreur: 'action'}, 400);
}
