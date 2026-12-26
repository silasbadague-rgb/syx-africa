// Un membre de l'équipe propose d'ajouter, de modifier ou de supprimer une fiche d'une rubrique
// à laquelle le fondateur lui a donné accès, ou envoie une correction en texte libre.
// En mode « validation », la proposition attend l'accord du fondateur. En mode « direct », elle est publiée tout de suite.

import {json, ensure, readBody, readSession, now, cleanLong, clean, rubriques, CORRECTIONS, cleanItem, missingFields, canPublish, publishChange, applyProposal, notify, logJ} from '../_base.js';

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  await ensure(env.DB);
  const me = await readSession(request, env);
  if (!me) return json({connecte: false}, 401);
  const eq = await env.DB.prepare('SELECT * FROM equipe WHERE compte_id = ?').bind(me.id).first();
  if (!eq) return json({erreur: 'acces'}, 403);
  const allowed = JSON.parse(eq.rubriques || '[]');
  const rub = String(b.rubrique || '');
  if (!allowed.includes(rub) && !allowed.includes('*')) return json({erreur: 'acces'}, 403);
  const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM propositions WHERE compte_id = ? AND statut = 'en_attente'").bind(me.id).first();
  if ((n && n.n) >= 100) return json({erreur: 'trop'}, 429);
  const t = now();

  if (CORRECTIONS[rub] || b.action === 'correction') {
    const texte = cleanLong(b.texte, 4000);
    if (texte.length < 10) return json({erreur: 'texte'}, 400);
    await env.DB.prepare("INSERT INTO propositions (compte_id, rubrique, action, texte, cree_le) VALUES (?, ?, 'correction', ?, ?)").bind(me.id, rub, texte, t).run();
    await logJ(env, `${me.prenom} (${me.email})`, 'Correction proposée', `${CORRECTIONS[rub] || rub} : ${texte.slice(0, 200)}`);
    await notify(env, 'propositions', `Correction proposée : ${CORRECTIONS[rub] || rub}`, `${me.prenom} (${me.email}) propose une correction.\n\n${texte}\n\n${new URL(request.url).origin}/admin/#membres/propositions`);
    return json({ok: true, statut: 'en_attente'});
  }

  const R = (await rubriques(env, request))[rub];
  if (!R) return json({erreur: 'rubrique'}, 400);
  const action = ['ajout', 'modif', 'suppression'].includes(b.action) ? b.action : null;
  if (!action) return json({erreur: 'action'}, 400);
  if (action === 'suppression' && eq.role !== 'gestionnaire') return json({erreur: 'acces'}, 403);
  const apres = action === 'suppression' ? null : cleanItem(R.fields, b.apres || {});
  if (apres) { const miss = missingFields(R.fields, apres); if (miss.length) return json({erreur: 'champs', manque: miss}, 400); }
  // Accès limité à un pays (ambassadeurs) : la fiche proposée et la fiche modifiée doivent être de ce pays
  if (eq.pays) {
    const pp = x => x && typeof x === 'object' ? String(Array.isArray(x.pays) ? x.pays.join(',') : x.pays || '').toUpperCase() : '';
    if ((apres && pp(apres) !== eq.pays) || (action !== 'ajout' && pp(b.avant) !== eq.pays)) return json({erreur: 'pays', pays: eq.pays}, 403);
  }
  const avant = action === 'ajout' ? null : JSON.stringify(b.avant ?? null);
  const idx = Number.isInteger(b.index) ? b.index : null;
  const note = clean(b.note, 300) || null;
  const r = await env.DB.prepare('INSERT INTO propositions (compte_id, rubrique, action, idx, avant, apres, texte, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id')
    .bind(me.id, rub, action, idx, avant, apres ? JSON.stringify(apres) : null, note, t).first();

  if (eq.mode === 'directe' && canPublish(env)) {
    const prop = {action, idx, avant, apres: apres ? JSON.stringify(apres) : null};
    try {
      const url = await publishChange(env, R.file, d => applyProposal(d, prop, R.fields), `${R.label} : ${action} par ${me.prenom || me.email} (espace équipe)`);
      await env.DB.prepare("UPDATE propositions SET statut = 'publiee', decide_le = ?, commit_url = ?, message = 'Publiée directement' WHERE id = ?").bind(now(), url, r.id).run();
      await logJ(env, `${me.prenom} (${me.email})`, 'Publication directe', `${R.label} : ${action}`);
      return json({ok: true, statut: 'publiee'});
    } catch (e) {
      await env.DB.prepare("UPDATE propositions SET message = ? WHERE id = ?").bind('Publication directe impossible : ' + e.message + '. En attente du fondateur.', r.id).run();
    }
  }
  await logJ(env, `${me.prenom} (${me.email})`, 'Proposition envoyée', `${R.label} : ${action}`);
  await notify(env, 'propositions', `Proposition à valider : ${R.label}`, `${me.prenom || me.email} propose une modification dans « ${R.label} ». Ouvrez votre espace pour la publier ou la refuser : ${new URL(request.url).origin}/admin/#membres/propositions`);
  return json({ok: true, statut: 'en_attente'});
}
