// Liens universels iPhone : quelles adresses moboo.ci s'ouvrent dans l'application
// Moboo.ci (comme assetlinks.json + le manifest pour Android). Seuls les liens d'annonces,
// de zones et de professionnels ouvrent l'application : tout le reste (services, aide,
// mon espace, paiements, administration) reste dans Safari. Activé dès que APPLE_TEAM_ID est défini.
export const dynamic = "force-dynamic";

/** Mêmes adresses que la liste de chemins du manifest Android de l'application. */
const APP_PATHS = [
  // Annonces et résultats
  "/annonce/*", "/annonces*", "/location/*", "/vente/*", "/immobilier/*", "/a-louer*", "/en-vente*",
  "/terrains-a-vendre*", "/villa-*",
  // Meublés et espaces événementiels (fiche de réservation dans l'application)
  "/residence/*", "/residence-meublee*", "/espace/*", "/espace-evenementiel*",
  // Professionnels
  "/pro/*",
  // Liens de l'application et QR codes
  "/app/*", "/q/*",
  // Anciennes adresses (WordPress)
  "/property/*", "/propriete/*", "/agent/*", "/agence/*", "/agency/*",
];

export function GET() {
  const team = (process.env.APPLE_TEAM_ID || "").trim();
  if (!/^[A-Z0-9]{10}$/.test(team)) return new Response("Not found", { status: 404 });
  const apps = (process.env.APPLE_APP_BUNDLES || "com.moboo.ci.app").split(",").map((b) => `${team}.${b.trim()}`).filter(Boolean);
  const body = {
    applinks: {
      details: [{
        appIDs: apps,
        components: [
          { "?": { moboo_t: "*" }, exclude: true, comment: "jeton de paiement : navigateur" },
          ...APP_PATHS.map((p) => ({ "/": p })),
        ],
      }],
    },
    webcredentials: { apps },
  };
  return new Response(JSON.stringify(body), { headers: { "content-type": "application/json", "cache-control": "public, max-age=3600" } });
}
