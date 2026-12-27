// Assistant IA de SYX Africa, côté serveur (Cloudflare Pages Functions).
// La clé n'est jamais envoyée au navigateur : elle se lit dans la variable
// d'environnement AI_API_KEY, réglée dans Cloudflare (Settings > Variables and Secrets).
// Requêtes HTTP directes vers l'API de Claude : le site n'a ni étape de build
// ni gestionnaire de paquets, donc pas de SDK à installer.
//
// Variables facultatives :
//   AI_MODEL       modèle utilisé (par défaut claude-opus-5-5 ; claude-haiku-5-5 coûte environ 40 fois moins cher)
//   AI_MAX_PER_IP  nombre de questions par visiteur et par heure (par défaut 30)
//   AI_MAX_PER_DAY nombre de questions par visiteur et par jour (par défaut 80)
//   AI_MAX_TOTAL   nombre de questions par jour pour tout le site (par défaut 500)
//
// Protection contre les abus : seules les questions posées depuis la page du site
// (même adresse, consignes de l'assistant de SYX Africa en tête) sont acceptées,
// et les réponses sont plafonnées en longueur. La vraie limite de dépense se règle
// dans la console Claude (Billing > Spend limits).

import {readBody, limite, HEURE, JOUR} from './_base.js';

const API = 'https://api.anthropic.com/v1/messages';
const MAX_MSGS = 20, MAX_CHARS = 60000, MAX_OUT = 2000;
// Début des deux consignes que le site envoie (assistant et explication d'article).
const PREAMBLES = ["Tu es l'assistant de SYX Africa", 'Tu es le journaliste pédagogue de SYX Africa'];
const hits = new Map(); // limite simple par adresse IP, gardée en mémoire par chaque serveur

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'}
});

const tooMany = (ip, perHour, perDay) => {
  const now = Date.now(), hour = 3600e3, day = 24 * hour;
  const list = (hits.get(ip) || []).filter(t => now - t < day);
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > perDay || list.filter(t => now - t < hour).length > perHour;
};

// GET /api/assistant : dit au site si l'assistant intelligent est branché.
export const onRequestGet = ({env}) => json({ok: Boolean(env.AI_API_KEY)});

// POST /api/assistant : {messages: [{role, content}], tier} -> {text}
export const onRequestPost = async ({request, env}) => {
  if (!env.AI_API_KEY) return json({error: 'not_granted'}, 503);
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(request.url).origin) return json({error: 'forbidden'}, 403);
  const ip = request.headers.get('cf-connecting-ip') || 'inconnu';
  if (tooMany(ip, Number(env.AI_MAX_PER_IP) || 30, Number(env.AI_MAX_PER_DAY) || 80)) return json({error: 'rate_limited'}, 429);

  // Les mêmes limites pour tous les serveurs, et un plafond pour tout le site : une attaque ne peut pas vider le crédit de l'IA
  if (await limite(env, 'ia-h', ip, Number(env.AI_MAX_PER_IP) || 30, HEURE) || await limite(env, 'ia-j', ip, Number(env.AI_MAX_PER_DAY) || 80, JOUR)) return json({error: 'rate_limited'}, 429);

  const [body, err] = await readBody(request, 2e5); if (err) return json({error: 'bad_request'}, 400);
  const msgs = Array.isArray(body && body.messages) ? body.messages : [];
  const clean = msgs.slice(-MAX_MSGS)
    .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map(m => ({role: m.role, content: m.content}));
  while (clean.length && clean[0].role !== 'user') clean.shift();
  const size = clean.reduce((n, m) => n + m.content.length, 0);
  if (!clean.length || clean[clean.length - 1].role !== 'user' || size > MAX_CHARS) return json({error: 'bad_request'}, 400);
  // L'assistant ne sert qu'aux questions posées depuis le site, pas de relais vers l'IA pour d'autres usages.
  if (!PREAMBLES.some(p => clean[0].content.startsWith(p))) return json({error: 'forbidden'}, 403);

  // Compté seulement pour une vraie question, juste avant l'appel payant
  if (await limite(env, 'ia-total', 'tous', Number(env.AI_MAX_TOTAL) || 500, JOUR)) return json({error: 'rate_limited'}, 429);

  const model = env.AI_MODEL || 'claude-opus-5-5';
  const payload = {
    model,
    max_tokens: MAX_OUT,
    output_config: {effort: body.tier === 'default' ? 'medium' : 'low'},
    messages: clean
  };
  const headers = {
    'content-type': 'application/json',
    'x-api-key': env.AI_API_KEY,
    'anthropic-version': '2026-10-21'
  };
  // Si le modèle principal refuse une demande par prudence, l'API la relance sur un modèle de secours.
  if (/^claude-(opus|sonnet|fable)-5/.test(model)) {
    headers['anthropic-beta'] = 'server-side-fallback-2026-07-01';
    payload.fallbacks = 'default';
  }

  let r;
  try { r = await fetch(API, {method: 'POST', headers, body: JSON.stringify(payload)}); }
  catch { return json({error: 'network'}, 502); }
  if (r.status === 429) return json({error: 'rate_limited'}, 429);
  if (r.status === 529 || r.status === 503) return json({error: 'overloaded'}, 503);
  if (r.status === 401 || r.status === 403) return json({error: 'not_granted'}, 503);
  if (!r.ok) return json({error: 'error'}, 502);

  const data = await r.json();
  if (data.stop_reason === 'refusal') return json({text: '', refusal: true});
  const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('').trim();
  return json({text, truncated: data.stop_reason === 'max_tokens'});
};
