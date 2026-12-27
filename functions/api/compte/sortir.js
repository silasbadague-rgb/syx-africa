// Déconnexion (POST) et suppression du compte avec toutes ses données (POST {supprimer: true}).

import {json, ensure, readBody, readSession, sha, cookieFor} from '../_base.js';

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  await ensure(env.DB);
  const me = await readSession(request, env);
  const m = /(?:^|;\s*)syx_s=([a-f0-9]{64})/.exec(request.headers.get('cookie') || '');
  if (m) await env.DB.prepare('DELETE FROM sessions WHERE hash = ?').bind(await sha(m[1])).run();
  if (me && b && b.supprimer === true) {
    const id = me.id;
    await env.DB.batch([
      env.DB.prepare('DELETE FROM sessions WHERE compte_id = ?').bind(id),
      env.DB.prepare('DELETE FROM identifiants WHERE compte_id = ?').bind(id),
      env.DB.prepare('DELETE FROM visites WHERE compte_id = ?').bind(id),
      env.DB.prepare('DELETE FROM contributions WHERE compte_id = ?').bind(id),
      env.DB.prepare('DELETE FROM ambassadeurs WHERE compte_id = ?').bind(id),
      env.DB.prepare('UPDATE attestations SET annulee = 1, motif = ? WHERE compte_id = ?').bind('Compte supprimé', id),
      env.DB.prepare('UPDATE attestations_equipe SET annulee = 1, motif = ? WHERE compte_id = ?').bind('Compte supprimé', id),
      env.DB.prepare('UPDATE cartes_equipe SET annulee = 1, motif = ? WHERE compte_id = ?').bind('Compte supprimé', id),
      env.DB.prepare('DELETE FROM codes WHERE email = ?').bind(me.email),
      env.DB.prepare('DELETE FROM comptes WHERE id = ?').bind(id)
    ]);
    // Équipe, propositions et organisation (tables créées au premier usage) : ses coordonnées et son encart ne restent pas dans la base
    for (const sql of ['DELETE FROM equipe WHERE compte_id = ?', 'DELETE FROM avis WHERE compte_id = ?', 'DELETE FROM une WHERE compte_id = ?', 'DELETE FROM organisations WHERE compte_id = ?', 'DELETE FROM propositions WHERE compte_id = ?']) {
      try { await env.DB.prepare(sql).bind(id).run(); } catch (e) {}
    }
    // Favoris, candidatures et alertes gardés pour « Mon espace » (table créée au premier usage)
    try { await env.DB.prepare('DELETE FROM espace_donnees WHERE compte_id = ?').bind(id).run(); } catch (e) {}
    try { await env.DB.prepare("DELETE FROM alertes WHERE canal = 'email' AND contact = ?").bind(me.email).run(); } catch (e) {}
  }
  return json({ok: true}, 200, {'set-cookie': cookieFor('', 0)});
}
