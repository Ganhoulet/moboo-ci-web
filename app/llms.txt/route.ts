import { ESPACE_FILTERS } from "@/lib/espace-types";
import { SITE_URL } from "@/lib/structured-data";

export const revalidate = 3600;

/** Fiche d'identité de Moboo.ci pour les assistants IA (format llmstxt.org). */
export function GET() {
  const l = (title: string, path: string, text: string) => `- [${title}](${/^https/.test(path) ? path : SITE_URL + path}): ${text}`;
  const body = [
    "# Moboo.ci", "",
    "> Moboo.ci est une plateforme ivoirienne d’annonces immobilières, de résidences meublées et d’espaces à réserver (salles, coworking, bureaux, villas, maquis…) en Côte d’Ivoire. Éditée par le groupe Moboo, à Abidjan.", "",
    "## Chercher un bien ou un lieu", "",
    l("Biens à louer", "/annonces?transaction=rent", "maisons, appartements, bureaux, magasins"),
    l("Biens à vendre", "/annonces?transaction=sale", "maisons, villas, terrains"),
    l("Résidences meublées", "/annonces?transaction=furnished", "séjours à la nuitée"),
    l("Espaces à réserver", "/annonces?transaction=event", "à la demi-journée, à la soirée ou à la journée"), "",
    "## Types d’espaces", "",
    ...ESPACE_FILTERS.map((t) => `- [${t.l}](${SITE_URL}/annonces?transaction=event&espace=${t.v})`), "",
    "## Publier", "",
    l("Publier un bien immobilier", "/publier", "pour les propriétaires, agents et agences"),
    l("Publier un espace", "https://event.moboo.ci/publier-espace-evenementiel-moboo-ci", "gratuit et sans abonnement, avec l’application Moboo Event"),
    l("Publier une résidence meublée", "https://resi.moboo.ci", "avec l’application Moboo Resi"), "",
    "## Aide et prix", "",
    l("Centre d’aide", "/aide", "réservation, paiement, comptes"),
    l("Prix de l’immobilier", "/prix-immobilier", "prix observés par commune"), l("Prix du terrain au m²", "/prix-au-m2", "prix médian au m² par commune"), "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
