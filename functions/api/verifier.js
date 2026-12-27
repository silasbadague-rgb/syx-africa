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
  const t = await env.DB.prepare('SELECT t.niveau, t.numero, t.code, t.delivree_le, t.annulee, c.prenom, c.nom, c.pays FROM attestations t JOIN comptes c ON c.id = t.compte_id WHERE t.code = ? OR t.numero = ?').bind(code, code).first();
  // Le numéro se suit (0001, 0002…) : avec lui, on confirme l'attestation sans donner le nom. Le nom demande le code imprimé dessus.
  if (t) return json({etat: t.annulee ? 'annulee' : 'valide', type: 'attestation', niveau: t.niveau, numero: t.numero, ...(code === t.code ? {nom: nom(t), pays: t.pays} : {}), delivree_le: t.delivree_le});
  // Attestation de fonction d'un membre de l'équipe : seulement avec son code de vérification (aléatoire, imprimé
  // sur l'attestation), jamais avec le numéro qui se suit : impossible de dresser la liste de l'équipe en devinant.
  const q = await env.DB.prepare('SELECT q.poste_label, q.numero, q.debut, q.fin, q.delivree_le, q.annulee, c.prenom, c.nom, c.pays FROM attestations_equipe q JOIN comptes c ON c.id = q.compte_id WHERE q.code = ?').bind(code).first();
  if (q) return json({etat: q.annulee ? 'annulee' : 'valide', type: 'equipe', numero: q.numero, poste: q.poste_label, nom: nom(q), pays: q.pays, debut: q.debut, fin: q.fin, delivree_le: q.delivree_le});
  const k = await env.DB.prepare('SELECT k.poste_label, k.code, k.depuis, k.jusqu_au, k.annulee, c.prenom, c.nom, c.ville, COALESCE(k.nationalite, c.pays) AS pays FROM cartes_equipe k JOIN comptes c ON c.id = k.compte_id WHERE k.code = ?').bind(code).first();
  if (k) return json({etat: k.annulee ? 'annulee' : k.jusqu_au < new Date().toISOString().slice(0, 10) ? 'expiree' : 'valide', type: 'carte_equipe', code: k.code, poste: k.poste_label, nom: nom(k), ville: k.ville, pays: k.pays, depuis: k.depuis, jusqu_au: k.jusqu_au});
  return json({etat: 'inconnu'});
}
