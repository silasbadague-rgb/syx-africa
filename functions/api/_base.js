// Outils partagés par les fonctions du site (Cloudflare Pages Functions) :
// base Cloudflare D1 liée sous le nom DB, comptes, sessions, e-mails et accès du fondateur.
// Les tables se créent toutes seules au premier appel : il suffit de créer la base et de la lier.
// Ce fichier n'exporte aucun gestionnaire de requête : il ne crée donc aucune adresse.

export const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers}
});

// Heure de la dernière remise à zéro du compteur de visites (0 si le fondateur n'en a jamais demandé)
export const ZERO_SQL = "COALESCE((SELECT CAST(valeur AS INTEGER) FROM reglages WHERE cle = 'compteur_zero'), 0)";
/* Condition pour lire la table visiteurs : vus depuis la remise à zéro */
export const DEPUIS_ZERO = `COALESCE(derniere_vue, CAST(strftime('%s', jour) AS INTEGER) * 1000) >= ${ZERO_SQL}`;

const SCHEMA = [
  // Statistiques anonymes
  `CREATE TABLE IF NOT EXISTS evenements (
    id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, jour TEXT NOT NULL, type TEXT NOT NULL,
    page TEXT, texte TEXT, nb INTEGER, langue TEXT, pays TEXT, visiteur TEXT)`,
  'CREATE INDEX IF NOT EXISTS ev_type_jour ON evenements (type, jour)',
  // Une ligne par visiteur et par jour : geste humain constaté, robot reconnu, réseau de serveurs
  `CREATE TABLE IF NOT EXISTS visiteurs (
    jour TEXT NOT NULL, visiteur TEXT NOT NULL, pays TEXT, humain INTEGER NOT NULL DEFAULT 0,
    robot TEXT, serveur TEXT, vues INTEGER NOT NULL DEFAULT 0, derniere_vue INTEGER, PRIMARY KEY (jour, visiteur))`,
  // Ce que comptent l'audience, la croissance et le rapport : seulement les visites confirmées par un geste.
  // Les visites d'avant ce filtre n'ont pas de ligne dans « visiteurs » : elles restent dans « evenements »,
  // mais ne s'affichent plus. Le bouton « Remettre à zéro » de l'Audience masque de la même façon ce qui précède
  // l'heure gardée dans reglages (compteur_zero) : rien n'est effacé.
  `CREATE VIEW IF NOT EXISTS visites_confirmees AS
    SELECT e.id, e.ts, e.jour, e.type, e.page, e.texte, e.nb, e.langue, e.pays, e.visiteur
    FROM evenements e JOIN visiteurs v ON v.jour = e.jour AND v.visiteur = e.visiteur
    WHERE v.humain = 1 AND v.robot IS NULL AND e.ts >= ${ZERO_SQL}`,
  // Comptes : une ligne par personne, créée seulement quand l'adresse e-mail est confirmée par le code
  `CREATE TABLE IF NOT EXISTS comptes (
    id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, prenom TEXT, nom TEXT, pays TEXT, ville TEXT,
    categorie TEXT, ref TEXT, langue TEXT, cree_le INTEGER NOT NULL, jour_inscription TEXT NOT NULL, derniere_visite INTEGER)`,
  'CREATE INDEX IF NOT EXISTS comptes_ref ON comptes (ref)',
  // Jours où chaque compte est venu (sert à savoir si un filleul est « actif »)
  'CREATE TABLE IF NOT EXISTS visites (compte_id INTEGER NOT NULL, jour TEXT NOT NULL, PRIMARY KEY (compte_id, jour))',
  // Ce qui sert à se connecter : numéro de téléphone et empreinte du mot de passe (jamais le mot de passe lui-même).
  // À part de `comptes`, pour que l'empreinte ne parte jamais avec un profil. Pas de ligne, ou mdp vide : compte d'avant les mots de passe.
  `CREATE TABLE IF NOT EXISTS identifiants (
    compte_id INTEGER PRIMARY KEY, telephone TEXT, tel_cle TEXT UNIQUE, mdp TEXT, mdp_le INTEGER,
    essais INTEGER NOT NULL DEFAULT 0, fenetre INTEGER NOT NULL DEFAULT 0)`,
  // Compte suspendu par le fondateur, jusqu'à une date : la connexion est refusée, puis le compte se rouvre tout seul
  'CREATE TABLE IF NOT EXISTS suspensions (compte_id INTEGER PRIMARY KEY, jusqu INTEGER NOT NULL, motif TEXT NOT NULL, cree_le INTEGER NOT NULL)',
  // Mauvais mots de passe et codes demandés, par compte et par jour : sert à repérer un compte que quelqu'un essaie d'ouvrir
  'CREATE TABLE IF NOT EXISTS essais_mdp (compte_id INTEGER NOT NULL, jour TEXT NOT NULL, mdp INTEGER NOT NULL DEFAULT 0, codes INTEGER NOT NULL DEFAULT 0, dernier INTEGER NOT NULL, PRIMARY KEY (compte_id, jour))',
  // « À ajouter au site » : demandes sans réponse que le fondateur a traitées. Une demande revient si quelqu'un la refait après
  'CREATE TABLE IF NOT EXISTS manques_traites (type TEXT NOT NULL, texte TEXT NOT NULL, le INTEGER NOT NULL, PRIMARY KEY (type, texte))',
  // Codes envoyés par e-mail : confirmation à l'inscription (en attente tant qu'il n'est pas saisi) et mot de passe oublié
  `CREATE TABLE IF NOT EXISTS codes (
    email TEXT PRIMARY KEY, hash TEXT NOT NULL, expire INTEGER NOT NULL, essais INTEGER NOT NULL DEFAULT 0,
    envois INTEGER NOT NULL DEFAULT 0, fenetre INTEGER NOT NULL, ref TEXT, cree_le INTEGER NOT NULL)`,
  'CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, compte_id INTEGER NOT NULL, expire INTEGER NOT NULL)',
  // Programme Ambassadeurs
  `CREATE TABLE IF NOT EXISTS ambassadeurs (
    compte_id INTEGER PRIMARY KEY, code TEXT UNIQUE, statut TEXT NOT NULL, formulaire TEXT,
    candidate_le INTEGER NOT NULL, decide_le INTEGER, message TEXT, accepte_le INTEGER)`,
  `CREATE TABLE IF NOT EXISTS contributions (
    id INTEGER PRIMARY KEY AUTOINCREMENT, compte_id INTEGER NOT NULL, type TEXT NOT NULL, description TEXT NOT NULL,
    lien TEXT, statut TEXT NOT NULL DEFAULT 'en_attente', cree_le INTEGER NOT NULL, decide_le INTEGER, message TEXT)`,
  `CREATE TABLE IF NOT EXISTS attestations (
    id INTEGER PRIMARY KEY AUTOINCREMENT, compte_id INTEGER NOT NULL, niveau INTEGER NOT NULL, numero TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE, delivree_le INTEGER NOT NULL, annulee INTEGER NOT NULL DEFAULT 0, motif TEXT)`,
  // Attestations des membres de l'équipe (poste, période), délivrées par le fondateur et visibles seulement dans l'espace de la personne
  `CREATE TABLE IF NOT EXISTS attestations_equipe (
    id INTEGER PRIMARY KEY AUTOINCREMENT, compte_id INTEGER NOT NULL, poste TEXT, poste_label TEXT NOT NULL, engagement TEXT NOT NULL,
    debut TEXT NOT NULL, fin TEXT, missions TEXT, lieu TEXT, numero TEXT NOT NULL UNIQUE, code TEXT NOT NULL UNIQUE,
    delivree_le INTEGER NOT NULL, annulee INTEGER NOT NULL DEFAULT 0, motif TEXT)`,
  'CREATE INDEX IF NOT EXISTS atteq_compte ON attestations_equipe (compte_id)',
  // Cartes de membre de l'équipe : le numéro est aussi le code de vérification (aléatoire, jamais en liste)
  `CREATE TABLE IF NOT EXISTS cartes_equipe (
    id INTEGER PRIMARY KEY AUTOINCREMENT, compte_id INTEGER NOT NULL, poste TEXT, poste_label TEXT NOT NULL,
    depuis TEXT NOT NULL, jusqu_au TEXT NOT NULL, code TEXT NOT NULL UNIQUE, delivree_le INTEGER NOT NULL,
    annulee INTEGER NOT NULL DEFAULT 0, motif TEXT)`,
  'CREATE INDEX IF NOT EXISTS carteq_compte ON cartes_equipe (compte_id)',
  // Équipe : personnes autorisées par le fondateur à modifier certaines rubriques du site
  `CREATE TABLE IF NOT EXISTS equipe (
    compte_id INTEGER PRIMARY KEY, role TEXT NOT NULL, rubriques TEXT NOT NULL, mode TEXT NOT NULL, ajoute_le INTEGER NOT NULL, note TEXT)`,
  // Propositions de modification, publiées sur le site après accord du fondateur (ou tout de suite en mode direct)
  `CREATE TABLE IF NOT EXISTS propositions (
    id INTEGER PRIMARY KEY AUTOINCREMENT, compte_id INTEGER NOT NULL, rubrique TEXT NOT NULL, action TEXT NOT NULL,
    idx INTEGER, avant TEXT, apres TEXT, texte TEXT, statut TEXT NOT NULL DEFAULT 'en_attente',
    cree_le INTEGER NOT NULL, decide_le INTEGER, message TEXT, commit_url TEXT)`,
  'CREATE INDEX IF NOT EXISTS prop_statut ON propositions (statut, cree_le)',
  // Avis de l'équipe sur ce que le fondateur doit décider (proposition, candidature, action déclarée, signalement)
  `CREATE TABLE IF NOT EXISTS avis (
    cible TEXT NOT NULL, cible_id INTEGER NOT NULL, compte_id INTEGER NOT NULL, avis TEXT NOT NULL, note TEXT, cree_le INTEGER NOT NULL,
    PRIMARY KEY (cible, cible_id, compte_id))`,
  // Espace des consultants : missions, recommandations, temps, rendez-vous, documents et messages (voir equipe/_consultant.js)
  `CREATE TABLE IF NOT EXISTS consultants (
    id INTEGER PRIMARY KEY AUTOINCREMENT, compte_id INTEGER NOT NULL, genre TEXT NOT NULL, statut TEXT NOT NULL, par TEXT NOT NULL,
    donnees TEXT NOT NULL, reponse TEXT, cree_le INTEGER NOT NULL, maj INTEGER NOT NULL, decide_le INTEGER)`,
  'CREATE INDEX IF NOT EXISTS consultants_compte ON consultants (compte_id, genre)',
  // Bureau de chaque membre de l'équipe : tâches, notes, rapports et cahiers des charges (voir equipe/_bureau.js)
  `CREATE TABLE IF NOT EXISTS bureau (
    id INTEGER PRIMARY KEY AUTOINCREMENT, compte_id INTEGER NOT NULL, genre TEXT NOT NULL, statut TEXT NOT NULL, par TEXT NOT NULL,
    donnees TEXT NOT NULL, reponse TEXT, cree_le INTEGER NOT NULL, maj INTEGER NOT NULL, decide_le INTEGER)`,
  'CREATE INDEX IF NOT EXISTS bureau_compte ON bureau (compte_id, genre)',
  // La vie de l'équipe et des ambassadeurs : discussions, calendrier, documents, annuaire (voir equipe/_fil.js)
  `CREATE TABLE IF NOT EXISTS fil (
    id INTEGER PRIMARY KEY AUTOINCREMENT, groupe TEXT NOT NULL, compte_id INTEGER, genre TEXT NOT NULL, statut TEXT NOT NULL, titre TEXT, texte TEXT NOT NULL,
    epingle INTEGER NOT NULL DEFAULT 0, ferme INTEGER NOT NULL DEFAULT 0, signale INTEGER NOT NULL DEFAULT 0, cree_le INTEGER NOT NULL, maj INTEGER NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS fil_groupe ON fil (groupe, epingle, id)',
  `CREATE TABLE IF NOT EXISTS fil_reponses (
    id INTEGER PRIMARY KEY AUTOINCREMENT, cible TEXT NOT NULL, cible_id INTEGER NOT NULL, compte_id INTEGER, texte TEXT NOT NULL, cree_le INTEGER NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS fil_rep_cible ON fil_reponses (cible, cible_id)',
  'CREATE TABLE IF NOT EXISTS fil_marques (fil_id INTEGER NOT NULL, compte_id INTEGER NOT NULL, quoi TEXT NOT NULL, cree_le INTEGER NOT NULL, PRIMARY KEY (fil_id, compte_id, quoi))',
  "CREATE TABLE IF NOT EXISTS fil_membres (groupe TEXT NOT NULL, compte_id INTEGER NOT NULL, acces TEXT NOT NULL DEFAULT '', anime INTEGER NOT NULL DEFAULT 0, vu_le INTEGER, PRIMARY KEY (groupe, compte_id))",
  'CREATE TABLE IF NOT EXISTS equipe_commun (id INTEGER PRIMARY KEY AUTOINCREMENT, genre TEXT NOT NULL, compte_id INTEGER, donnees TEXT NOT NULL, cree_le INTEGER NOT NULL, maj INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS equipe_fiches (compte_id INTEGER PRIMARY KEY, donnees TEXT NOT NULL, maj INTEGER NOT NULL, engage_v INTEGER, engage_le INTEGER)',
  // Photos de profil, documents joints, messages privés et engagements acceptés (voir equipe/_fichiers.js et equipe/_fil.js)
  'CREATE TABLE IF NOT EXISTS photos (compte_id INTEGER PRIMARY KEY, jeton TEXT NOT NULL UNIQUE, type TEXT NOT NULL, donnees TEXT NOT NULL, maj INTEGER NOT NULL)',
  `CREATE TABLE IF NOT EXISTS fichiers (
    id INTEGER PRIMARY KEY AUTOINCREMENT, compte_id INTEGER NOT NULL, nom TEXT NOT NULL, taille INTEGER NOT NULL, bouts INTEGER NOT NULL,
    cible TEXT NOT NULL, cible_id INTEGER NOT NULL, cree_le INTEGER NOT NULL)`,
  'CREATE INDEX IF NOT EXISTS fichiers_cible ON fichiers (cible, cible_id)',
  'CREATE TABLE IF NOT EXISTS fichiers_bouts (fichier_id INTEGER NOT NULL, n INTEGER NOT NULL, donnees TEXT NOT NULL, PRIMARY KEY (fichier_id, n))',
  `CREATE TABLE IF NOT EXISTS courrier (
    id INTEGER PRIMARY KEY AUTOINCREMENT, paire TEXT NOT NULL, de INTEGER NOT NULL, a INTEGER NOT NULL, texte TEXT NOT NULL,
    signale INTEGER NOT NULL DEFAULT 0, cree_le INTEGER NOT NULL, lu_le INTEGER)`,
  'CREATE INDEX IF NOT EXISTS courrier_paire ON courrier (paire, id)',
  'CREATE INDEX IF NOT EXISTS courrier_a ON courrier (a, lu_le)',
  'CREATE TABLE IF NOT EXISTS engagements (compte_id INTEGER NOT NULL, quoi TEXT NOT NULL, v INTEGER NOT NULL, le INTEGER NOT NULL, PRIMARY KEY (compte_id, quoi, v))',
  // Offres signalées par les visiteurs (arnaque, argent demandé, lien cassé, offre expirée, erreur)
  `CREATE TABLE IF NOT EXISTS signalements (
    id INTEGER PRIMARY KEY AUTOINCREMENT, page TEXT, titre TEXT NOT NULL, lien TEXT, motif TEXT NOT NULL, detail TEXT, contact TEXT,
    visiteur TEXT, statut TEXT NOT NULL DEFAULT 'nouveau', cree_le INTEGER NOT NULL, decide_le INTEGER, message TEXT)`,
  'CREATE INDEX IF NOT EXISTS sig_statut ON signalements (statut, cree_le)',
  // Avis des visiteurs sur le site (formulaire « Donner votre avis ») : publiés seulement avec leur accord et la validation du fondateur
  `CREATE TABLE IF NOT EXISTS avis_site (
    id INTEGER PRIMARY KEY AUTOINCREMENT, prenom TEXT NOT NULL, pays TEXT NOT NULL, texte TEXT NOT NULL, langue TEXT, accord INTEGER NOT NULL DEFAULT 0,
    visiteur TEXT, statut TEXT NOT NULL DEFAULT 'nouveau', cree_le INTEGER NOT NULL, decide_le INTEGER)`,
  'CREATE INDEX IF NOT EXISTS avis_site_statut ON avis_site (statut, cree_le)',
  // Page Participer : candidatures de mentors, témoignages et opportunités proposées. donnees : le formulaire nettoyé (JSON)
  `CREATE TABLE IF NOT EXISTS participations (
    id INTEGER PRIMARY KEY AUTOINCREMENT, type TEXT NOT NULL, donnees TEXT NOT NULL, email TEXT, telephone TEXT, langue TEXT,
    visiteur TEXT, statut TEXT NOT NULL DEFAULT 'nouveau', message TEXT, cree_le INTEGER NOT NULL, decide_le INTEGER)`,
  'CREATE INDEX IF NOT EXISTS participations_type ON participations (type, statut, cree_le)',
  // Pilotage : argent encaissé, abonnés Premium, partenaires, journal d'activité, réglages
  `CREATE TABLE IF NOT EXISTS revenus (
    id INTEGER PRIMARY KEY AUTOINCREMENT, jour TEXT NOT NULL, source TEXT NOT NULL, libelle TEXT NOT NULL,
    montant INTEGER NOT NULL, devise TEXT NOT NULL DEFAULT 'FCFA', note TEXT, cree_le INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS premium (
    id INTEGER PRIMARY KEY AUTOINCREMENT, nom TEXT NOT NULL, email TEXT, telephone TEXT, pays TEXT, formule TEXT,
    statut TEXT NOT NULL DEFAULT 'preinscrit', debut TEXT, fin TEXT, message TEXT, note TEXT, cree_le INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS partenaires (
    id INTEGER PRIMARY KEY AUTOINCREMENT, nom TEXT NOT NULL, type TEXT NOT NULL, contact TEXT, email TEXT, telephone TEXT,
    pays TEXT, statut TEXT NOT NULL, prochaine_action TEXT, relance TEXT, montant INTEGER, notes TEXT, maj INTEGER NOT NULL, cree_le INTEGER NOT NULL)`,
  'CREATE TABLE IF NOT EXISTS journal (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, acteur TEXT NOT NULL, action TEXT NOT NULL, detail TEXT)',
  'CREATE INDEX IF NOT EXISTS journal_ts ON journal (ts)',
  'CREATE TABLE IF NOT EXISTS reglages (cle TEXT PRIMARY KEY, valeur TEXT NOT NULL)',
  // Limites d'appels communes à tous les serveurs (voir limite) : la clé est une empreinte, jamais une adresse IP lisible
  'CREATE TABLE IF NOT EXISTS limites (cle TEXT PRIMARY KEY, n INTEGER NOT NULL, fin INTEGER NOT NULL)'
];

/* Journal d'activité : qui a fait quoi, et quand */
export const logJ = async (env, acteur, action, detail) => {
  try { await env.DB.prepare('INSERT INTO journal (ts, acteur, action, detail) VALUES (?, ?, ?, ?)').bind(Date.now(), String(acteur || '').slice(0, 120), action, detail ? String(detail).slice(0, 500) : null).run(); } catch (e) {}
};

/* Réglages modifiables depuis /admin (notifications) */
export const NOTIF_DEFAUT = {notif_candidatures: '1', notif_propositions: '1', notif_contributions: '1', notif_premium: '1', notif_inscriptions: '0', notif_whatsapp: '0'};
export const getReglages = async env => {
  const out = {...NOTIF_DEFAUT};
  try { (await env.DB.prepare('SELECT cle, valeur FROM reglages').all()).results.forEach(r => out[r.cle] = r.valeur); } catch (e) {}
  return out;
};
/* Prévient le fondateur : e-mail (ADMIN_EMAIL) et, s'il l'a activé, WhatsApp par CallMeBot
   (CALLMEBOT_PHONE et CALLMEBOT_KEY réglés dans Cloudflare). */
export const notify = async (env, kind, subject, text) => {
  const R = await getReglages(env);
  if (R['notif_' + kind] !== '1') return;
  if (env.ADMIN_EMAIL) await sendMail(env, env.ADMIN_EMAIL, subject, text).catch(() => {});
  if (R.notif_whatsapp === '1' && env.CALLMEBOT_PHONE && env.CALLMEBOT_KEY) {
    const msg = `SYX Africa · ${subject}`.slice(0, 600);
    await fetch(`https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(env.CALLMEBOT_PHONE)}&text=${encodeURIComponent(msg)}&apikey=${encodeURIComponent(env.CALLMEBOT_KEY)}`).catch(() => {});
  }
};

let ready = false;
const AJOUTS = ['ALTER TABLE equipe ADD COLUMN poste TEXT', 'ALTER TABLE equipe ADD COLUMN pays TEXT', 'ALTER TABLE equipe ADD COLUMN taches TEXT', 'ALTER TABLE cartes_equipe ADD COLUMN nationalite TEXT', 'ALTER TABLE visiteurs ADD COLUMN derniere_vue INTEGER', 'ALTER TABLE visiteurs ADD COLUMN source TEXT', 'ALTER TABLE comptes ADD COLUMN civilite TEXT', 'ALTER TABLE participations ADD COLUMN repondu_par TEXT', 'ALTER TABLE participations ADD COLUMN repondu_via TEXT', "INSERT OR IGNORE INTO engagements (compte_id, quoi, v, le) SELECT compte_id, 'equipe', engage_v, engage_le FROM equipe_fiches WHERE engage_v IS NOT NULL AND engage_le IS NOT NULL"];
// Empreinte de la structure : si la base porte déjà la même, rien n'est refait. Un serveur qui se réveille ne pose alors qu'une question à la base au lieu d'une soixantaine.
const STRUCTURE = (() => { let h = 5381; for (const c of SCHEMA.concat(AJOUTS).join('|')) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); })();
export const ensure = async db => {
  if (ready) return;
  try { const r = await db.prepare("SELECT valeur FROM reglages WHERE cle = 'structure'").first(); if (r && r.valeur === STRUCTURE) { ready = true; return; } } catch (e) {} // base neuve : la table n'existe pas encore
  await db.batch(SCHEMA.map(s => db.prepare(s)));
  // Colonnes ajoutées après la création des premières bases : l'erreur « colonne déjà présente » est normale
  let complet = true;
  for (const sql of AJOUTS) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column/i.test(String(e && e.message))) complet = false; } }
  if (complet) await db.prepare("INSERT OR REPLACE INTO reglages (cle, valeur) VALUES ('structure', ?)").bind(STRUCTURE).run().catch(() => {});
  ready = true;
};

