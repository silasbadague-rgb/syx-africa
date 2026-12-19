// Espace fondateur : toutes les réponses à l'enquête étudiants, avec les questions pour les lire.
// L'export Excel et la liste des personnes à prévenir au lancement sont fabriqués dans /admin à partir de cette lecture.
// GET  /api/admin/enquete                         lire (clé ADMIN_KEY dans l'en-tête x-cle-admin)
// POST /api/admin/enquete {supprimer: [id, …]}    effacer des réponses (réponses de test, doublons)
// POST /api/admin/enquete {tout: true}            effacer toutes les réponses, avant le vrai lancement

import {json, adminCheck, readBody, logJ} from '../_base.js';
import {ensureEnquete, questions} from '../enquete.js';

const contactOf = s => { if (!s) return {}; try { const c = JSON.parse(s); if (c && typeof c === 'object') return c; } catch (e) {} return {texte: s}; };

export async function onRequestGet({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  await ensureEnquete(env.DB);
  const rows = await env.DB.prepare('SELECT id, cree_le, jour, langue, pays, reponses, contact FROM enquete ORDER BY cree_le DESC LIMIT 20000').all();
  return json({etat: 'ok', questions: await questions(env, request),
    reponses: rows.results.map(r => ({id: r.id, cree_le: r.cree_le, jour: r.jour, langue: r.langue, pays: r.pays, contact: contactOf(r.contact), r: JSON.parse(r.reponses || '{}')}))});
}

export async function onRequestPost({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  const [b, err] = await readBody(request); if (err) return err;
  await ensureEnquete(env.DB);
  if (b.tout === true) {
    const r = await env.DB.prepare('DELETE FROM enquete').run();
    const n = (r.meta && r.meta.changes) || 0;
    await logJ(env, 'Fondateur', 'Enquête vidée', `${n} réponse(s) effacée(s)`);
    return json({ok: true, effacees: n});
  }
  const ids = (Array.isArray(b.supprimer) ? b.supprimer : []).map(Number).filter(Number.isInteger).slice(0, 500);
  if (!ids.length) return json({erreur: 'action'}, 400);
  await env.DB.batch(ids.map(id => env.DB.prepare('DELETE FROM enquete WHERE id = ?').bind(id)));
  await logJ(env, 'Fondateur', 'Réponses d\'enquête effacées', `n° ${ids.join(', ')}`);
  return json({ok: true, effacees: ids.length});
}
