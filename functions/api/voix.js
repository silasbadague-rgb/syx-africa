// Messages vocaux de l'assistant : le navigateur enregistre la voix, cette fonction la transcrit en texte
// avec le modèle Whisper de Cloudflare (Workers AI). Ça marche sur tous les téléphones qui ont un micro,
// y compris là où la dictée du navigateur ne marche pas (iPhone sans Siri, navigateurs de WhatsApp ou
// Facebook, Firefox, Android sans l'application Google).
//
// Réglage à faire une fois dans Cloudflare : Settings > Bindings > Add > Workers AI, nom de la variable : AI.
// Prix : environ 0,0005 dollar par minute d'audio, avec une part gratuite chaque jour.
//
// Variable facultative : VOICE_MAX_PER_IP, messages vocaux par visiteur et par heure (par défaut 40).

import {limite, HEURE, JOUR} from './_base.js';

const MAX_BYTES = 3 * 1024 * 1024; // environ 2 à 3 minutes de voix compressée
const hits = new Map();

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'}
});

const tooMany = (ip, max) => {
  const now = Date.now(), hour = 3600e3;
  const list = (hits.get(ip) || []).filter(t => now - t < hour);
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
};

const toBase64 = buf => {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};

// GET /api/voix : dit au site si la transcription côté serveur est branchée.
export const onRequestGet = ({env}) => json({ok: Boolean(env.AI)});

// POST /api/voix?lang=fr|en, corps : l'enregistrement (webm, mp4, ogg, wav...) -> {text}
export const onRequestPost = async ({request, env}) => {
  if (!env.AI) return json({error: 'not_granted'}, 503);
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(request.url).origin) return json({error: 'forbidden'}, 403);
  const ip = request.headers.get('cf-connecting-ip') || 'inconnu';
  if (tooMany(ip, Number(env.VOICE_MAX_PER_IP) || 40)) return json({error: 'rate_limited'}, 429);
  if (!/^(audio|video)\//.test(request.headers.get('content-type') || '')) return json({error: 'bad_request'}, 400);

  if (await limite(env, 'voix', ip, Number(env.VOICE_MAX_PER_IP) || 40, HEURE) || await limite(env, 'voix-total', 'tous', Number(env.VOICE_MAX_TOTAL) || 500, JOUR)) return json({error: 'rate_limited'}, 429);
  if (Number(request.headers.get('content-length')) > MAX_BYTES) return json({error: 'too_long'}, 413);

  const buf = await request.arrayBuffer();
  if (buf.byteLength < 800) return json({text: ''});
  if (buf.byteLength > MAX_BYTES) return json({error: 'too_long'}, 413);
  const lang = new URL(request.url).searchParams.get('lang') === 'en' ? 'en' : 'fr';

  try {
    const out = await env.AI.run('@cf/openai/whisper-large-v3-turbo', {
      audio: toBase64(buf), language: lang, vad_filter: true, condition_on_previous_text: false,
      initial_prompt: lang === 'en'
        ? 'Question to SYX Africa about scholarships, schools, internships, jobs or choosing a field of study.'
        : "Question à SYX Africa sur les bourses, les écoles, les stages, l'emploi ou le choix d'une filière après le bac."
    });
    return json({text: String(out && out.text || '').trim()});
  } catch (e) {
    // Modèle de secours, plus ancien, qui prend les octets bruts.
    try {
      const out = await env.AI.run('@cf/openai/whisper', {audio: [...new Uint8Array(buf)]});
      return json({text: String(out && out.text || '').trim()});
    } catch (e2) {
      return json({error: 'error'}, 502);
    }
  }
};
