// Le compte de la personne connectée : profil, et pour un ambassadeur son tableau de bord complet
// (filleuls par état et par catégorie, points, niveaux, contributions et attestations).
// GET pour lire, POST pour modifier son profil.

import {rattacherCandidature} from '../ambassadeur/_accepter.js';
import {resumeFil, nonLus} from '../equipe/_fil.js';
import {guidesPour} from '../equipe/_guides.js';
import {json, ensure, readBody, readSession, now, today, clean, CATEGORIES, ambRules, FILLEULS_SQL, PENDING_SQL, summarize, tachesDe, POSTES, civilite, nomSansLien} from '../_base.js';

export async function onRequestGet({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  await ensure(env.DB);
  const me = await readSession(request, env);
  if (!me) return json({connecte: false}, 401);
  const t = now();
  // Une visite par jour : c'est ce qui rend un filleul « actif »
  await env.DB.batch([
    env.DB.prepare('INSERT OR IGNORE INTO visites (compte_id, jour) VALUES (?, ?)').bind(me.id, today(t)),
    env.DB.prepare('UPDATE comptes SET derniere_visite = ? WHERE id = ?').bind(t, me.id)
  ]);
  const out = {connecte: true, compte: {civilite: me.civilite || null, prenom: me.prenom, nom: me.nom, email: me.email, pays: me.pays, ville: me.ville, categorie: me.categorie, cree_le: me.cree_le, ref: me.ref}};
  const acces = await env.DB.prepare('SELECT telephone, mdp IS NOT NULL AS a_mdp FROM identifiants WHERE compte_id = ?').bind(me.id).first();
  out.compte.telephone = (acces && acces.telephone) || null; out.compte.mot_de_passe = !!(acces && acces.a_mdp);
  const lireAmb = () => env.DB.prepare('SELECT * FROM ambassadeurs WHERE compte_id = ?').bind(me.id).first();
  let amb = await lireAmb();
  // Candidature envoyée avant la création du compte, avec la même adresse
  if ((!amb || amb.statut === 'refuse') && await rattacherCandidature(env, {...me, id: me.compte_id}).catch(() => false)) amb = await lireAmb();
  if (amb) {
    out.ambassadeur = {statut: amb.statut, code: amb.statut === 'accepte' ? amb.code : null, candidate_le: amb.candidate_le, accepte_le: amb.accepte_le, message: amb.message};
    if (amb.statut === 'accepte') {
      const [f, p, c, a] = await env.DB.batch([
        env.DB.prepare(FILLEULS_SQL).bind(amb.code),
        env.DB.prepare(PENDING_SQL).bind(amb.code, t - 7 * 864e5),
        env.DB.prepare('SELECT id, type, description, lien, statut, cree_le, message FROM contributions WHERE compte_id = ? ORDER BY cree_le DESC').bind(me.id),
        env.DB.prepare('SELECT niveau, numero, code, delivree_le, annulee FROM attestations WHERE compte_id = ? ORDER BY delivree_le').bind(me.id)
      ]);
      const filleuls = f.results, contribs = c.results;
      const rules = await ambRules(env, request);
      out.ambassadeur.bilan = summarize(amb, filleuls, (p.results[0] || {}).n || 0, contribs, rules);
      // Seuls le prénom et l'initiale du nom sont montrés à l'ambassadeur
      out.ambassadeur.filleuls = filleuls.slice(0, 200).map(x => ({nom: [x.prenom, x.nom ? x.nom[0] + '.' : ''].filter(Boolean).join(' '), categorie: x.categorie, pays: x.pays, depuis: x.cree_le, etat: x.jours >= 2 ? 'actif' : 'confirme'}));
      out.ambassadeur.contributions = contribs;
      out.ambassadeur.attestations = a.results;
    }
  }
  // Attestations de fonction : seulement celles de la personne connectée, jamais celles des autres
  const atq = await env.DB.prepare('SELECT poste, poste_label, engagement, debut, fin, missions, lieu, numero, code, delivree_le, annulee FROM attestations_equipe WHERE compte_id = ? ORDER BY delivree_le DESC').bind(me.id).all();
  if (atq.results.length) out.attestations_equipe = atq.results;
  const crt = await env.DB.prepare('SELECT poste, poste_label, depuis, jusqu_au, code, delivree_le, annulee, nationalite FROM cartes_equipe WHERE compte_id = ? ORDER BY delivree_le DESC').bind(me.id).all();
  if (crt.results.length) out.cartes_equipe = crt.results;
  const eq = await env.DB.prepare('SELECT role, rubriques, mode, poste, pays, taches FROM equipe WHERE compte_id = ?').bind(me.id).first();
  if (eq) {
    const props = await env.DB.prepare('SELECT id, rubrique, action, apres, texte, statut, cree_le, decide_le, message FROM propositions WHERE compte_id = ? ORDER BY cree_le DESC LIMIT 60').bind(me.id).all();
    out.equipe = {poste: POSTES[eq.poste] ? eq.poste : null, poste_label: POSTES[eq.poste] ? POSTES[eq.poste].label : null, taches: tachesDe(eq).map(k => ({cle: k, label: POSTES[k].label})), role: eq.role, rubriques: JSON.parse(eq.rubriques || '[]'), mode: eq.mode, pays: eq.pays || null, propositions: props.results};
    out.guides = await guidesPour(env.DB, me.id); // les guides que le fondateur partage avec elle
  }
  { const p = await env.DB.prepare('SELECT jeton FROM photos WHERE compte_id = ?').bind(me.id).first(); if (p) out.compte.photo = p.jeton; }
  // Discussions : seulement les groupes où la personne a sa place
  try { const fil = await resumeFil(env.DB, me.id); if (fil.length) { out.fil = fil; out.courrier = await nonLus(env.DB, me.id); } } catch (e) {}
  return json(out);
}

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  await ensure(env.DB);
  const me = await readSession(request, env);
  if (!me) return json({connecte: false}, 401);
  const prenom = nomSansLien(b.prenom, 60) || me.prenom;
  await env.DB.prepare('UPDATE comptes SET prenom = ?, nom = ?, pays = ?, ville = ?, categorie = ?, civilite = ? WHERE id = ?')
    .bind(prenom, nomSansLien(b.nom, 60) || null, clean(b.pays, 2).toUpperCase() || null, clean(b.ville, 60) || null, CATEGORIES[b.categorie] ? b.categorie : me.categorie, 'civilite' in b ? civilite(b.civilite) : (me.civilite || null), me.id).run();
  return json({ok: true});
}
