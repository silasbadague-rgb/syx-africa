// Demande « À la une » : une organisation validée demande à mettre en avant une de ses publications (ou sa fiche).
// La demande arrive dans « Propositions à valider » de l'espace fondateur et dans le suivi des partenaires.
// Le fondateur la marque « traitée » une fois le paiement reçu : l'encart « Sponsorisé » s'affiche aussitôt, pour la durée choisie.

import {json, readBody, readSession, now, clean, cleanLong, notify, logJ} from '../_base.js';
import {ensureOrg, ORG_SQL, TYPE_PART, offresOrg} from './_org.js';

const LABEL = {offres: 'Stages et emplois', bourses: 'Bourses', formations: 'Formations', concours: 'Concours', ecoles: 'Écoles', employeurs: 'Employeurs'};

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  await ensureOrg(env.DB);
  const me = await readSession(request, env);
  if (!me) return json({connecte: false}, 401);
  const DB = env.DB, t = now();
  const org = await DB.prepare(ORG_SQL).bind(me.id).first();
  if (!org || org.p_statut !== 'publiee') return json({erreur: 'non-validee'}, 403);
  const F = ((await offresOrg(env, request)).une || []).find(x => x.id === b.formule);
  if (!F) return json({erreur: 'formule'}, 400);
  const pending = await DB.prepare("SELECT COUNT(*) AS n FROM une u JOIN propositions p ON p.id = u.prop_id WHERE u.compte_id = ? AND p.statut = 'en_attente'").bind(me.id).first();
  if ((pending && pending.n) >= 5) return json({erreur: 'trop'}, 429);

  let rubrique, titre, lien, texte = null, date_limite = null;
  if (b.publication) {
    const p = await DB.prepare("SELECT * FROM propositions WHERE id = ? AND compte_id = ? AND statut = 'publiee' AND action = 'ajout'").bind(Number(b.publication) || 0, me.id).first();
    if (!p) return json({erreur: 'publication'}, 404);
    const a = JSON.parse(p.apres || '{}');
    rubrique = p.rubrique; titre = a.nom_fr || a.nom || org.nom; lien = a.lien;
    texte = clean(a.conditions_fr || a.texte_fr || a.public_fr || '', 220) || null;
    date_limite = /^\d{4}-\d{2}-\d{2}$/.test(a.date_limite || '') ? a.date_limite : null;
  } else {
    rubrique = org.type === 'ecole' ? 'ecoles' : 'employeurs'; titre = org.nom; lien = org.site;
    texte = clean(org.description || '', 220) || null;
  }
  if (!(F.pour || []).includes(rubrique)) return json({erreur: 'formule-rubrique'}, 400);
  if (!/^https?:\/\//.test(lien || '')) return json({erreur: 'lien'}, 400);
  const msg = cleanLong(b.message, 600);

  const txt = `DEMANDE « À LA UNE » (espace des organisations)
« Marquer comme traitée » SEULEMENT après réception du paiement : l'encart « Sponsorisé » s'affiche aussitôt, pendant ${F.jours} jours. « Refuser » = demande refusée.

Organisation : ${org.nom} · ${org.site || ''}
Formule : ${F.nom_fr} · ${F.prix_fr}
Rubrique : ${LABEL[rubrique] || rubrique}
Mis en avant : ${titre}
Lien : ${lien}
${texte ? 'Texte affiché : ' + texte + '\n' : ''}Contact : ${me.prenom || ''} ${me.nom || ''} · ${me.email}${org.telephone ? ' · ' + org.telephone : ''}${msg ? '\nMessage : ' + msg : ''}`;
  const pr = await DB.prepare("INSERT INTO propositions (compte_id, rubrique, action, texte, cree_le) VALUES (?, 'pages', 'correction', ?, ?) RETURNING id").bind(me.id, txt, t).first();
  const u = await DB.prepare('INSERT INTO une (compte_id, rubrique, titre, lien, texte, date_limite, formule, jours, prop_id, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id')
    .bind(me.id, rubrique, clean(titre, 200), lien, texte, date_limite, F.id, F.jours, pr.id, t).first();

  // Suivi des partenaires de l'espace fondateur : la fiche de l'organisation passe « en discussion », avec l'encaissement à faire
  const action = `Encaisser « ${F.nom_fr} » (${F.prix_fr}) puis valider la demande`;
  const prevP = await DB.prepare('SELECT id, notes FROM partenaires WHERE lower(nom) = lower(?)').bind(org.nom).first();
  const ligne = `${new Date(t).toISOString().slice(0, 10)} : demande « ${F.nom_fr} » pour « ${titre} » depuis l'espace des organisations.`;
  if (prevP) await DB.prepare("UPDATE partenaires SET statut = CASE WHEN statut = 'signe' THEN statut ELSE 'discussion' END, prochaine_action = ?, notes = ?, maj = ? WHERE id = ?")
    .bind(action, ((prevP.notes ? prevP.notes + '\n' : '') + ligne).slice(-3000), t, prevP.id).run();
  else await DB.prepare("INSERT INTO partenaires (nom, type, contact, email, telephone, pays, statut, prochaine_action, notes, maj, cree_le) VALUES (?, ?, ?, ?, ?, ?, 'discussion', ?, ?, ?, ?)")
    .bind(org.nom, TYPE_PART[org.type] || 'autre', `${me.prenom || ''} ${me.nom || ''}`.trim() || null, me.email, org.telephone, org.pays, action, ligne, t, t).run();

  await logJ(env, `${org.nom} (${me.email})`, 'Demande « À la une »', `${F.nom_fr} · ${titre}`);
  await notify(env, 'propositions', `Demande « À la une » : ${org.nom}`, `${org.nom} demande « ${F.nom_fr} » (${F.prix_fr}) pour « ${titre} ».\nContact : ${me.email}${org.telephone ? ' · ' + org.telephone : ''}\n\nUne fois le paiement reçu, validez-la dans Propositions à valider : ${new URL(request.url).origin}/admin/#membres/propositions`);
  return json({ok: true, id: u.id});
}
