// Espace fondateur : revenus, abonnés Premium, partenaires, journal, évolution et réglages des notifications.
// GET lit tout ; POST enregistre une modification ({quoi: ...}).

import {json, ensure, adminCheck, readBody, now, clean, cleanLong, logJ, getReglages, NOTIF_DEFAUT, debutCompteur} from '../_base.js';
import {suiviPremium} from '../premium/_suivi.js';

const SOURCES = ['premium', 'sponsor', 'don', 'service', 'subvention', 'autre'];
const PSTAT = ['preinscrit', 'actif', 'expire', 'annule'];
const TYPES = ['ecole', 'employeur', 'sponsor', 'media', 'institution', 'ong', 'autre'];
const ETAPES = ['a_contacter', 'contacte', 'repondu', 'discussion', 'signe', 'refuse'];
const ETL = {a_contacter: 'à contacter', contacte: 'contacté', repondu: 'a répondu', discussion: 'en discussion', signe: 'signé', refuse: 'refusé'};
const PSL = {preinscrit: 'préinscrit', actif: 'actif', expire: 'expiré', annule: 'annulé'};
const day = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : null;

export async function onRequestGet({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  await ensure(env.DB);
  const DB = env.DB, t = now();
  const since = new Date(t - 12 * 7 * 864e5).toISOString().slice(0, 10);
  const since90 = new Date(t - 90 * 864e5).toISOString().slice(0, 10);
  // Semaines commençant le lundi : on recule de 6 jours, puis on avance au lundi suivant (ou au jour même).
  const [rev, prem, part, jour, visW, comW, ambW, pays, revM] = await DB.batch([
    DB.prepare('SELECT * FROM revenus ORDER BY jour DESC, id DESC LIMIT 300'),
    DB.prepare('SELECT * FROM premium ORDER BY (statut = \'preinscrit\') DESC, cree_le DESC LIMIT 500'),
    DB.prepare('SELECT * FROM partenaires ORDER BY maj DESC'),
    DB.prepare('SELECT * FROM journal ORDER BY ts DESC LIMIT 300'),
    DB.prepare(`SELECT date(jour, '-6 days', 'weekday 1') AS semaine, COUNT(DISTINCT visiteur || jour) AS n FROM visites_confirmees WHERE type = 'vue' AND jour >= ? GROUP BY 1 ORDER BY 1`).bind(since),
    DB.prepare(`SELECT date(jour_inscription, '-6 days', 'weekday 1') AS semaine, COUNT(*) AS n FROM comptes WHERE jour_inscription >= ? GROUP BY 1 ORDER BY 1`).bind(since),
    DB.prepare(`SELECT date(accepte_le / 1000, 'unixepoch', '-6 days', 'weekday 1') AS semaine, COUNT(*) AS n FROM ambassadeurs WHERE accepte_le IS NOT NULL AND accepte_le >= ? GROUP BY 1 ORDER BY 1`).bind(t - 12 * 7 * 864e5),
    DB.prepare(`SELECT COALESCE(pays, 'XX') AS pays, COUNT(DISTINCT visiteur || jour) AS n FROM visites_confirmees WHERE type = 'vue' AND jour >= ? GROUP BY 1 ORDER BY n DESC`).bind(since90),
    DB.prepare(`SELECT substr(jour, 1, 7) AS mois, source, SUM(montant) AS montant FROM revenus WHERE jour >= ? GROUP BY 1, 2 ORDER BY 1`).bind(new Date(t - 400 * 864e5).toISOString().slice(0, 10))
  ]);
  return json({etat: 'ok', revenus: rev.results, revenusParMois: revM.results, premium: prem.results, partenaires: part.results, journal: jour.results,
    evolution: {visites: visW.results, comptes: comW.results, ambassadeurs: ambW.results}, paysVisiteurs: pays.results, filtreDepuis: (await debutCompteur(DB)).depuis,
    reglages: await getReglages(env), whatsapp: !!(env.CALLMEBOT_PHONE && env.CALLMEBOT_KEY), email: !!(env.ADMIN_EMAIL && env.BREVO_API_KEY)});
}

export async function onRequestPost({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  const [b, err] = await readBody(request); if (err) return err;
  await ensure(env.DB);
  const DB = env.DB, t = now(), id = Number.isInteger(b.id) ? b.id : null;
  const J = (a, d) => logJ(env, 'Fondateur', a, d);
  switch (b.quoi) {
    case 'revenu': {
      const jour = day(b.jour), montant = Math.round(Number(b.montant)), source = SOURCES.includes(b.source) ? b.source : 'autre', libelle = clean(b.libelle, 160);
      if (!jour || !Number.isFinite(montant) || montant <= 0 || !libelle) return json({erreur: 'champs'}, 400);
      if (id) await DB.prepare('UPDATE revenus SET jour = ?, source = ?, libelle = ?, montant = ?, devise = ?, note = ? WHERE id = ?').bind(jour, source, libelle, montant, clean(b.devise, 8) || 'FCFA', clean(b.note, 300) || null, id).run();
      else await DB.prepare('INSERT INTO revenus (jour, source, libelle, montant, devise, note, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(jour, source, libelle, montant, clean(b.devise, 8) || 'FCFA', clean(b.note, 300) || null, t).run();
      await J(id ? 'Encaissement modifié' : 'Encaissement ajouté', `${libelle} · ${montant} ${clean(b.devise, 8) || 'FCFA'}`);
      return json({ok: true});
    }
    case 'revenu-suppr': await DB.prepare('DELETE FROM revenus WHERE id = ?').bind(id).run(); await J('Encaissement supprimé', `n° ${id}`); return json({ok: true});
    case 'premium': {
      const nom = clean(b.nom, 120); if (!nom) return json({erreur: 'champs'}, 400);
      const v = [nom, clean(b.email, 254).toLowerCase() || null, clean(b.telephone, 40) || null, clean(b.pays, 60) || null, clean(b.formule, 40) || null, PSTAT.includes(b.statut) ? b.statut : 'preinscrit', day(b.debut), day(b.fin), clean(b.note, 300) || null];
      let pid = id;
      if (id) await DB.prepare('UPDATE premium SET nom = ?, email = ?, telephone = ?, pays = ?, formule = ?, statut = ?, debut = ?, fin = ?, note = ? WHERE id = ?').bind(...v, id).run();
      else pid = (await DB.prepare('INSERT INTO premium (nom, email, telephone, pays, formule, statut, debut, fin, note, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(...v, t).run()).meta.last_row_id;
      await J(id ? 'Abonné Premium modifié' : 'Abonné Premium ajouté', `${nom} · ${PSL[v[5]]}`);
      /* Accès ouvert : ses alertes Premium partent tout de suite (premier message), puis chaque matin */
      const suivi = v[5] === 'actif' && pid ? await suiviPremium(env, {seul: pid}).catch(() => null) : null;
      return json({ok: true, alertes_premium: suivi ? suivi.envoyes : 0});
    }
    case 'premium-suppr': await DB.prepare('DELETE FROM premium WHERE id = ?').bind(id).run(); await J('Abonné Premium supprimé', `n° ${id}`); return json({ok: true});
    case 'partenaire': {
      const nom = clean(b.nom, 160); if (!nom) return json({erreur: 'champs'}, 400);
      const statut = ETAPES.includes(b.statut) ? b.statut : 'a_contacter';
      const v = [nom, TYPES.includes(b.type) ? b.type : 'autre', clean(b.contact, 120) || null, clean(b.email, 254) || null, clean(b.telephone, 40) || null, clean(b.pays, 60) || null, statut, clean(b.prochaine_action, 200) || null, day(b.relance), Number.isFinite(Number(b.montant)) && Number(b.montant) > 0 ? Math.round(Number(b.montant)) : null, cleanLong(b.notes, 3000) || null, t];
      let prev = null;
      if (id) { prev = await DB.prepare('SELECT statut FROM partenaires WHERE id = ?').bind(id).first(); await DB.prepare('UPDATE partenaires SET nom = ?, type = ?, contact = ?, email = ?, telephone = ?, pays = ?, statut = ?, prochaine_action = ?, relance = ?, montant = ?, notes = ?, maj = ? WHERE id = ?').bind(...v, id).run(); }
      else await DB.prepare('INSERT INTO partenaires (nom, type, contact, email, telephone, pays, statut, prochaine_action, relance, montant, notes, maj, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(...v, t).run();
      await J(!id ? 'Partenaire ajouté' : prev && prev.statut !== statut ? 'Partenaire : nouvelle étape' : 'Partenaire modifié', `${nom} · ${ETL[statut]}`);
      return json({ok: true});
    }
    case 'partenaire-suppr': await DB.prepare('DELETE FROM partenaires WHERE id = ?').bind(id).run(); await J('Partenaire supprimé', `n° ${id}`); return json({ok: true});
    // Compteur de visites : les visites d'avant cette heure sont masquées, jamais effacées
    case 'compteur-zero':
      await DB.prepare("INSERT INTO reglages (cle, valeur) VALUES ('compteur_zero', ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur").bind(String(t)).run();
      await J('Compteur de visites remis à zéro'); return json({ok: true});
    case 'compteur-retour':
      await DB.prepare("DELETE FROM reglages WHERE cle = 'compteur_zero'").run();
      await J('Visites d\'avant la remise à zéro affichées de nouveau'); return json({ok: true});
    case 'reglages': {
      const stmts = Object.keys(NOTIF_DEFAUT).filter(k => k in (b.valeurs || {})).map(k => DB.prepare('INSERT INTO reglages (cle, valeur) VALUES (?, ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur').bind(k, b.valeurs[k] ? '1' : '0'));
      if (stmts.length) await DB.batch(stmts);
      await J('Notifications modifiées', Object.entries(b.valeurs || {}).map(([k, v]) => `${k.replace('notif_', '')} ${v ? 'oui' : 'non'}`).join(', '));
      return json({ok: true});
    }
  }
  return json({erreur: 'action'}, 400);
}
