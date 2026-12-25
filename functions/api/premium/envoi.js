// Alertes prioritaires et rappels des abonnés Premium, réservé au fondateur (clé ADMIN_KEY dans l'en-tête x-cle-admin).
//   GET  /api/premium/envoi      ce qui partirait maintenant, sans rien envoyer
//   POST /api/premium/envoi      {max: 30} envoie ce qui est dû ; appelé chaque matin par .github/workflows/alertes-hebdo.yml
import {json, adminCheck} from '../alertes/_commun.js';
import {suiviPremium} from './_suivi.js';

export const onRequestGet = async ({request, env}) => {
  const no = adminCheck(request, env); if (no) return no;
  return json(await suiviPremium(env, {simuler: true}));
};

export const onRequestPost = async ({request, env}) => {
  const no = adminCheck(request, env); if (no) return no;
  let b = {}; try { b = await request.json(); } catch (e) {}
  return json({ok: true, ...(await suiviPremium(env, {max: Math.min(+b.max || 30, 40)}))});
};