/* Début du compteur de visites : premier jour compté, et heure de la remise à zéro s'il y en a eu une */
export const debutCompteur = async db => {
  const r = await db.prepare(`SELECT (SELECT MIN(jour) FROM visiteurs) AS jour, ${ZERO_SQL} AS zero`).first();
  const z = r.zero ? today(r.zero) : null;
  return {depuis: z && (!r.jour || z > r.jour) ? z : r.jour, zero: r.zero || null};
};

/* Postes de l'équipe. Chaque poste a son tableau de bord dans /espace (rubrique « Mon poste »).
   rubriques : celles cochées par défaut quand le fondateur choisit ce poste dans /admin (il peut en changer).
   avis : ce sur quoi la personne peut donner son avis. Le fondateur garde toujours la décision finale. */
export const POSTES = {
  contenus: {label: 'Responsable contenus', role: 'gestionnaire', avis: ['proposition'],
    rubriques: ['bourses', 'offres', 'concours', 'evenements', 'formations', 'agriculture', 'emplois', 'actualites']},
  // Ne lit que les contenus déjà publics : aucune donnée de la base ne lui est envoyée (voir equipe/poste.js)
  communication: {label: 'Chargé de communication', role: 'contributeur', avis: [], rubriques: []},
  community: {label: 'Community manager', role: 'contributeur', avis: ['signalement'],
    rubriques: ['temoignages', 'citations', 'actualites']},
  partenariats: {label: 'Responsable partenariats', role: 'contributeur', avis: ['proposition'],
    rubriques: ['employeurs', 'ecoles']},
  ambassadeurs: {label: 'Coordinateur des ambassadeurs', role: 'contributeur', avis: ['candidature', 'contribution'],
    rubriques: []},
  moderation: {label: 'Modérateur des offres', role: 'gestionnaire', avis: ['proposition', 'signalement'],
    rubriques: ['offres', 'emplois', 'agriculture', 'bourses']},
  // Répond aux messages de la page Contact, avec l'adresse contact@ (voir _messages.js). Ne voit aucun autre envoi des visiteurs
  messages: {label: 'Réponses aux messages', role: 'contributeur', avis: [], rubriques: []},
  // Conseille sans rien publier. Ne reçoit ni revenus, ni noms, ni coordonnées (voir equipe/_consultant.js)
  consultant: {label: 'Consultant', role: 'contributeur', avis: ['proposition'], rubriques: []}
};
// Nombre de consultants en même temps. Pour en accueillir plus, il suffit de changer ce nombre.
export const MAX_CONSULTANTS = 3;
// Tâches permises à un membre de l'équipe, cochées une par une par le fondateur : chaque tâche ouvre l'écran du poste du même nom.
// Sans choix enregistré (accès donnés avant les cases à cocher), la personne garde exactement la tâche de son poste.
export const tachesDe = eq => {
  if (!eq) return [];
  let L = null;
  try { L = eq.taches ? JSON.parse(eq.taches) : null; } catch (e) { L = []; }
  if (!Array.isArray(L)) L = eq.poste ? [eq.poste] : [];
  // L'espace du consultant va avec le poste, et seulement avec lui : c'est ce qui permet d'en compter les places
  return Object.keys(POSTES).filter(k => k === 'consultant' ? eq.poste === k : L.includes(k));
};
// Tâches qui montrent des coordonnées ou des informations personnelles : jamais cochées sans un avertissement
export const TACHES_PERSO = {
  partenariats: 'les noms, e-mails et téléphones des partenaires, et les inscriptions des organisations',
  ambassadeurs: 'les noms, e-mails et candidatures des ambassadeurs',
  moderation: 'les inscriptions des organisations, avec leurs coordonnées',
  messages: 'les messages de la page Contact, avec le nom, le pays et l\'e-mail des visiteurs'
};
export const AVIS = {favorable: 'Favorable', reserve: 'À revoir', defavorable: 'Défavorable', arnaque: 'Arnaque probable'};
export const MOTIFS = {arnaque: 'Arnaque ou faux recruteur', argent: 'On demande de l\'argent', lien: 'Lien cassé ou faux', expiree: 'Offre expirée', erreur: 'Information fausse', autre: 'Autre'};

