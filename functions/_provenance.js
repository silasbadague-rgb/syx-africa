/* D'où vient le visiteur : la petite partie de code qui s'exécute dans son navigateur, partagée par les pages publiques (_pages.js)
   et les liens de partage (o/[[path]].js). index.html a la même règle dans syxDe. Seul le nom du canal est gardé, jamais l'adresse d'origine. */
export const CANAUX = ['whatsapp', 'facebook', 'linkedin', 'instagram', 'tiktok', 'telegram', 'x', 'youtube', 'email', 'ia', 'moteur', 'affiche', 'autre', 'direct'];
export const PROVENANCE = `function syxDe(){var q=new URLSearchParams(location.search),d=(q.get('de')||q.get('utm_source')||'').toLowerCase().replace(/[^a-z]/g,''),r=document.referrer,h='';try{h=r?new URL(r).hostname:''}catch(e){}
if(!d&&q.has('fbclid'))d='facebook';if(!d&&h===location.hostname)return '';var s=d||h;if(!s)return 'direct';
var L=[[/whatsapp|^wa$/,'whatsapp'],[/facebook|^fb|messenger/,'facebook'],[/linkedin|lnkd/,'linkedin'],[/instagram|^ig$/,'instagram'],[/tiktok/,'tiktok'],[/telegram|^t\\.me$/,'telegram'],[/twitter|^t\\.co$|^x$|^x\\.com$/,'x'],[/youtu/,'youtube'],[/mail|brevo|sendib|outlook|android\\.gm$/,'email'],[/chatgpt|openai|claude|perplexity|gemini|copilot/,'ia'],[/google|bing|duckduckgo|yahoo|ecosia|qwant|yandex/,'moteur'],[/affiche|flyer|qr/,'affiche']];
for(var i=0;i<L.length;i++)if(L[i][0].test(s))return L[i][1];return 'autre'}`;
