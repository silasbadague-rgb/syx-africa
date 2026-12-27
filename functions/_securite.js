/* En-têtes de sécurité des pages fabriquées par les fonctions : Cloudflare n'y applique pas le fichier _headers.
   Garder les mêmes valeurs que dans _headers. */
export const SECURITE = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'SAMEORIGIN',
  'strict-transport-security': 'max-age=31536000',
  'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' blob: data:; connect-src 'self' data: blob: https://raw.githubusercontent.com https://cloudflareinsights.com; worker-src 'self' blob:; frame-src 'self' blob: data:; object-src 'none'; base-uri 'self'; form-action 'self' mailto:; frame-ancestors 'self'"
};