/* Petits outils */
export const now = () => Date.now();
export const today = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
export const sha = async s => {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
};
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sans 0/O ni 1/I, pour éviter les confusions
export const randCode = n => { const b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(x => ALPHA[x % ALPHA.length]).join(''); };
export const randToken = () => [...crypto.getRandomValues(new Uint8Array(32))].map(x => x.toString(16).padStart(2, '0')).join('');
export const clean = (v, max = 200) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
export const cleanLong = (v, max = 2000) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
export const validEmail = e => /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(e);
export const same = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

/* Une case d'export Excel : une valeur qui commence par = + - @ serait lue comme une formule. L'apostrophe la garde en texte. */
export const celluleSure = v => { const s = String(v ?? ''); return /^[=@\t\r]|^[+-](?![\d\s().,-]*$)/.test(s) ? "'" + s : s; };
/* Un lien publié sur le site : https:// ou http://, ou une page du site (#ecoles). Tout le reste (« javascript: »…) est écarté. */
export const lienSur = u => { u = String(u ?? '').trim(); return /^https?:\/\/[^\s"'<>]+$/i.test(u) || /^#[a-z0-9/-]+$/i.test(u) ? u : ''; };
const PIEGE = /^[\s\u0000-\u001f]*(javascript|data|vbscript)[\s\u0000-\u001f]*:/i;
const sansPiege = x => typeof x === 'string' ? (PIEGE.test(x) ? '' : x) : Array.isArray(x) ? x.map(sansPiege) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, sansPiege(v)])) : x;
/* Un nom écrit dans un formulaire ouvert à tous et repris dans un e-mail : aucun lien ne doit y rester cliquable,
   sinon un escroc pourrait faire partir son lien dans un e-mail de SYX Africa. */
