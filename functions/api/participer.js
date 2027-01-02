// Page Participer : candidature de mentor, témoignage de réussite ou opportunité proposée par un visiteur. Page Compléter la fiche de mon école : informations envoyées par une école.
// Page Contact : message d'un visiteur.
// Tout arrive chez le fondateur (/admin › Boîte de réception). Rien n'est publié ni transmis à un jeune sans sa décision.
// POST /api/participer {type: 'mentor' | 'ambassadeur' | 'temoignage' | 'opportunite' | 'ecole' | 'message', langue, …champs du formulaire}

import {json, ensure, ficheEcole, readBody, now, empreinteVisiteur, clean, cleanLong, validEmail, notify, logJ} from './_base.js';
import {lireTel} from './compte/_identifiants.js';
import {prevenirEquipe} from './_messages.js';

const LANGUES = ['fr', 'en', 'ar', 'pt'], GENRES = ['bourse', 'stage', 'emploi', 'jeunes', 'concours', 'formation', 'evenement', 'autre'], AIDES = ['dossier', 'bourse', 'orientation', 'entretien', 'emploi', 'projet'], DISPOS = ['1-2', '3-5', '5+'];
const pays = v => /^[A-Z]{2}$/.test(String(v || '')) ? v : '';
const url = v => /^https?:\/\/[^\s"'<>]+$/i.test(String(v || '')) ? String(v).slice(0, 500) : '';
const parmi = (v, L) => (Array.isArray(v) ? v : [v]).filter((x, i, a) => L.includes(x) && a.indexOf(x) === i);
const TYPES = {
  mentor: {notif: 'candidatures', titre: 'Nouvelle candidature de mentor', vue: 'mentors', nom: d => d.nom, lire: b => ({
    nom: clean(b.nom, 100), domaine: clean(b.domaine, 120), pays: pays(b.pays), disponibilite: parmi(b.disponibilite, DISPOS)[0] || '', langues: parmi(b.langues, LANGUES), aide: parmi(b.aide, AIDES),
    experience: cleanLong(b.experience, 1500), motivation: cleanLong(b.motivation, 1500), linkedin: url(b.linkedin)}),
    requis: ['nom', 'domaine', 'pays', 'disponibilite', 'langues', 'aide', 'experience', 'motivation'], accord: 'engagement'},
  // Page Ambassadeurs, pour une personne sans compte : la candidature rejoint son compte dès qu'il existe (voir ambassadeur/_accepter.js)
  ambassadeur: {notif: 'candidatures', titre: 'Nouvelle candidature ambassadeur', vue: 'candidatures', nom: d => d.nom, page: 'Ambassadeurs', lire: b => ({
    nom: clean(b.nom, 100), pays: clean(b.pays, 120), communaute: clean(b.communaute, 200), reseaux: cleanLong(b.reseaux, 600), motivation: cleanLong(b.motivation, 1500),
    promotion: cleanLong(b.promotion, 1500), disponibilite: clean(b.disponibilite, 40), langue_documents: clean(b.langue_documents, 20)}),
    requis: ['nom', 'pays', 'communaute', 'motivation', 'promotion'], accord: 'reglement'},
  temoignage: {notif: 'propositions', titre: 'Nouveau témoignage', vue: 'temrecus', nom: d => d.prenom, lire: b => ({
    prenom: clean(b.prenom, 60), nom: clean(b.nom, 60), pays: pays(b.pays), quoi: clean(b.quoi, 160), etapes: cleanLong(b.etapes, 1500), difficultes: cleanLong(b.difficultes, 1500),
    conseil: cleanLong(b.conseil, 800), preuve: clean(b.preuve, 200), anonyme: b.anonyme === 'oui'}),
    requis: ['prenom', 'pays', 'quoi', 'etapes'], accord: 'accord'},
  opportunite: {notif: 'propositions', titre: 'Opportunité proposée', vue: 'opportunites', nom: d => d.titre, lire: b => ({
    titre: clean(b.titre, 200), lien: url(b.lien), date: /^\d{4}-\d{2}-\d{2}$/.test(String(b.date || '')) ? b.date : '', public: clean(b.public, 300),
    genre: parmi(b.genre, GENRES)[0] || '', organisation: clean(b.organisation, 160), description: cleanLong(b.description, 2000), conditions: cleanLong(b.conditions, 1500)}),
    requis: ['genre', 'titre', 'lien', 'description']},
  message: {notif: 'propositions', titre: 'Nouveau message', vue: 'msgrecus', nom: d => d.nom || 'Visiteur', page: 'Contact', lire: b => ({
    nom: clean(b.nom, 100), pays: pays(b.pays), message: cleanLong(b.message, 3000)}),
    requis: ['message']},
  ecole: {notif: 'propositions', titre: 'Fiche d\'école à vérifier', vue: 'fichesecoles', nom: d => d.ecole, page: 'Compléter la fiche de mon école', lire: b => ({
    ...ficheEcole(b), nouvelle: b.nouvelle === 'oui', nom: clean(b.nom, 100), fonction: clean(b.fonction, 120), autorisation: clean(b.autorisation, 200), telephone: clean(b.telephone, 40)}),
    requis: ['ecole', 'pays', 'filieres', 'nom', 'fonction'], accord: 'accord'}
};

export async function onRequestPost({request, env, waitUntil}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  const T = Object.hasOwn(TYPES, String(b.type)) ? TYPES[b.type] : null;
  if (!T) return json({erreur: 'champs'}, 400);
  await ensure(env.DB);
  if (b.site) return json({ok: true}); // champ piège invisible : rempli seulement par les robots
  const d = T.lire(b);
  if (T.requis.some(k => !d[k] || !d[k].length)) return json({erreur: 'champs'}, 400);
  if (T.accord && b[T.accord] !== 'oui') return json({erreur: 'accord'}, 400);
  if (b.type === 'ambassadeur' && (b.charte !== 'oui' || b.majeur !== 'oui')) return json({erreur: 'accord'}, 400);
  let email = null, telephone = null;
  // Le contact est facultatif pour une opportunité, mais il doit être juste s'il est donné
  if (b.type !== 'opportunite' || clean(b.email, 254) || clean(b.numero, 30)) {
    if (!['temoignage', 'ecole', 'message'].includes(b.type) && b.type !== 'ambassadeur' && b.contact === 'telephone') { const t = lireTel(b.indicatif, b.numero); telephone = t && t.telephone; }
    else { const e = clean(b.email, 254).toLowerCase(); email = validEmail(e) ? e : null; }
    if (!email && !telephone) return json({erreur: 'contact'}, 400);
  }
  const visiteur = await empreinteVisiteur(request, env);
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM participations WHERE visiteur = ?').bind(visiteur).first();
  if ((n && n.n) >= 10) return json({erreur: 'trop'}, 429);
  await env.DB.prepare('INSERT INTO participations (type, donnees, email, telephone, langue, visiteur, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(b.type, JSON.stringify(d), email, telephone, b.langue === 'en' ? 'en' : 'fr', visiteur, now()).run();
  await logJ(env, 'Visiteur', T.titre, T.nom(d));
  // Le visiteur n'attend pas l'envoi, et son message est gardé même si l'envoi échoue
  if (b.type === 'message') waitUntil(prevenirEquipe(env).catch(() => {}));
  await notify(env, T.notif, `${T.titre} : ${T.nom(d).slice(0, 80)}`, `${T.titre} reçue depuis la page ${T.page || 'Participer'} : ${T.nom(d)}.\n\nPour la lire et décider : ${new URL(request.url).origin}/admin/#membres/${T.vue}`.replace('témoignage reçue', 'témoignage reçu').replace('message reçue', 'message reçu').replace('à vérifier reçue', 'reçue'));
  return json({ok: true});
}
