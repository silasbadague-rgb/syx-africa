// Enquête étudiants (page /enquete) : un visiteur envoie ses réponses, gardées dans la base D1.
// Les questions sont décrites dans /enquete/questions.json : seules les réponses prévues y sont acceptées.
// Les réponses se consultent et se téléchargent en Excel dans /admin, onglet « Enquête étudiants ».
// POST /api/enquete {langue, reponses: {q1: 'TD', q5: ['maths', 'svt'], q14: '...'}}

import {json, ensure, readBody, now, today, sha, clean, cleanLong, logJ} from './_base.js';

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
export const cleanAnswers = (Q, raw) => {
  const out = {}, missing = [];
  for (const q of Q.sections.flatMap(s => s.questions)) {
    const v = raw ? raw[q.id] : undefined, ok = (q.options || []).map(o => o.v);
    let x;
    if (q.type === 'select' || q.type === 'radio') x = ok.includes(v) ? v : undefined;
    else if (q.type === 'check') {
      let a = (Array.isArray(v) ? v : []).filter((y, i, s) => ok.includes(y) && s.indexOf(y) === i);
      if (q.max) a = a.slice(0, q.max);
      x = a.length ? a : undefined;
    } else if (q.type === 'scale') { const n = Number(v); x = Number.isInteger(n) && n >= 1 && n <= 5 ? n : undefined; }
    else if (q.type === 'text') x = cleanLong(v, 3000) || undefined;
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
  const contact = rep.q20 || null; delete rep.q20; // le contact est rangé à part, pour pouvoir partager les réponses sans lui
  await env.DB.prepare('INSERT INTO enquete (cree_le, jour, langue, pays, reponses, contact, visiteur, version) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(now(), today(), b.langue === 'en' ? 'en' : 'fr', rep.q1 || null, JSON.stringify(rep), contact, visiteur, Q.version || 1).run();
  await logJ(env, 'Visiteur', 'Réponse à l\'enquête', rep.q1 || '');
  return json({ok: true});
}