export const nomSansLien = (v, max = 120) => clean(String(v ?? '').replace(/\b(?:https?|ftp):\/*\S*|\bwww\.\S*/gi, ' ').replace(/[<>/\\@]/g, ' ').replace(/\.(?=[\p{L}\d])/gu, '. '), max);

/* Empreinte d'un visiteur, sans garder son adresse IP. ADMIN_KEY sert de sel : sans elle, l'adresse ne se retrouve pas par essais. */
export const adresseIp = request => request.headers.get('cf-connecting-ip') || '';
export const empreinteVisiteur = (request, env, plus = '') => sha([adresseIp(request), plus, today(), env.ADMIN_KEY || ''].join('|'));

/* Limite d'appels gardée dans la base, donc la même pour tous les serveurs de Cloudflare (une limite en mémoire se contourne
   en changeant de serveur). Compte l'appel et rend true quand le maximum est dépassé. En cas de panne de la base, laisse passer. */
export const limite = async (env, quoi, qui, max, duree) => {
  if (!env.DB) return false;
  try {
    await ensure(env.DB);
    const t = now(), cle = quoi + '|' + (await sha([qui, env.ADMIN_KEY || ''].join('|'))).slice(0, 32);
    const r = await env.DB.prepare(`INSERT INTO limites (cle, n, fin) VALUES (?1, 1, ?2)
      ON CONFLICT (cle) DO UPDATE SET n = CASE WHEN fin < ?3 THEN 1 ELSE n + 1 END, fin = CASE WHEN fin < ?3 THEN ?2 ELSE fin END RETURNING n`).bind(cle, t + duree, t).first();
    if (Math.random() < 0.01) await env.DB.prepare('DELETE FROM limites WHERE fin < ?').bind(t).run();
    return r.n > max;
  } catch (e) { return false; }
};
export const HEURE = 3600e3, JOUR = 864e5;

