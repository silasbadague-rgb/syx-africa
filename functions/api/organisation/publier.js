// Une organisation publie une offre, une bourse, une formation, un concours ou une rentrée,
// ou crée et met à jour la fiche de son école ou de son entreprise.
// Rien n'est mis en ligne directement : chaque envoi arrive dans « Propositions à valider » de l'espace fondateur,
// qui le publie d'un clic (et peut le corriger avant), ou le refuse avec un message montré à l'organisation.

import {json, readBody, readSession, now, today, clean, cleanLong, rubriques, cleanItem, missingFields, notify, logJ} from '../_base.js';
import {ensureOrg, TYPES_ORG, ORG_SQL} from './_org.js';

const lienOk = u => /^https?:\/\/[^\s"'<>]+\.[^\s"'<>]+$/i.test(String(u || ''));
const RUB = {offre: 'offres', bourse: 'bourses', formation: 'formations', concours: 'concours', ecole: 'ecoles', employeur: 'employeurs'};
// Champs qu'une organisation peut changer sur une fiche existante (le reste reste entre les mains du fondateur)
const MODIF = {
  ecoles: ['presentation_fr', 'presentation_en', 'texte_fr', 'texte_en', 'lien', 'lien_admission', 'acces_fr', 'acces_en', 'conditions', 'calendrier', 'date_repere', 'annee_dates', 'lien_communique', 'pieces', 'frais', 'places', 'contact', 'a_savoir'],
  employeurs: ['texte_fr', 'texte_en', 'lien', 'pays']
};
const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  await ensureOrg(env.DB);
  const me = await readSession(request, env);
  if (!me) return json({connecte: false}, 401);
  const DB = env.DB, t = now();
  const org = await DB.prepare(ORG_SQL).bind(me.id).first();
  if (!org) return json({erreur: 'sans-organisation'}, 403);
  if (org.p_statut === 'refusee') return json({erreur: 'refusee'}, 403);
  const n = await DB.prepare("SELECT COUNT(*) AS n FROM propositions WHERE compte_id = ? AND statut = 'en_attente'").bind(me.id).first();
  if ((n && n.n) >= 30) return json({erreur: 'trop'}, 429);

  const rub = RUB[b.type]; if (!rub) return json({erreur: 'type'}, 400);
  const R = (await rubriques(env, request))[rub]; if (!R) return json({erreur: 'rubrique'}, 400);
  const c = b.champs && typeof b.champs === 'object' ? b.champs : {};
  const modif = (rub === 'ecoles' || rub === 'employeurs') && b.avant && typeof b.avant === 'object';
  let action = 'ajout', avant = null, idx = null, apres;

  if (modif) {
    // La fiche visée doit être celle qui est en ligne aujourd'hui
    const r = await env.ASSETS.fetch(new URL('/' + R.file, request.url));
    const L = r.ok ? ((await r.json()).liste || []) : [];
    idx = Number.isInteger(b.index) && sameJson(L[b.index], b.avant) ? b.index : L.findIndex(x => sameJson(x, b.avant));
    if (idx < 0) return json({erreur: 'fiche-changee'}, 409);
    // On part de la fiche en ligne et on ne change que les champs autorisés, nettoyés selon leur description
    const propres = cleanItem(R.fields, c);
    apres = {...L[idx]};
    MODIF[rub].forEach(k => { if (!(k in c)) return; if (propres[k] !== undefined) apres[k] = propres[k]; else if (apres[k] !== undefined && apres[k] !== '') delete apres[k]; });
    if (sameJson(L[idx], apres)) return json({erreur: 'aucun-changement'}, 400);
    action = 'modif'; avant = JSON.stringify(L[idx]);
  } else {
    const x = {...c};
    // Champs remplis par le site, que l'organisation ne choisit pas
    if (rub === 'offres') Object.assign(x, {organisme: org.nom, source: 'officielle', ajoute_le: today(t), verifie_le: today(t), en_continu: !!c.en_continu && !c.date_limite});
    if (rub === 'ecoles') { x.nom_fr = org.nom; delete x.fiabilite; delete x.sources; }
    if (rub === 'employeurs') x.nom_fr = org.nom;
    if (rub === 'bourses' && !x.financement) x.financement = 'p';
    apres = cleanItem(R.fields, x);
    if (rub === 'bourses' && (!apres.niveaux || !apres.niveaux.length)) delete apres.niveaux;
    const miss = missingFields(R.fields, apres);
    if (miss.length) return json({erreur: 'champs', manque: miss}, 400);
  }
  if (apres.lien && !lienOk(apres.lien)) return json({erreur: 'champs', manque: ['Lien officiel']}, 400);
  if (!modif && !apres.lien && rub !== 'ecoles') return json({erreur: 'champs', manque: ['Lien officiel']}, 400);

  // Une fiche déjà en ligne peut appartenir à quelqu'un d'autre : le fondateur est prévenu si le nom ne correspond pas
  const net = s => String(s || '').normalize('NFD').replace(/[^a-z0-9]/gi, '').toLowerCase(), cible = modif ? JSON.parse(avant).nom_fr || '' : '';
  const maj = !modif ? '' : net(cible) === net(org.nom) ? ' · mise à jour de sa propre fiche' : ` · ATTENTION : modifie la fiche « ${clean(cible, 120)} », dont le nom n'est pas celui de l'organisation. Vérifiez qu'elle en a le droit`;
  const etat = org.p_statut === 'publiee' ? 'organisation validée' : 'organisation PAS ENCORE validée : vérifiez-la d\'abord';
  const note = `Envoyé par ${org.nom} (${TYPES_ORG[org.type] ? TYPES_ORG[org.type][0] : org.type}, ${etat}) · ${org.site || ''} · ${me.email}${maj}${b.note ? ' · Message : ' + clean(b.note, 300) : ''}`.slice(0, 600);
  const r = await DB.prepare('INSERT INTO propositions (compte_id, rubrique, action, idx, avant, apres, texte, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id')
    .bind(me.id, rub, action, idx, avant, JSON.stringify(apres), note, t).first();
  const titre = apres.nom_fr || apres.nom || org.nom;
  await logJ(env, `${org.nom} (${me.email})`, 'Publication d\'une organisation', `${R.label} : ${titre}`);
  await notify(env, 'propositions', `À valider : ${R.label} de ${org.nom}`, `${org.nom} propose « ${titre} » dans ${R.label}.\n\nPubliez-la ou refusez-la dans Propositions à valider : ${new URL(request.url).origin}/admin/#membres/propositions`);
  return json({ok: true, id: r.id, statut: 'en_attente'});
}
