// Connexion à l'administration (/admin) avec GitHub, étape 1 : envoi vers GitHub.
// Variables à régler dans Cloudflare : GITHUB_CLIENT_ID et GITHUB_CLIENT_SECRET
// (application OAuth créée dans GitHub > Settings > Developer settings > OAuth Apps).
export const onRequestGet = ({request, env}) => {
  if (!env.GITHUB_CLIENT_ID) return new Response('GITHUB_CLIENT_ID manquant dans les réglages Cloudflare.', {status: 500});
  const url = new URL(request.url);
  const state = crypto.randomUUID();
  const go = new URL('https://github.com/login/oauth/authorize');
  go.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
  go.searchParams.set('redirect_uri', url.origin + '/api/callback');
  go.searchParams.set('scope', 'repo,user');
  go.searchParams.set('state', state);
  return new Response(null, {status: 302, headers: {
    location: go.toString(),
    'set-cookie': `syx_oauth=${state}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`
  }});
};