/* Requêtes POST du site lui-même seulement (protection contre les formulaires d'autres sites).
   La taille est vérifiée pendant la lecture : un envoi géant est coupé avant d'être lu en entier. */
export const readBody = async (request, max = 1e6) => {
  const url = new URL(request.url), origin = request.headers.get('origin');
  if (origin && origin !== url.origin) return [null, json({erreur: 'origine'}, 403)];
  if (!(request.headers.get('content-type') || '').includes('application/json')) return [null, json({erreur: 'format'}, 415)];
  try {
    const bouts = []; let n = 0;
    if (request.body) for await (const b of request.body) { n += b.byteLength; if (n > max) return [null, json({erreur: 'trop-gros'}, 413)]; bouts.push(b); }
    const v = JSON.parse(await new Blob(bouts).text());
    return v && typeof v === 'object' && !Array.isArray(v) ? [v, null] : [null, json({erreur: 'format'}, 400)];
  } catch (e) { return [null, json({erreur: 'format'}, 400)]; }
};

/* Sessions : un jeton aléatoire dans un cookie protégé, dont seule l'empreinte est gardée en base */
export const SESSION_DAYS = 30;
export const cookieFor = (token, maxAge) => `syx_s=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
export const readSession = async (request, env) => {
  const m = /(?:^|;\s*)syx_s=([a-f0-9]{64})/.exec(request.headers.get('cookie') || '');
  if (!m) return null;
  const s = await env.DB.prepare('SELECT s.compte_id, s.expire, c.* FROM sessions s JOIN comptes c ON c.id = s.compte_id WHERE s.hash = ?').bind(await sha(m[1])).first();
  if (!s || s.expire < now()) return null;
  return s;
};

/* Compte supprimé : ce qui reste ailleurs dans la base avec l'adresse e-mail confirmée de la personne (Premium, alertes, formulaires).
   L'adresse seule sert à retrouver ces lignes : le numéro de téléphone n'est pas vérifié, il pourrait être celui de quelqu'un d'autre.
   Les encaissements notés par le fondateur restent dans ses comptes. Chaque table peut ne pas exister encore, d'où un essai par table. */
export const effacerTraces = async (DB, c) => {
  const email = String(c.email || '').toLowerCase();
  for (const [sql, ...v] of [
    ['DELETE FROM espace_donnees WHERE compte_id = ?', c.id],
    ['DELETE FROM suspensions WHERE compte_id = ?', c.id],
    ['DELETE FROM essais_mdp WHERE compte_id = ?', c.id],
    ['DELETE FROM consultants WHERE compte_id = ?', c.id],
    ["DELETE FROM fichiers_bouts WHERE fichier_id IN (SELECT id FROM fichiers WHERE compte_id = ?1 OR (cible = 'courrier' AND cible_id IN (SELECT id FROM courrier WHERE de = ?1 OR a = ?1)) OR (cible = 'fil' AND cible_id IN (SELECT id FROM fil WHERE compte_id = ?1)) OR (cible = 'rep' AND cible_id IN (SELECT id FROM fil_reponses WHERE (cible = 'fil' AND cible_id IN (SELECT id FROM fil WHERE compte_id = ?1)) OR (cible = 'bureau' AND cible_id IN (SELECT id FROM bureau WHERE compte_id = ?1)))))", c.id],
    ['DELETE FROM fichiers WHERE id NOT IN (SELECT fichier_id FROM fichiers_bouts) AND cree_le < ?', Date.now() - 36e5],
    ['DELETE FROM fichiers WHERE compte_id = ?', c.id],
    ['DELETE FROM courrier WHERE de = ?1 OR a = ?1', c.id],
    ['DELETE FROM photos WHERE compte_id = ?', c.id],
    ['DELETE FROM engagements WHERE compte_id = ?', c.id],
    ["DELETE FROM fil_marques WHERE fil_id IN (SELECT -id FROM fil_reponses WHERE compte_id = ?1 OR (cible = 'fil' AND cible_id IN (SELECT id FROM fil WHERE compte_id = ?1)) OR (cible = 'bureau' AND cible_id IN (SELECT id FROM bureau WHERE compte_id = ?1)))", c.id],
    ["DELETE FROM fil_reponses WHERE cible = 'bureau' AND cible_id IN (SELECT id FROM bureau WHERE compte_id = ?)", c.id],
    ['DELETE FROM bureau WHERE compte_id = ?', c.id],
    ["DELETE FROM fil_reponses WHERE compte_id = ?1 OR (cible = 'fil' AND cible_id IN (SELECT id FROM fil WHERE compte_id = ?1))", c.id],
    ['DELETE FROM fil_marques WHERE compte_id = ?1 OR fil_id IN (SELECT id FROM fil WHERE compte_id = ?1)', c.id],
    ['DELETE FROM fil WHERE compte_id = ?', c.id],
    ['DELETE FROM fil_membres WHERE compte_id = ?', c.id],
    ['DELETE FROM equipe_fiches WHERE compte_id = ?', c.id],
    ["DELETE FROM equipe_commun WHERE compte_id = ? AND genre = 'evenement'", c.id],
    ["DELETE FROM alertes WHERE canal = 'email' AND contact = ?", email],
    ['DELETE FROM alertes WHERE compte_id = ?1 OR (confirme = 0 AND demandeur = ?1)', c.id],
    ['DELETE FROM premium_envois WHERE premium_id IN (SELECT id FROM premium WHERE lower(email) = ?)', email],
    ['DELETE FROM premium WHERE lower(email) = ?', email],
    ['DELETE FROM participations WHERE lower(email) = ?', email],
    ['UPDATE signalements SET contact = NULL WHERE lower(contact) = ?', email],
    ["UPDATE enquete SET contact = NULL WHERE contact IS NOT NULL AND lower(json_extract(contact, '$.email')) = ?", email]
  ]) { try { await DB.prepare(sql).bind(...v).run(); } catch (e) {} }
};

/* Accès du fondateur : la clé ADMIN_KEY (réglée dans Cloudflare) dans l'en-tête x-cle-admin */
export const adminCheck = (request, env) => {
  if (!env.ADMIN_KEY) return json({etat: 'sans-cle'}, 503);
  if (!same(request.headers.get('x-cle-admin') || '', env.ADMIN_KEY)) return json({etat: 'refuse'}, 401);
  if (!env.DB) return json({etat: 'sans-base'}, 503);
  return null;
};

/* E-mails, envoyés avec Brevo (BREVO_API_KEY et MAIL_FROM réglés dans Cloudflare) */
export const canMail = env => !!(env.BREVO_API_KEY && env.MAIL_FROM);
// Adresse qui reçoit les réponses des visiteurs
export const CONTACT = 'contact@syxafrica.com';
export const ADR_FONDATEUR = 'badague@syxafrica.com';
// repondreA : adresse qui reçoit la réponse de la personne (facultatif ; sinon MAIL_FROM). de : adresse d'envoi (facultatif ; sinon MAIL_FROM)
export const sendMail = async (env, to, subject, text, html, repondreA, de) => {
  if (!canMail(env)) return false;
  const r = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json'},
    body: JSON.stringify({sender: {email: de || env.MAIL_FROM, name: 'SYX Africa'}, to: [{email: to}], ...(repondreA ? {replyTo: {email: repondreA, name: 'SYX Africa'}} : {}), subject, textContent: text, htmlContent: (html || mailHtml(text, null, /^Hello\b/.test(String(text)))).replace(/\{\{SITE\}\}/g, siteUrl(env))})
  });
  return r.ok;
};
/* Adresse d'envoi des réponses aux messages : ADR_FONDATEUR pour le fondateur, CONTACT pour l'équipe.
   Brevo accepte un e-mail d'une adresse inconnue, puis le jette sans rien dire : on lui demande donc d'abord
   si le domaine est authentifié, ou si l'adresse est validée. Sinon, la réponse part avec MAIL_FROM. */
let expVu = {le: 0, domaine: false, valides: []};
export const expediteur = async (env, voulue) => {
  if (!canMail(env)) return {adresse: '', repondreA: CONTACT, confirmee: false};
  const bon = () => voulue === String(env.MAIL_FROM).trim().toLowerCase() || expVu.domaine || expVu.valides.includes(voulue);
  // Une réponse positive est gardée dix minutes ; une réponse négative est redemandée, pour voir un réglage qui vient d'être fait
  if (now() - expVu.le > 10 * 6e4 || !bon()) {
    const lire = u => fetch('https://api.brevo.com/v3/' + u, {headers: {'api-key': env.BREVO_API_KEY, accept: 'application/json'}, signal: AbortSignal.timeout(4000)}).then(r => r.ok ? r.json() : null).catch(() => null);
    const [dom, exp] = await Promise.all([lire('senders/domains/' + CONTACT.split('@')[1]), lire('senders')]);
    expVu = {le: now(), domaine: !!dom && dom.authenticated === true, valides: ((exp && exp.senders) || []).filter(x => x.active === true).map(x => String(x.email).toLowerCase())};
  }
  return bon() ? {adresse: voulue, repondreA: voulue, confirmee: true} : {adresse: env.MAIL_FROM, repondreA: CONTACT, confirmee: false};
};
/* Adresse publique du site, pour les images des e-mails (le logo). SITE_URL dans Cloudflare la remplace, par exemple https://syxafrica.com. */
export const siteUrl = env => String((env && env.SITE_URL) || 'https://syxafrica.com').replace(/\/+$/, '');
const escHtml = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
/* Formules communes des e-mails : la personne est appelée par son nom complet, tel qu'elle l'a écrit */
export const nomComplet = c => [c && c.prenom, c && c.nom].map(x => String(x || '').trim()).filter(Boolean).join(' ');
// Sexe indiqué par la personne elle-même, facultatif (jamais deviné à partir du prénom) : il donne « Madame » ou « Monsieur »
// dans les messages : « Bonjour Madame Awa Mahamat, ». Sans réponse, le nom complet seul. En anglais : « Dear Awa Mahamat, »
const SEXES = {femme: 'femme', homme: 'homme', madame: 'femme', monsieur: 'homme'};
export const CIVILITES = {femme: 'Madame', homme: 'Monsieur'};
export const civilite = v => SEXES[String(v || '').toLowerCase()] || null;
export const salut = (nom, en, civ) => {
  const n = String(nom || '').trim(), c = CIVILITES[civilite(civ)];
  if (en) return n ? `Dear ${n},` : 'Hello,';
  return n ? `Bonjour ${c ? c + ' ' : ''}${n},` : (c ? `Bonjour ${c},` : 'Bonjour,');
};
export const aide = (env, en) => en ? `If you have any question, write to us from the Contact page: ${siteUrl(env)}/#contact` : `Pour toute question, écrivez-nous depuis la page Contact : ${siteUrl(env)}/#contact`;
export const signature = (env, en) => `${aide(env, en)}\n\n${en ? 'Kind regards,\nThe SYX Africa team' : 'Bien cordialement,\nL’équipe SYX Africa'}`;
const lienHtml = t => escHtml(t).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)»]/g, u => `<a href="${u}" style="color:#0b4a8f;word-break:break-all">${u}</a>`);
export const mailHtml = (text, big, en) => `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;background:#f3f5f9;font-family:Arial,sans-serif;color:#141a26">
<div style="max-width:520px;margin:0 auto;padding:28px 18px"><div style="background:#102653;color:#fff;border-radius:16px 16px 0 0;padding:14px 24px;font-weight:bold;font-size:20px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding-right:12px;vertical-align:middle"><img src="{{SITE}}/logo-syx-africa-blanc.png" width="44" height="44" alt="" style="display:block;width:44px;height:44px;border:0"></td><td style="vertical-align:middle;color:#fff;font-family:Arial,sans-serif;font-weight:bold;font-size:20px;letter-spacing:.02em">SYX Africa</td></tr></table></div>
<div style="background:#fff;border-radius:0 0 16px 16px;padding:24px;line-height:1.55;font-size:15px">${big ? `<div style="font-size:34px;letter-spacing:8px;font-weight:bold;text-align:center;margin:8px 0 20px;color:#102653">${escHtml(big)}</div>` : ''}${String(text).split(/\n{2,}/).map(p => `<p style="margin:0 0 14px">${lienHtml(p).replace(/\n/g, '<br>')}</p>`).join('')}</div>
<p style="font-size:12px;color:#5b6477;text-align:center;line-height:1.5">syxafrica.com</p></div></body></html>`;

