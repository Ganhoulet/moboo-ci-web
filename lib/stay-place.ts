// Lieu d'un meublé tel qu'affiché : la ville vaut « Abidjan » par défaut et la commune est parfois un mot du
// formulaire (« Commune ») ou une phrase. Fonctions pures, testées dans tests/stay-place.test.mjs.

const key = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const PLACEHOLDER = new Set(["commune", "quartier", "ville", "zone", "autre", "autres", "aucun", "aucune", "neant"]);
/** Villes hors d'Abidjan souvent saisies comme commune. */
const OTHER_CITY = new Set(["bouake", "yamoussoukro", "san-pedro", "korhogo", "daloa", "man", "gagnoa", "abengourou", "divo", "soubre", "grand-bassam", "bassam", "assinie", "jacqueville", "bonoua", "aboisso", "dabou", "agboville", "adzope", "odienne", "bondoukou", "ferkessedougou", "sassandra"]);

const real = (s?: string | null) => {
  const t = (s ?? "").trim();
  return t && !PLACEHOLDER.has(key(t)) && t.split(/\s+/).length <= 5 ? t : null;
};

export function stayPlace(r: { quartier?: string | null; commune?: string | null; city?: string | null }): { main: string; city: string; zone: string } {
  const quartier = (r.quartier ?? "").trim() || null;
  const commune = real(r.commune);
  const typed = real(r.city) ?? "Abidjan";
  const city = commune && key(typed) === "abidjan" && OTHER_CITY.has(key(commune)) ? commune : typed;
  const zone = [quartier && !PLACEHOLDER.has(key(quartier)) ? quartier : null, commune, city].filter((x): x is string => !!x)
    .filter((x, i, a) => a.findIndex((y) => key(y) === key(x)) === i).join(", ");
  return { main: commune ?? city, city, zone };
}
