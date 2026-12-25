// Espace fondateur : toutes les décisions.
//  candidature   accepter ou refuser une candidature d'ambassadeur (l'acceptation crée la carte et son code)
//  ambassadeur   suspendre ou réactiver un ambassadeur
//  contribution  valider ou refuser une contribution déclarée
//  attestation   délivrer une attestation (niveau) ou l'annuler
//  carte_equipe  délivrer la carte de membre d'un membre de l'équipe (poste, validité) ou l'annuler
//  attestation_equipe  délivrer l'attestation de fonction d'un membre de l'équipe (poste, dates) ou l'annuler
//  equipe        donner, modifier ou retirer un accès à des rubriques
//  proposition   publier ou refuser une proposition de modification
//  signalement   clore un signalement d'offre (traité : l'offre a été corrigée ou retirée ; classé : sans suite)
//  supprimer     supprimer définitivement un ou plusieurs comptes (membre, organisation, ambassadeur) et tout ce qui s'y rattache

import {ensureOrg} from '../organisation/_org.js';
import {json, ensure, adminCheck, readBody, now, clean, randCode, sendMail, rubriques, CORRECTIONS, canPublish, publishChange, applyProposal, logJ, POSTES} from '../_base.js';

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
  const DB = env.DB, t = now(), site = new URL(request.url).origin;
  const msg = clean(b.message, 1000);
  const compte = id => DB.prepare('SELECT * FROM comptes WHERE id = ?').bind(id).first();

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
        await sendMail(env, c.email, 'Bienvenue parmi les ambassadeurs SYX Africa',
          `Bonjour ${c.prenom},\n\nVotre candidature au programme Ambassadeurs est acceptée.${msg ? '\n\n' + msg : ''}\n\nVotre code d'ambassadeur : ${code}\nVotre lien de parrainage : ${site}/?ref=${code}\n\nVotre carte, vos filleuls et vos points sont dans votre espace : ${site}/espace/${acces ? '\n\nVous pouvez aussi mettre à jour les événements, portes ouvertes et écoles de votre pays depuis la rubrique « Contribuer » de votre espace. Chaque mise à jour publiée après validation vous rapporte les points d\'une contribution.' : ''}\n\nRappel : un ambassadeur ne demande jamais d'argent.`);
        await J('Ambassadeur accepté', `${c.prenom} ${c.nom || ''} · ${code}`);
        return json({ok: true, code});
      }
      if (b.decision === 'refuser') {
        await DB.prepare("UPDATE ambassadeurs SET statut = 'refuse', decide_le = ?, message = ? WHERE compte_id = ?").bind(t, msg || null, b.id).run();
        await sendMail(env, c.email, 'Votre candidature au programme Ambassadeurs',
          `Bonjour ${c.prenom},\n\nMerci pour votre candidature au programme Ambassadeurs de SYX Africa. Nous ne pouvons pas l'accepter pour le moment.${msg ? '\n\n' + msg : ''}\n\nVous pourrez proposer une nouvelle candidature plus tard depuis votre espace.`);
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
        await sendMail(env, c.email, 'Votre attestation d\'ambassadeur SYX Africa',
          `Bonjour ${c.prenom},\n\nFélicitations : votre attestation de niveau ${niveau} vient d'être délivrée.\n\nNuméro : ${numero}\nCode de vérification : ${code}\n\nVous pouvez la télécharger depuis votre espace : ${site}/espace/\nToute personne peut la vérifier sur le site avec ce code.${msg ? '\n\n' + msg : ''}`);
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
        await sendMail(env, c.email, 'Votre carte de membre de l\'équipe SYX Africa',
          `Bonjour ${c.prenom},\n\nLe fondateur de SYX Africa vient de vous délivrer votre carte de membre de l'équipe : ${label}.\n\nNuméro de carte : ${code}\n\nElle est dans votre espace privé, rubrique « Mes documents », où vous pouvez ajouter votre photo et la télécharger : ${site}/espace/#attestation\nElle n'est visible que par vous. Toute personne à qui vous la montrez peut la vérifier sur le site avec son numéro ou son QR code.${msg ? '\n\n' + msg : ''}`);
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
        await sendMail(env, c.email, 'Votre attestation de fonction SYX Africa',
          `Bonjour ${c.prenom},\n\nLe fondateur de SYX Africa vient de vous délivrer votre attestation de fonction : ${label}.\n\nNuméro : ${numero}\n\nElle est dans votre espace privé, rubrique « Mon attestation », où vous pouvez la voir et l'enregistrer en PDF : ${site}/espace/#attestation\nElle n'est visible que par vous. Toute personne à qui vous la montrez peut en vérifier l'authenticité sur le site avec le code de vérification imprimé dessus (${code}).${msg ? '\n\n' + msg : ''}`);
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
      const role = ROLES.includes(b.role) ? b.role : 'contributeur', mode = b.mode === 'directe' ? 'directe' : 'validation';
      if (!rubs.length && !poste) return json({erreur: 'rubriques'}, 400);
      const prev = await DB.prepare('SELECT 1 FROM equipe WHERE compte_id = ?').bind(c.id).first();
      await DB.prepare(`INSERT INTO equipe (compte_id, role, rubriques, mode, ajoute_le, note, poste) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(compte_id) DO UPDATE SET role = excluded.role, rubriques = excluded.rubriques, mode = excluded.mode, note = excluded.note, poste = excluded.poste`)
        .bind(c.id, role, JSON.stringify(rubs), mode, t, msg || null, poste).run();
      await J(prev ? 'Accès modifié' : 'Accès donné', `${c.prenom} (${c.email}) · ${poste ? POSTES[poste].label + ' · ' : ''}${role} · ${rubs.join(', ') || 'aucune rubrique'} · ${mode}`);
      if (!prev) await sendMail(env, c.email, 'Vous rejoignez l\'équipe SYX Africa',
        `Bonjour ${c.prenom},\n\n${poste ? `Le fondateur de SYX Africa vous confie le poste « ${POSTES[poste].label} ». Votre tableau de bord vous attend dans « Mon poste ».` : 'Le fondateur de SYX Africa vous donne accès à la mise à jour de certaines rubriques du site.'}${msg ? '\n\n' + msg : ''}\n\nOuvrez votre espace pour commencer : ${site}/espace/`);
      return json({ok: true});
    }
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
        // Tables créées au premier usage : elles peuvent ne pas exister encore
        try { await DB.prepare('DELETE FROM espace_donnees WHERE compte_id = ?').bind(id).run(); } catch (e) {}
        try { await DB.prepare("DELETE FROM alertes WHERE canal = 'email' AND contact = ?").bind(c.email).run(); } catch (e) {}
        faits.push(id);
        await J('Compte supprimé', `${[c.prenom, c.nom].filter(Boolean).join(' ')} (${c.email})${org ? ' · organisation ' + org.nom : ''}${amb && amb.code ? ' · ambassadeur ' + amb.code : ''}`);
      }
      if (!faits.length) return json({erreur: 'introuvable'}, 404);
      return json({ok: true, supprimes: faits.length});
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
