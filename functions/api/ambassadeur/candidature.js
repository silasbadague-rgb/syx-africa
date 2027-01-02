// Candidature au programme Ambassadeurs, depuis un compte confirmé.
// Le fondateur la reçoit par e-mail et décide depuis son espace (/admin).

import {json, ensure, readBody, readSession, now, clean, cleanLong, notify, logJ} from '../_base.js';

const FIELDS = ['nom', 'pays', 'communaute', 'reseaux', 'motivation', 'promotion', 'disponibilite', 'langue_documents', 'telephone'];

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  await ensure(env.DB);
  const me = await readSession(request, env);
  if (!me) return json({connecte: false}, 401);
  if (b.majeur !== 'oui' || b.charte !== 'oui' || b.reglement !== 'oui') return json({erreur: 'charte'}, 400);
  const form = {}; FIELDS.forEach(k => { const v = cleanLong(b[k], 1500); if (v) form[k] = v; });
  if (!form.nom || !form.motivation) return json({erreur: 'champs'}, 400);
  const prev = await env.DB.prepare('SELECT statut FROM ambassadeurs WHERE compte_id = ?').bind(me.id).first();
  if (prev && prev.statut !== 'refuse') return json({erreur: 'deja', statut: prev.statut}, 409);
  await env.DB.prepare(`INSERT INTO ambassadeurs (compte_id, statut, formulaire, candidate_le) VALUES (?, 'candidature', ?, ?)
    ON CONFLICT(compte_id) DO UPDATE SET statut = 'candidature', formulaire = excluded.formulaire, candidate_le = excluded.candidate_le, decide_le = NULL, message = NULL`)
    .bind(me.id, JSON.stringify(form), now()).run();
  await logJ(env, `${me.prenom} (${me.email})`, 'Candidature ambassadeur', form.communaute || '');
  {
    const site = new URL(request.url).origin;
    await notify(env, 'candidatures', `Nouvelle candidature ambassadeur : ${clean(form.nom, 60)}`,
      `${form.nom} (${me.email}) a envoyé sa candidature au programme Ambassadeurs.\n\nPays et ville : ${form.pays || '—'}\nCommunauté : ${form.communaute || '—'}\n\nMotivation :\n${form.motivation}\n\nPour accepter ou refuser : ${site}/admin/#membres/candidatures`);
  }
  return json({ok: true});
}