/* Règles du programme Ambassadeurs, lues dans data/ambassadeurs.json (modifiable dans l'éditeur) */
export const ambRules = async (env, request) => {
  try {
    const r = await env.ASSETS.fetch(new URL('/data/ambassadeurs.json', request.url));
    if (r.ok) return await r.json();
  } catch (e) {}
  return {points: {inscrit: 1, contribution: 3, organisation: 10, partenariat: 30}, niveaux: []};
};

/* Filleuls d'un ambassadeur, avec leur état :
   en attente (code demandé, adresse pas encore confirmée), confirmé (compte créé), actif (venu au moins
   deux autres jours dans les 30 jours qui suivent l'inscription). */
export const FILLEULS_SQL = `SELECT c.id, c.prenom, c.nom, c.categorie, c.pays, c.cree_le,
    (SELECT COUNT(*) FROM visites v WHERE v.compte_id = c.id AND v.jour > c.jour_inscription
       AND v.jour <= date(c.jour_inscription, '+30 days')) AS jours
  FROM comptes c WHERE c.ref = ? ORDER BY c.cree_le DESC`;
export const PENDING_SQL = `SELECT COUNT(*) AS n FROM codes k WHERE k.ref = ? AND k.cree_le > ?
  AND NOT EXISTS (SELECT 1 FROM comptes c WHERE c.email = k.email)`;

