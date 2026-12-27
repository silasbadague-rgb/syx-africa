// Alertes personnalisées : outils partagés (ce fichier n'exporte aucun gestionnaire, il ne crée donc aucune adresse).
// Les inscrits sont gardés dans la base Cloudflare D1 liée sous le nom DB (la même que les comptes).
// Les e-mails partent avec Brevo (BREVO_API_KEY et MAIL_FROM), l'accès du fondateur se fait avec ADMIN_KEY.

export const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'}
});

let ready = false;
export const ensure = async db => {
  if (ready) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS alertes (
      id INTEGER PRIMARY KEY AUTOINCREMENT, canal TEXT NOT NULL, contact TEXT NOT NULL, nom TEXT, pays TEXT, niveau TEXT,
      interets TEXT, domaines TEXT, langue TEXT, jeton TEXT NOT NULL, cree_le INTEGER NOT NULL, maj_le INTEGER NOT NULL,
      dernier_envoi INTEGER, nb_envois INTEGER NOT NULL DEFAULT 0, confirme INTEGER NOT NULL DEFAULT 1, compte_id INTEGER, demandeur INTEGER,
      attente TEXT, jeton_ok TEXT, demande_le INTEGER, confirmation_le INTEGER, UNIQUE (canal, contact))`),
    db.prepare('CREATE TABLE IF NOT EXISTS alertes_vues (id TEXT PRIMARY KEY, vu_le INTEGER NOT NULL)')
  ]);
  // Colonnes de la confirmation par e-mail, ajoutées aux bases créées avant elle. Les inscrits déjà présents restent confirmés (valeur 1).
  const la = new Set((await db.prepare('PRAGMA table_info(alertes)').all()).results.map(c => c.name));
  for (const [nom, type] of [['confirme', 'INTEGER NOT NULL DEFAULT 1'], ['compte_id', 'INTEGER'], ['demandeur', 'INTEGER'], ['attente', 'TEXT'], ['jeton_ok', 'TEXT'], ['demande_le', 'INTEGER'], ['confirmation_le', 'INTEGER']]) {
    if (!la.has(nom)) try { await db.prepare(`ALTER TABLE alertes ADD COLUMN ${nom} ${type}`).run(); } catch (e) {}
  }
  ready = true;
};

export const clean = (v, max = 200) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
export const validEmail = e => /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(e);
// Numéro WhatsApp au format international, chiffres seulement (indicatif du pays compris), par exemple 237690000000
export const phone = v => { const d = String(v || '').replace(/[^\d]/g, '').replace(/^00/, ''); return d.length >= 8 && d.length <= 15 ? d : ''; };
export const same = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};
export const randToken = () => [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
export const adminCheck = (request, env) => {
  if (!env.ADMIN_KEY) return json({etat: 'sans-cle'}, 503);
  if (!same(request.headers.get('x-cle-admin') || '', env.ADMIN_KEY)) return json({etat: 'refuse'}, 401);
  if (!env.DB) return json({etat: 'sans-base'}, 503);
  return null;
};

/* Les opportunités du site, ramenées à une forme commune pour les comparer au profil de chaque inscrit */
export const slugOf = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const two = (o, k) => [o[k + '_fr'] || o[k] || '', o[k + '_en'] || o[k + '_fr'] || o[k] || ''];
const SRC = [
  ['bourses', 'bourses', x => ({n: [x.nom, x.nom], niv: x.niveaux || [], dom: x.domaines && x.domaines.length ? x.domaines : ['*'], pays: x.pays_eligibles || [], dl: x.cloturee ? '' : x.date_limite || '', u: x.lien, closed: !!x.cloturee})],
  ['offres', 'emplois', x => ({n: two(x, 'nom'), pays: x.pays || [], dl: x.date_limite || '', u: x.lien, type: x.type || ''})],
  ['formations', 'formations', x => ({n: [x.nom, x.nom], u: x.lien})],
  ['concours', 'concours', x => ({n: [x.nom, x.nom_en || x.nom], pays: x.pays || [], dl: x.date_limite || x.date_epreuves || '', u: x.lien})],
  ['agriculture', 'agriculture', x => ({n: two(x, 'nom'), pays: x.pays || [], dl: x.date_limite || '', u: x.lien})]
];
// Rubriques que l'inscrit coche sur le site
export const RUB = {bourses: 'bourses', emplois: 'emplois', formations: 'formations', concours: 'concours', agriculture: 'entreprendre'};
export const loadItems = async (env, origin) => {
  const out = [];
  for (const [file, page, map] of SRC) {
    try {
      const r = await env.ASSETS.fetch(new Request(origin + '/data/' + file + '.json'));
      if (!r.ok) continue;
      const j = await r.json();
      (j.liste || []).forEach(x => { const it = map(x); if (!it.n[0] || it.closed) return; it.page = page; it.id = page + '/' + slugOf(it.n[0]); out.push(it); });
    } catch (e) {}
  }
  const today = new Date().toISOString().slice(0, 10);
  return out.filter(it => !it.dl || String(it.dl).slice(0, 10) >= today);
};
const NIV = {'Lycée': ['Lycée'], Licence: ['Licence'], Master: ['Master', 'Leadership'], Doctorat: ['Doctorat']};
export const matches = (s, it) => {
  const ints = (s.interets || '').split(',').filter(Boolean);
  if (ints.length && !ints.includes(RUB[it.page])) return false;
  if (s.pays && it.pays && it.pays.length && !it.pays.includes(s.pays)) return false;
  if (it.page === 'bourses') {
    if (NIV[s.niveau] && it.niv.length && !it.niv.some(n => NIV[s.niveau].includes(n))) return false;
    const doms = (s.domaines || '').split(',').filter(Boolean);
    if (doms.length && !it.dom.includes('*') && !it.dom.some(d => doms.includes(d))) return false;
  }
  return true;
};
