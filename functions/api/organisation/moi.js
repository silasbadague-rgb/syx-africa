// Espace des organisations : la fiche de l'organisation connectée, ses publications et ses demandes « À la une ».
// GET pour tout lire ; POST pour créer ou modifier la fiche de l'organisation.
// La connexion se fait avec le même compte que « Mon espace » (/api/compte/connexion).

import {json, readBody, readSession, now, clean, cleanLong, validEmail, notify, logJ} from '../_base.js';
import {ensureOrg, TYPES_ORG, ORG_SQL, orgOut, ETAT, safeUrl, offresOrg} from './_org.js';

const titreDe = (rub, apres) => { try { const a = JSON.parse(apres || '{}'); return a.nom_fr || a.nom || a.titre_fr || ''; } catch (e) { return ''; } };

export async function onRequestGet({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  await ensureOrg(env.DB);
  const me = await readSession(request, env);
  if (!me) return json({connecte: false}, 401);
  const DB = env.DB;
  const org = await DB.prepare(ORG_SQL).bind(me.id).first();
  const acces = await DB.prepare('SELECT telephone, mdp IS NOT NULL AS a_mdp FROM identifiants WHERE compte_id = ?').bind(me.id).first();
  const out = {connecte: true, compte: {prenom: me.prenom, nom: me.nom, email: me.email, telephone: (acces && acces.telephone) || null, mot_de_passe: !!(acces && acces.a_mdp)}, organisation: orgOut(org), offres: await offresOrg(env, request)};
  if (org) {
    const [une, props] = await DB.batch([
      DB.prepare(`SELECT u.*, p.statut AS p_statut, p.message AS p_message, p.decide_le AS p_decide FROM une u LEFT JOIN propositions p ON p.id = u.prop_id WHERE u.compte_id = ? ORDER BY u.cree_le DESC LIMIT 50`).bind(me.id),
      DB.prepare(`SELECT id, rubrique, action, apres, statut, cree_le, decide_le, message FROM propositions WHERE compte_id = ? AND rubrique <> 'pages' ORDER BY cree_le DESC LIMIT 100`).bind(me.id)
    ]);
    const t = now();
    out.une = une.results.map(u => {
      const fin = u.p_statut === 'publiee' && u.p_decide ? u.p_decide + u.jours * 864e5 : null;
      return {id: u.id, rubrique: u.rubrique, titre: u.titre, lien: u.lien, formule: u.formule, jours: u.jours, vues: u.vues, clics: u.clics, cree_le: u.cree_le,
        statut: u.p_statut === 'publiee' ? (fin > t ? 'en_cours' : 'terminee') : (ETAT[u.p_statut] || 'en_attente'), debut: fin ? u.p_decide : null, fin, message: u.p_message || null};
    });
    out.publications = props.results.map(p => {
      let lien = ''; try { lien = safeUrl(JSON.parse(p.apres || '{}').lien); } catch (e) {}
      return {id: p.id, rubrique: p.rubrique, action: p.action, titre: titreDe(p.rubrique, p.apres), lien, statut: p.statut, cree_le: p.cree_le, decide_le: p.decide_le, message: p.message};
    });
  }
  return json(out);
}

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  await ensureOrg(env.DB);
  const me = await readSession(request, env);
  if (!me) return json({connecte: false}, 401);
  const DB = env.DB, t = now(), site = new URL(request.url).origin;

  const f = {
    nom: clean(b.nom, 160), type: TYPES_ORG[b.type] ? b.type : '', pays: /^[A-Z]{2}$/.test(String(b.pays || '').toUpperCase()) ? String(b.pays).toUpperCase() : null,
    ville: clean(b.ville, 80) || null, site: safeUrl(clean(b.site, 300)), description: cleanLong(b.description, 1500) || null,
    logo: safeUrl(clean(b.logo, 400)) || null, telephone: clean(b.telephone, 40) || null, fonction: clean(b.fonction, 120) || null
  };
  const manque = [];
  if (f.nom.length < 2) manque.push('nom');
  if (!f.type) manque.push('type');
  if (!f.site) manque.push('site');
  if (manque.length) return json({erreur: 'champs', manque}, 400);

  const prev = await DB.prepare(ORG_SQL).bind(me.id).first();
  const texte = `ORGANISATION À VALIDER (espace des organisations)
« Marquer comme traitée » = l'organisation est validée et peut publier. « Refuser » = elle est refusée (votre message lui est montré).

Organisation : ${f.nom}
Type : ${TYPES_ORG[f.type][0]}
Pays : ${f.pays || 'non précisé'}${f.ville ? ', ' + f.ville : ''}
Site officiel : ${f.site}
${f.logo ? 'Logo : ' + f.logo + '\n' : ''}${f.description ? 'Présentation : ' + f.description + '\n' : ''}Contact : ${me.prenom || ''} ${me.nom || ''}${f.fonction ? ', ' + f.fonction : ''} · ${me.email}${f.telephone ? ' · ' + f.telephone : ''}
Domaine de l'adresse e-mail : ${validEmail(me.email) ? me.email.split('@')[1] : '?'}`;

  // Une nouvelle vérification est demandée à la création, après un refus, ou si le nom, le type, le site ou le logo change
  const sensible = !prev || prev.p_statut === 'refusee' || prev.nom !== f.nom || prev.type !== f.type || prev.site !== f.site || (prev.logo || null) !== f.logo;
  let prop_id = prev ? prev.prop_id : null;
  if (sensible) {
    if (prev && prev.p_statut === 'en_attente' && prev.prop_id) {
      await DB.prepare("UPDATE propositions SET texte = ?, cree_le = ? WHERE id = ? AND statut = 'en_attente'").bind(texte, t, prev.prop_id).run();
    } else {
      const r = await DB.prepare("INSERT INTO propositions (compte_id, rubrique, action, texte, cree_le) VALUES (?, 'pages', 'correction', ?, ?) RETURNING id").bind(me.id, texte, t).first();
      prop_id = r.id;
      await notify(env, 'propositions', `Organisation à valider : ${f.nom}`, `${f.nom} (${TYPES_ORG[f.type][0]}) a ouvert un compte dans l'espace des organisations.\nSite : ${f.site}\nContact : ${me.email}\n\nValidez-la ou refusez-la dans Propositions à valider : ${site}/admin/#membres/propositions`);
    }
  }
  if (prev) await DB.prepare('UPDATE organisations SET nom = ?, type = ?, pays = ?, ville = ?, site = ?, description = ?, logo = ?, telephone = ?, fonction = ?, prop_id = ?, maj = ? WHERE compte_id = ?')
    .bind(f.nom, f.type, f.pays, f.ville, f.site, f.description, f.logo, f.telephone, f.fonction, prop_id, t, me.id).run();
  else await DB.prepare('INSERT INTO organisations (compte_id, nom, type, pays, ville, site, description, logo, telephone, fonction, prop_id, cree_le, maj) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(me.id, f.nom, f.type, f.pays, f.ville, f.site, f.description, f.logo, f.telephone, f.fonction, prop_id, t, t).run();
  await logJ(env, `${f.nom} (${me.email})`, prev ? 'Fiche organisation modifiée' : 'Organisation inscrite', sensible ? 'en attente de validation' : '');
  return json({ok: true, organisation: orgOut(await DB.prepare(ORG_SQL).bind(me.id).first())});
}