export const summarize = (amb, filleuls, pending, contribs, rules) => {
  const P = rules.points || {};
  const actifs = filleuls.filter(f => f.jours >= 2).length;
  const ok = t => contribs.filter(c => c.type === t && c.statut === 'valide').length;
  const pts = actifs * (P.inscrit || 0) + ok('contribution') * (P.contribution || 0) + ok('organisation') * (P.organisation || 0) + ok('partenariat') * (P.partenariat || 0);
  const mois = amb.accepte_le ? Math.floor((now() - amb.accepte_le) / (30.44 * 864e5)) : 0;
  const niveaux = (rules.niveaux || []).map((n, i) => ({niveau: i + 1, nom: n.nom_fr, mois: n.mois, points: n.points, atteint: mois >= n.mois && pts >= n.points}));
  const parCategorie = {};
  filleuls.forEach(f => { const k = f.categorie || 'autre'; parCategorie[k] = parCategorie[k] || {actifs: 0, confirmes: 0}; parCategorie[k][f.jours >= 2 ? 'actifs' : 'confirmes']++; });
  return {points: pts, mois, actifs, confirmes: filleuls.length - actifs, attente: pending, parCategorie, niveaux,
    contributions: {valides: ok('contribution'), organisations: ok('organisation'), partenariats: ok('partenariat'), en_attente: contribs.filter(c => c.statut === 'en_attente').length}};
};
export const CATEGORIES = {lyceen: 'Lycéen ou élève', etudiant: 'Étudiant', diplome: 'Jeune diplômé', emploi: 'En recherche d\'emploi', entrepreneur: 'Porteur de projet ou entrepreneur', autre: 'Autre'};

