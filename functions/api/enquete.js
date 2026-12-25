// Enquête étudiants (page /enquete) : un visiteur envoie ses réponses, gardées dans la base D1.
// Les questions sont décrites dans /enquete/questions.json : seules les réponses prévues y sont acceptées.
// Les réponses se consultent et se téléchargent en Excel dans /admin, onglet « Enquête étudiants ».
// POST /api/enquete {langue, reponses: {q1: 'TD', q5: ['maths', 'svt'], q14: '...', q21: 'awa@exemple.com'}}

import {json, ensure, readBody, now, today, sha, clean, cleanLong, validEmail, logJ} from './_base.js';

const TABLE = [
  `CREATE TABLE IF NOT EXISTS enquete (
    id INTEGER PRIMARY KEY AUTOINCREMENT, cree_le INTEGER NOT NULL, jour TEXT NOT NULL, langue TEXT, pays TEXT,
    reponses TEXT NOT NULL, contact TEXT, visiteur TEXT, version INTEGER)`,
  'CREATE INDEX IF NOT EXISTS enquete_jour ON enquete (jour)'
];
export const ensureEnquete = async db => { await ensure(db); await db.batch(TABLE.map(s => db.prepare(s))); };

export const questions = async (env, request) => {
  const r = await env.ASSETS.fetch(new URL('/enquete/questions.json', request.url));
  if (!r.ok) throw new Error('questions absentes');
  return r.json();
};

/* Garde seulement les réponses qui correspondent aux questions et à leurs options */
/* Âge et situation qui vont rarement ensemble : la personne a confirmé dans la page, la réponse est gardée et marquée « à vérifier » */
export const ageOdd = r => ({moins16: ['licence', 'master', 'diplome'], '16-18': ['master', 'diplome'], '19-21': ['master'], plus30: ['terminale']}[r.q37] || []).includes(r.q2);

export const cleanAnswers = (Q, raw) => {
  const out = {}, missing = [];
  // Une question liée à une autre réponse (« si ») n'est posée, et donc obligatoire, que si cette réponse est donnée
  const R = raw || {}, match = c => Object.entries(c).some(([k, v]) => Array.isArray(v) ? v.includes(R[k]) : R[k] === v);
  const shown = q => (!q.si || match(q.si)) && !(q.sauf && match(q.sauf));
  for (const q of Q.sections.flatMap(s => s.questions)) {
    if (!shown(q)) continue;
    const v = raw ? raw[q.id] : undefined, ok = (q.options || []).map(o => o.v);
    let x;
    if (q.type === 'select' || q.type === 'radio') x = ok.includes(v) ? v : undefined;
    else if (q.type === 'check') {
      let a = (Array.isArray(v) ? v : []).filter((y, i, s) => ok.includes(y) && s.indexOf(y) === i);
      if (q.max) a = a.slice(0, q.max);
      x = a.length ? a : undefined;
    } else if (q.type === 'scale') { const n = Number(v); x = Number.isInteger(n) && n >= 1 && n <= 5 ? n : undefined; }
    else if (q.type === 'text') x = cleanLong(v, 3000) || undefined;
    else if (q.type === 'email') { const e = clean(v, 200).toLowerCase(); x = validEmail(e) ? e : undefined; }
    else if (q.type === 'tel') { const n = clean(v, 40); x = /^\+?[\d\s().-]{6,30}$/.test(n) ? n : undefined; }
    else x = clean(v, 200) || undefined;
    if (x !== undefined) out[q.id] = x; else if (q.req) missing.push(q.id);
  }
  return [out, missing];
};

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  if (b.site) return json({ok: true}); // champ piège invisible : rempli seulement par les robots
  await ensureEnquete(env.DB);
  const Q = await questions(env, request);
  const [rep, missing] = cleanAnswers(Q, b.reponses);
  if (missing.length) return json({erreur: 'champs', manque: missing}, 400);
  const visiteur = await sha((request.headers.get('cf-connecting-ip') || '') + '|enquete|' + today());
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM enquete WHERE visiteur = ?').bind(visiteur).first();
  if ((n && n.n) >= 8) return json({erreur: 'trop'}, 429); // un même réseau (cybercafé, campus) peut répondre plusieurs fois, pas sans limite
  // Prénom, e-mail et WhatsApp sont rangés à part, pour pouvoir partager les réponses sans eux
  const c = {prenom: rep.q20, email: rep.q21, whatsapp: rep.q22};
  ['q20', 'q21', 'q22'].forEach(k => delete rep[k]);
  if (ageOdd(rep)) rep._verifier = 1;
  const contact = c.prenom || c.email || c.whatsapp ? JSON.stringify(c) : null;
  await env.DB.prepare('INSERT INTO enquete (cree_le, jour, langue, pays, reponses, contact, visiteur, version) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(now(), today(), b.langue === 'en' ? 'en' : 'fr', rep.q1 || null, JSON.stringify(rep), contact, visiteur, Q.version || 1).run();
  await logJ(env, 'Visiteur', 'Réponse à l\'enquête', rep.q1 || '');
  return json({ok: true});
}
