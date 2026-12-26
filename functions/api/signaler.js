// Un visiteur signale une offre douteuse : arnaque, argent demandé, lien cassé, offre expirée ou information fausse.
// Le signalement arrive chez le modérateur de l'équipe (espace « Mon poste ») et chez le fondateur (/admin › Membres et équipe › Signalements).
// POST /api/signaler {page, titre, lien, motif, detail, contact}

import {json, ensure, readBody, now, today, sha, clean, cleanLong, validEmail, MOTIFS, notify, logJ} from './_base.js';

export async function onRequestPost({request, env}) {
  if (!env.DB) return json({erreur: 'sans-base'}, 503);
  const [b, err] = await readBody(request); if (err) return err;
  await ensure(env.DB);
  if (b.site) return json({ok: true}); // champ piège invisible : rempli seulement par les robots
  const titre = clean(b.titre, 200), motif = MOTIFS[b.motif] ? b.motif : null;
  if (!titre || !motif) return json({erreur: 'champs'}, 400);
  const visiteur = await sha((request.headers.get('cf-connecting-ip') || '') + '|' + today());
  const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM signalements WHERE visiteur = ?').bind(visiteur).first();
  if ((n && n.n) >= 10) return json({erreur: 'trop'}, 429);
  const lien = /^https?:\/\/[^\s"'<>]+$/i.test(String(b.lien || '')) ? String(b.lien).slice(0, 500) : null;
  const contact = clean(b.contact, 120);
  const page = /^[a-z-]{2,20}$/.test(String(b.page || '')) ? b.page : null;
  await env.DB.prepare('INSERT INTO signalements (page, titre, lien, motif, detail, contact, visiteur, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(page, titre, lien, motif, cleanLong(b.detail, 1500) || null, contact && (validEmail(contact) || /^[+\d][\d\s]{6,}$/.test(contact)) ? contact : null, visiteur, now()).run();
  await logJ(env, 'Visiteur', 'Offre signalée', `${MOTIFS[motif]} · ${titre}`);
  await notify(env, 'propositions', `Offre signalée : ${titre}`, `Motif : ${MOTIFS[motif]}\n${clean(b.detail, 500)}\n\n${new URL(request.url).origin}/admin/#membres/signalements`);
  return json({ok: true});
}