/* Rubriques que l'équipe peut modifier, décrites dans /espace/rubriques.json (tiré de admin/config.yml) */
export const rubriques = async (env, request) => {
  const r = await env.ASSETS.fetch(new URL('/espace/rubriques.json', request.url));
  return r.ok ? r.json() : {};
};
// Rubriques sans formulaire, pour lesquelles on propose une correction en texte libre
export const CORRECTIONS = {filieres: 'Filières et métiers', rentree: 'Rentrée et inscriptions', pages: 'Autres pages du site'};

/* Nettoie une fiche proposée selon la description de sa rubrique : seuls les champs connus sont gardés */
const cleanField = (f, v) => {
  if (v === undefined || v === null || v === '') return undefined;
  switch (f.w) {
    case 'boolean': return v === true || v === 'true';
    case 'number': { const n = Number(v); return Number.isFinite(n) ? (f.value_type === 'int' ? Math.round(n) : n) : undefined; }
    case 'datetime': return /^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) : undefined;
    case 'select': {
      const ok = (f.o || []).map(o => String(o.value));
      if (f.multiple) { const a = (Array.isArray(v) ? v : [v]).map(String).filter(x => ok.includes(x)); return a; }
      return ok.includes(String(v)) ? (typeof (f.o || []).find(o => String(o.value) === String(v)).value === 'number' ? Number(v) : String(v)) : undefined;
    }
    case 'list': {
      const a = Array.isArray(v) ? v : String(v).split(',');
      if (f.f) return a.filter(x => x && typeof x === 'object').slice(0, 50).map(x => cleanItem(f.f, x)).filter(x => Object.keys(x).length);
      if (f.f1) return a.map(x => clean(typeof x === 'object' ? x[f.f1.n] : x, 200)).filter(Boolean).slice(0, 100);
      return a.map(x => clean(x, 200)).filter(Boolean).slice(0, 100);
    }
    case 'text': return cleanLong(v, 8000) || undefined;
    // Champs d'adresse (lien, lien_admission, lien2…) : seulement un vrai lien, jamais « javascript: »
    default: return (/^lien(?!.*texte)/.test(f.n) ? lienSur(clean(v, 600)) : clean(v, 600)) || undefined;
  }
};
export const cleanItem = (fields, item) => {
  const out = {};
  fields.forEach(f => { const v = cleanField(f, item ? item[f.n] : undefined); if (v !== undefined) out[f.n] = v; });
  return out;
};
export const missingFields = (fields, item) => fields.filter(f => !f.opt && f.w !== 'boolean' && (item[f.n] === undefined || (Array.isArray(item[f.n]) && !item[f.n].length))).map(f => f.l);

/* Publication sur le site : modifie le fichier data/… dans GitHub (GITHUB_TOKEN réglé dans Cloudflare).
   Cloudflare remet le site en ligne tout seul en une à deux minutes. */
const b64enc = s => { const b = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < b.length; i += 0x8000) r += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(r); };
const b64dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, '')), c => c.charCodeAt(0)));
// Informations publiques d'une école, envoyées par elle et relues par le fondateur (data/ecoles-fiches.json)
export const ficheEcole = b => {
  const lien = String(b.site_web || '').trim();
  return {ecole: clean(b.ecole, 220), pays: /^[A-Z]{2}$/.test(String(b.pays || '')) ? b.pays : '', ville: clean(b.ville, 80), adresse: clean(b.adresse, 200),
    site_web: /^https?:\/\/[^\s"'<>]+$/i.test(lien) ? lien.slice(0, 300) : '', filieres: cleanLong(b.filieres, 2500), diplomes: clean(b.diplomes, 300), conditions: cleanLong(b.conditions, 1200),
    frais: cleanLong(b.frais, 600), inscriptions: cleanLong(b.inscriptions, 400), tel_public: /^[+\d][\d\s().\/-]{5,60}$/.test(String(b.tel_public || '').trim()) ? clean(b.tel_public, 60) : '', email_public: validEmail(clean(b.email_public, 254)) ? clean(b.email_public, 254).toLowerCase() : ''};
};
export const canPublish = env => !!env.GITHUB_TOKEN;
export const publishChange = async (env, file, mutate, message) => {
  const repo = env.GITHUB_REPO || 'silasbadague-rgb/syx-africa', branch = env.GITHUB_BRANCH || 'main';
  const api = `https://api.github.com/repos/${repo}/contents/${file}`;
  const h = {authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': 'syx-africa-espace', 'x-github-api-version': '2022-11-28'};
  const g = await fetch(`${api}?ref=${branch}`, {headers: h});
  if (!g.ok) throw new Error('lecture GitHub ' + g.status);
  const cur = await g.json();
  const data = JSON.parse(b64dec(cur.content));
  mutate(data);
  const p = await fetch(api, {method: 'PUT', headers: {...h, 'content-type': 'application/json'}, body: JSON.stringify({message, content: b64enc(JSON.stringify(data, null, 1)), sha: cur.sha, branch})});
  if (!p.ok) throw new Error('écriture GitHub ' + p.status);
  const r = await p.json();
  return (r.commit && r.commit.html_url) || '';
};
const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/* Applique une proposition à la liste. L'élément visé est retrouvé par son contenu d'origine,
   pour ne jamais écraser une fiche qui a changé entre-temps. */
export const applyProposal = (data, prop, fields) => {
  const L = data.liste; if (!Array.isArray(L)) throw new Error('liste absente');
  const avant = prop.avant ? JSON.parse(prop.avant) : null, apres = prop.apres ? sansPiege(JSON.parse(prop.apres)) : null;
  if (prop.action === 'ajout') { L.unshift(apres); return; }
  let i = Number.isInteger(prop.idx) && sameJson(L[prop.idx], avant) ? prop.idx : L.findIndex(x => sameJson(x, avant));
  if (i < 0) throw new Error('fiche modifiée entre-temps');
  if (prop.action === 'suppression') { L.splice(i, 1); return; }
  // On garde l'ordre des champs, les champs vides d'origine et ceux que le formulaire ne connaît pas
  const known = new Set((fields || []).map(f => f.n)), out = {};
  Object.keys(avant || {}).forEach(k => { if (k in apres) out[k] = apres[k]; else if (!known.has(k) || avant[k] === '') out[k] = avant[k]; });
  Object.keys(apres).forEach(k => { if (!(k in out)) out[k] = apres[k]; });
  L[i] = out;
};
