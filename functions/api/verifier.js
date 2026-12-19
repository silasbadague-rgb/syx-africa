// Vérification publique d'une carte d'ambassadeur ou d'une attestation, à partir de son code.
// Ne montre que le prénom, l'initiale du nom, la ville et le pays.

import {json, ensure} from './_base.js';

export async function onRequestGet({request, env}) {
  if (!env.DB) return json({etat: 'sans-base'}, 503);
  const code = (new URL(request.url).searchParams.get('code') || '').trim().toUpperCase();
  if (!/^[A-Z0-9-]{4,40}$/.test(code)) return json({etat: 'inconnu'});
  await ensure(env.DB);
  const nom = r => [r.prenom, r.nom ? r.nom[0] + '.' : ''].filter(Boolean).join(' ');
  const a = await env.DB.prepare('SELECT a.statut, a.accepte_le, c.prenom, c.nom, c.ville, c.pays FROM ambassadeurs a JOIN comptes c ON c.id = a.compte_id WHERE a.code = ?').bind(code).first();
  if (a) return json({etat: a.statut === 'accepte' ? 'valide' : 'inactif', type: 'carte', nom: nom(a), ville: a.ville, pays: a.pays, depuis: a.accepte_le});
  const t = await env.DB.prepare('SELECT t.niveau, t.numero, t.delivree_le, t.annulee, c.prenom, c.nom, c.pays FROM attestations t JOIN comptes c ON c.id = t.compte_id WHERE t.code = ? OR t.numero = ?').bind(code, code).first();
  if (t) return json({etat: t.annulee ? 'annulee' : 'valide', type: 'attestation', niveau: t.niveau, numero: t.numero, nom: nom(t), pays: t.pays, delivree_le: t.delivree_le});
  return json({etat: 'inconnu'});
}
