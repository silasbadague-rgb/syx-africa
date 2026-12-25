// Reconnaître les robots, pour l'audience et la protection des formulaires.
// Ce fichier n'exporte aucun gestionnaire de requête : il ne crée donc aucune adresse.

/* Robots qui se présentent eux-mêmes. Le nom de gauche s'affiche dans l'espace fondateur. */
const ROBOTS = [
  ['Google', /googlebot|google-inspectiontool|googleother|adsbot-google|mediapartners-google|storebot-google/i],
  ['Bing', /bingbot|bingpreview|adidxbot/i],
  ['IA : OpenAI (ChatGPT)', /gptbot|chatgpt-user|oai-searchbot/i],
  ['IA : Anthropic (Claude)', /claudebot|claude-user|claude-searchbot|anthropic-ai/i],
  ['IA : Perplexity', /perplexity/i],
  ['Autre robot d\'IA', /bytespider|ccbot|amazonbot|meta-externalagent|meta-externalfetcher|applebot|cohere-ai|mistralai/i],
  ['Aperçu de lien (réseaux sociaux)', /facebookexternalhit|facebookcatalog|twitterbot|linkedinbot|slackbot|telegrambot|discordbot|^whatsapp\//i],
  ['Référencement (Ahrefs, Semrush…)', /ahrefs|semrush|mj12bot|dotbot|petalbot|yandexbot|baiduspider|dataforseo|screaming frog/i],
  ['Mesure de vitesse ou de disponibilité', /lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot|statuscake/i]
];
const AUTOMATE = /headless|phantomjs|selenium|puppeteer|playwright|electron\//i;
const SCRIPT = /curl\/|wget\/|python|scrapy|go-http-client|node-fetch|axios|undici|libwww|java\/|apache-httpclient|okhttp|httpie|postman/i;
// « Cubot » est une marque de téléphones : ce n'est pas un robot.
const GENERIQUE = /(?<!cu)bot\b|crawler|spider|slurp|scraper/i;

// Pour les formulaires : Electron n'est pas écarté, car de vraies applications l'utilisent (Claude, Slack, Teams…)
// et ouvrent les liens partagés dans leur propre fenêtre.
const PILOTE = /headless|phantomjs|selenium|puppeteer|playwright/i;
export const estScript = ua => !ua || SCRIPT.test(ua) || PILOTE.test(ua);

/* Nom du robot, ou null si rien ne l'indique */
export const nomRobot = (ua, automate) => {
  for (const [nom, re] of ROBOTS) if (re.test(ua)) return nom;
  if (automate || AUTOMATE.test(ua)) return 'Navigateur piloté par un programme';
  if (estScript(ua)) return 'Script automatique';
  return GENERIQUE.test(ua) ? 'Autre robot déclaré' : null;
};

/* Réseaux de serveurs. Ce n'est qu'un indice : une vraie personne derrière un VPN peut en sortir.
   Il sert à expliquer une visite sans aucun geste, jamais à écarter une visite confirmée. */
const SERVEURS = [
  ['Amazon', /amazon|\baws\b/i], ['Google', /google/i], ['Microsoft', /microsoft/i], ['Oracle', /oracle/i], ['Alibaba', /alibaba|aliyun/i], ['Tencent', /tencent/i],
  ['OVH', /\bovh/i], ['Hetzner', /hetzner/i], ['DigitalOcean', /digitalocean/i], ['Linode', /linode|akamai connected cloud/i], ['Vultr', /vultr|choopa|constant company/i],
  ['Autre hébergeur', /contabo|leaseweb|scaleway|m247|datacamp|hostinger|\bionos\b|godaddy|colocrossing|fly\.io|huawei cloud|censys|palo alto networks/i]
];
export const nomServeur = reseau => { const s = SERVEURS.find(([, re]) => re.test(reseau || '')); return s ? s[0] : null; };
