// Connexion à l'administration (/admin) avec GitHub, étape 2 : retour de GitHub.
// Échange le code contre un jeton, puis le transmet à la fenêtre de l'administration.
const js = v => JSON.stringify(v).replace(/</g, '\\u003c'); // jamais de balise dans le script
const page = (status, content, origin) => new Response(`<!doctype html><html><body><script>
(function () {
  var origin = ${js(origin)};
  var msg = 'authorization:github:${status}:' + ${js(JSON.stringify(content))};
  function receive(e) {
    if (e.origin !== origin) return;
    window.opener.postMessage(msg, origin);
    window.removeEventListener('message', receive, false);
  }
  window.addEventListener('message', receive, false);
  window.opener.postMessage('authorizing:github', origin);
})();
</script></body></html>`, {headers: {'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'set-cookie': 'syx_oauth=; Path=/api; Max-Age=0'}});

export const onRequestGet = async ({request, env}) => {
  const url = new URL(request.url), origin = url.origin;
  const code = url.searchParams.get('code'), state = url.searchParams.get('state');
  const cookie = (request.headers.get('cookie') || '').match(/(?:^|;\s*)syx_oauth=([^;]+)/);
  if (!code || !state || !cookie || cookie[1] !== state) return page('error', {message: 'Connexion refusée, recommencez depuis /admin.'}, origin);
  const r = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: {'content-type': 'application/json', accept: 'application/json', 'user-agent': 'syx-africa-admin'},
    body: JSON.stringify({client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, redirect_uri: origin + '/api/callback'})
  });
  const data = await r.json().catch(() => ({}));
  if (!data.access_token) return page('error', {message: data.error_description || 'Échec de la connexion GitHub.'}, origin);
  return page('success', {token: data.access_token, provider: 'github'}, origin);
};
