// Espace fondateur : toutes les décisions.
//  candidature   accepter ou refuser une candidature d'ambassadeur (l'acceptation crée la carte et son code)
//  ambassadeur   suspendre ou réactiver un ambassadeur
//  contribution  valider ou refuser une contribution déclarée
//  attestation   délivrer une attestation (niveau) ou l'annuler
//  equipe        donner, modifier ou retirer un accès à des rubriques
//  proposition   publier ou refuser une proposition de modification
//  signalement   clore un signalement d'offre (traité : l'offre a été corrigée ou retirée ; classé : sans suite)
//  compte        supprimer un compte (jeune, organisation, ambassadeur) et ses données, à la demande de la personne ou pour un compte de test

import {json, ensure, adminCheck, readBody, now, clean, randCode, sendMail, rubriques, CORRECTIONS, canPublish, publishChange, applyProposal, logJ, POSTES} from '../_base.js';

const ROLES = ['contributeur', 'gestionnaire'];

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
        await sendMail(env, c.email, 'Bienvenue parmi les ambassadeurs SYX Africa',
          `Bonjour ${c.prenom},\n\nVotre candidature au programme Ambassadeurs est acceptée.${msg ? '\n\n' + msg : ''}\n\nVotre code d'ambassadeur : ${code}\nVotre lien de parrainage : ${site}/?ref=${code}\n\nVotre carte, vos filleuls et vos points sont dans votre espace : ${site}/espace/\n\nRappel : un ambassadeur ne demande jamais d'argent.`);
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
          await J('Proposition publiée', `${R.label} · ${p.action} · proposée par ${c ? c.prenom : '?'}`);
          return json({ok: true, url});
        } catch (e) { return json({erreur: 'publication', detail: e.message}, 502); }
      }
      break;
    }
    case 'compte': {
      if (b.decision !== 'supprimer') break;
      const c = await compte(b.id);
      if (!c) return json({erreur: 'introuvable'}, 404);
      const id = c.id;
      await DB.batch([
        DB.prepare('DELETE FROM sessions WHERE compte_id = ?').bind(id),
        DB.prepare('DELETE FROM visites WHERE compte_id = ?').bind(id),
        DB.prepare('DELETE FROM contributions WHERE compte_id = ?').bind(id),
        DB.prepare('DELETE FROM ambassadeurs WHERE compte_id = ?').bind(id),
        DB.prepare('UPDATE attestations SET annulee = 1, motif = ? WHERE compte_id = ?').bind('Compte supprimé', id),
        DB.prepare('DELETE FROM equipe WHERE compte_id = ?').bind(id),
        DB.prepare('DELETE FROM avis WHERE compte_id = ?').bind(id),
        DB.prepare('DELETE FROM codes WHERE email = ?').bind(c.email),
        DB.prepare('DELETE FROM comptes WHERE id = ?').bind(id)
      ]);
      // Tables créées au premier usage (espace membre, organisations, alertes) : absentes sur certaines bases
      for (const [sql, v] of [['DELETE FROM espace_donnees WHERE compte_id = ?', id], ['DELETE FROM organisations WHERE compte_id = ?', id],
        ['DELETE FROM une WHERE compte_id = ?', id], ["DELETE FROM alertes WHERE canal = 'email' AND contact = ?", c.email]]) {
        try { await DB.prepare(sql).bind(v).run(); } catch (e) {}
      }
      await J('Compte supprimé', `${[c.prenom, c.nom].filter(Boolean).join(' ')} · ${c.email}${msg ? ' · ' + msg : ''}`);
      return json({ok: true});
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
