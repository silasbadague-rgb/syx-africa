// Outils de l'espace des organisations (écoles, entreprises, fondations, ONG, institutions).
// Tout ce qu'une organisation envoie passe par la file « Propositions à valider » de l'espace fondateur :
//  - son inscription arrive comme une « correction à appliquer » : « Marquer comme traitée » la valide, « Refuser » la refuse ;
//  - ses offres, bourses, formations, concours et fiches arrivent comme des ajouts ou des modifications, publiés d'un clic ;
//  - ses demandes « À la une » arrivent aussi comme des corrections : « Marquer comme traitée » (après paiement) les affiche.
// Ce fichier n'exporte aucun gestionnaire de requête : il ne crée donc aucune adresse.

import {ensure} from '../_base.js';

export const TYPES_ORG = {
  entreprise: ['Entreprise', 'Company'], ecole: ['École ou université', 'School or university'], fondation: ['Fondation', 'Foundation'],
  ong: ['ONG ou association', 'NGO or association'], institution: ['Institution publique', 'Public institution'], autre: ['Autre', 'Other']
};
// Type d'organisation vers le type de la base « Partenaires » de l'espace fondateur
export const TYPE_PART = {entreprise: 'employeur', ecole: 'ecole', fondation: 'sponsor', ong: 'ong', institution: 'institution', autre: 'autre'};

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS organisations (
    compte_id INTEGER PRIMARY KEY, nom TEXT NOT NULL, type TEXT NOT NULL, pays TEXT, ville TEXT, site TEXT, description TEXT,
    logo TEXT, telephone TEXT, fonction TEXT, prop_id INTEGER, cree_le INTEGER NOT NULL, maj INTEGER NOT NULL)`,
  // Demandes « À la une » : affichées à partir de la validation, pendant `jours` jours
  `CREATE TABLE IF NOT EXISTS une (
    id INTEGER PRIMARY KEY AUTOINCREMENT, compte_id INTEGER NOT NULL, rubrique TEXT NOT NULL, titre TEXT NOT NULL, lien TEXT NOT NULL,
    texte TEXT, date_limite TEXT, formule TEXT NOT NULL, jours INTEGER NOT NULL, prop_id INTEGER, vues INTEGER NOT NULL DEFAULT 0,
    clics INTEGER NOT NULL DEFAULT 0, cree_le INTEGER NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS une_compte ON une (compte_id)'
];
let ready = false;
export const ensureOrg = async db => {
  await ensure(db);
  if (ready) return;
  await db.batch(SCHEMA.map(s => db.prepare(s)));
  ready = true;
};

// État d'une demande, tiré de la décision du fondateur sur la proposition liée
export const ETAT = {en_attente: 'en_attente', publiee: 'validee', refusee: 'refusee'};

export const ORG_SQL = `SELECT o.*, p.statut AS p_statut, p.message AS p_message, p.decide_le AS p_decide
  FROM organisations o LEFT JOIN propositions p ON p.id = o.prop_id WHERE o.compte_id = ?`;
export const orgOut = o => o && ({
  nom: o.nom, type: o.type, pays: o.pays, ville: o.ville, site: o.site, description: o.description, logo: o.logo, telephone: o.telephone,
  fonction: o.fonction, cree_le: o.cree_le, statut: ETAT[o.p_statut] || 'en_attente', message: o.p_message || null, valide_le: o.p_statut === 'publiee' ? o.p_decide : null
});

export const safeUrl = u => /^https:\/\/[^\s"'<>]+\.[^\s"'<>]+$/i.test(String(u || '')) ? String(u) : '';

// Formules « À la une », lues dans data/entreprises.json (modifiable sur GitHub ou depuis l'éditeur)
export const offresOrg = async (env, request) => {
  try { const r = await env.ASSETS.fetch(new URL('/data/entreprises.json', request.url)); if (r.ok) return await r.json(); } catch (e) {}
  return {une: []};
};
