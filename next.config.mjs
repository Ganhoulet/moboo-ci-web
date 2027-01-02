// Cadre des contenus autorisés : scripts et styles du site + services HTTPS (cartes,
// statistiques, paiement), aucun plugin, formulaires et cadres limités, pas d'intégration
// du site dans un autre.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:",
  "style-src 'self' 'unsafe-inline' https:",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https:",
  "connect-src 'self' https: wss:",
  "media-src 'self' blob: https:",
  "frame-src 'self' https:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https:",
  "frame-ancestors 'self'",
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Le « / » final est retiré par le middleware, en un seul saut avec les redirections
  // des anciennes adresses WordPress (au lieu de 308 puis 301).
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  // En-têtes de sécurité (HSTS, anti-clickjacking, nosniff, permissions du navigateur).
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), payment=(), geolocation=(self)' },
        { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
        // Politique de contenu en mode OBSERVATION (rien n'est bloqué) : le navigateur signale
        // dans sa console ce qui sortirait du cadre. À passer en « Content-Security-Policy »
        // (blocage) après quelques jours sans alerte gênante.
        { key: 'Content-Security-Policy-Report-Only', value: CSP },
      ],
    }];
  },
  // Moboo Pro se télécharge sur son propre site. L'adresse reste valable : l'application
  // Moboo Pro la partage dans ses invitations d'agents.
  async redirects() {
    return [
      { source: '/telecharger', destination: 'https://pro.moboo.ci/#dl', permanent: false },
      // Invitations d'équipe Moboo Resi déjà envoyées par WhatsApp avec l'adresse moboo.ci.
      { source: '/invite/:token', destination: 'https://resi.moboo.ci/invite/:token', permanent: false },
    ];
  },
  // Après la bascule du domaine moboo.ci (WordPress arrêté) :
  // - l'application Moboo.ci (Houzi) appelle toujours moboo.ci/wp-json/… : ces appels
  //   sont transmis à la passerelle Houzi de l'API, même pour les téléphones qui n'ont
  //   pas encore relu leur configuration ;
  // - les anciens liens de photos moboo.ci/wp-content/uploads/… (partagés, indexés)
  //   pointent sur leur copie dans le stockage Moboo (WP_MEDIA_BASE_URL, facultatif).
  async rewrites() {
    const api = (process.env.NEXT_PUBLIC_API_URL || 'https://resi.moboo.ci/api/v1').replace(/\/+$/, '');
    const media = (process.env.WP_MEDIA_BASE_URL || '').replace(/\/+$/, '');
    // WordPress gardé après la bascule (ex. https://blog.moboo.ci, même variable que l'API) :
    // les pages publiques de Moboo Pro pas encore refaites ici y sont transmises, pour que les
    // liens déjà envoyés (SMS, WhatsApp, QR imprimés) restent valables. Retirer chaque ligne
    // quand la page correspondante existe sur ce site.
    const wp = (process.env.MOBOO_WP_URL || '').replace(/\/+$/, '');
    return {
      beforeFiles: [
        { source: '/wp-json', destination: `${api}/wp-json` },
        { source: '/wp-json/:path*', destination: `${api}/wp-json/:path*` },
        // Application basculée : sa configuration porte le chemin « /api/v1 » de la passerelle
        // (resi.moboo.ci/api/v1) alors que l'interrupteur la fait passer par ce domaine.
        { source: '/api/v1/wp-json', destination: `${api}/wp-json` },
        { source: '/api/v1/wp-json/:path*', destination: `${api}/wp-json/:path*` },
        ...(media ? [{ source: '/wp-content/uploads/:path*', destination: `${media}/:path*` }] : []),
        ...(wp ? [
          // Invitations locataire / propriétaire, rattachement, dossier locataire, départ.
          ...['rejoindre', 'proprietaire', 'rattachement', 'dossier', 'depart'].flatMap((slug) => [
            { source: `/${slug}`, destination: `${wp}/${slug}/` },
            { source: `/${slug}/:path*`, destination: `${wp}/${slug}/:path*` },
          ]),
          // Lien partageable d'annonce (/app/?p=ID) ; /app/co/… est une page de ce site.
          { source: '/app', has: [{ type: 'query', key: 'p' }], destination: `${wp}/app/` },
          // QR « document authentique » et achat de packs d'états des lieux (boutique WordPress).
          { source: '/', has: [{ type: 'query', key: 'moboo_verify_doc' }], destination: `${wp}/` },
          { source: '/', has: [{ type: 'query', key: 'add-to-cart-sku' }], destination: `${wp}/` },
        ] : []),
      ],
    };
  },
  // Photos d'annonces envoyées par les server actions de l'espace compte (compressées ~0,5 Mo).
  experimental: {
    serverActions: { bodySizeLimit: '12mb' }, // photos (~0,5 Mo) et pièces de vérification (PDF ≤ 5 Mo)
    // PDF des documents : Chrome sans fenêtre, gardé hors du paquet et livré avec la seule route qui s'en sert.
    serverComponentsExternalPackages: ['@sparticuz/chromium', 'puppeteer-core'],
    outputFileTracingIncludes: { '/admin/documents/[id]/pdf': ['./node_modules/@sparticuz/chromium/bin/**'], '/annonce/[id]/pdf': ['./node_modules/@sparticuz/chromium/bin/**'] },
  },
  images: {
    // Autorise les photos servies par le stockage Moboo (à ajuster selon le CDN réel).
    remotePatterns: [
      { protocol: 'https', hostname: '**.moboo.ci' },
      { protocol: 'https', hostname: 'moboo.ci' },
      { protocol: 'https', hostname: '**.onrender.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: '**.supabase.co' },
      { protocol: 'https', hostname: '**.r2.dev' }, // photos rangées chez Cloudflare R2
    ],
  },
};

export default nextConfig;
