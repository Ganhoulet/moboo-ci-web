// Titre de la fiche pour Google : type, transaction et lieu, ce que les gens cherchent
// (« terrain à vendre Songon »). Le titre saisi par l'annonceur reste affiché tel quel sur la page.

const TYPE_LABEL: Record<string, string> = {
  appartement: "Appartement", maison: "Maison", villa: "Villa", studio: "Studio",
  terrain: "Terrain", bureau: "Bureau", magasin: "Magasin", autre: "Bien",
  duplex: "Duplex", triplex: "Triplex", immeuble: "Immeuble", parcelles: "Terrain", "maison-familiale": "Maison", "bureaux-commerces": "Local commercial", hotel: "Hôtel",
};
const MAX = 60; // au-delà, Google coupe le titre (« · Moboo.ci » est ajouté par le site)

const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/** Texte saisi entièrement en majuscules : remis en minuscules, première lettre en majuscule. */
const unshout = (s: string) => {
  const t = s.trim().replace(/\s+/g, " ");
  const letters = t.replace(/[^\p{L}]/gu, "");
  if (letters.length < 4 || letters !== letters.toUpperCase()) return t;
  const low = t.toLowerCase();
  return low.charAt(0).toUpperCase() + low.slice(1);
};
const cut = (s: string, n: number) => {
  if (s.length <= n) return s;
  const c = s.slice(0, n);
  return c.slice(0, c.lastIndexOf(" ") > n * 0.6 ? c.lastIndexOf(" ") : n).replace(/[\s,;:.–-]+$/, "");
};

/** Lieu cité dans le titre quand seul « Abidjan » (valeur par défaut du formulaire) est saisi. */
const TITLE_PLACES: [RegExp, string, boolean][] = ([
  ["riviera", "Riviera", true], ["angre", "Angré", true], ["cocody", "Cocody", true], ["yopougon", "Yopougon", true], ["marcory", "Marcory", true], ["koumassi", "Koumassi", true],
  ["treichville", "Treichville", true], ["abobo", "Abobo", true], ["port[ -]bouet", "Port-Bouët", true], ["bingerville", "Bingerville", true], ["songon", "Songon", true], ["anyama", "Anyama", true],
  ["(?:grand[ -])?bassam", "Grand-Bassam", false], ["jacqueville", "Jacqueville", false], ["assinie", "Assinie", false], ["bonoua", "Bonoua", false], ["dabou", "Dabou", false],
  ["yamoussoukro", "Yamoussoukro", false], ["san[ -]pedro", "San-Pédro", false], ["bouake", "Bouaké", false], ["korhogo", "Korhogo", false], ["daloa", "Daloa", false],
] as [string, string, boolean][]).map(([r, n, a]) => [new RegExp(`\\b${r}\\b`), n, a]);
function titlePlace(l: L): { name: string; abidjan: boolean } | null {
  if (l.commune?.trim() || l.quartier?.trim() || plain(String(l.city ?? "")).trim() !== "abidjan") return null;
  const t = plain(l.title), hits = TITLE_PLACES.filter(([r]) => r.test(t));
  // Une ville hors d'Abidjan et un quartier d'Abidjan dans le même titre : on ne tranche pas.
  if (!hits.length || (hits.length > 1 && hits.some((h) => !h[2]))) return null;
  return { name: hits[0][1], abidjan: hits[0][2] };
}

type L = { title: string; propertyType?: string | null; transaction: string; quartier?: string | null; commune?: string | null; city?: string | null };

/** Lieu sans doublon (« Songon, SONGON » → « Songon »). */
export function listingZone(l: L): string {
  const said = titlePlace(l);
  if (said) return said.abidjan ? `${said.name}, Abidjan` : said.name;
  const seen = new Set<string>();
  return [l.quartier, l.commune, l.city].map((x) => unshout(String(x ?? ""))).filter((x) => {
    const k = plain(x);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  }).join(", ");
}

export function listingSeoTitle(l: L): string {
  const title = unshout(l.title);
  const place = titlePlace(l)?.name ?? unshout(String(l.commune || l.quartier || l.city || ""));
  const hay = plain(title);
  const saysDeal = /\b(louer|location|vendre|vente)\b/.test(hay);
  if (place && hay.includes(plain(place)) && saysDeal) return cut(title, MAX);
  const head = `${TYPE_LABEL[l.propertyType ?? ""] ?? "Bien"} ${l.transaction === "rent" ? "à louer" : "à vendre"}${place ? ` à ${place}` : ""}`;
  return cut(`${head} : ${title}`, MAX);
}

/** Prix plausible : « 5 FCFA » ou « 380 FCFA » (faute de saisie, prix au m²) n'est pas annoncé à Google. */
const priceOk = (price: number, tx: string) => price >= (tx === "rent" ? 5_000 : 500_000);

/** Texte de l'annonceur pour Google : sans balises, numéros de téléphone ni adresses e-mail. */
const excerpt = (s: string) => s.replace(/<[^>]*>/g, " ").replace(/&#8217;|&rsquo;/g, "’").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&#?\w+;/g, " ")
  .replace(/https?:\/\/\S+|\S+@\S+/g, " ").replace(/(?:\+|00)?\d(?:[ .\-/]?\d){7,}/g, (m) => (/^\d{1,3}(?:[ .]\d{3})+$/.test(m) ? m : " "))
  .replace(/[\p{Extended_Pictographic}\uFE0F*_#•|]+/gu, " ").replace(/\s+/g, " ").replace(/[\s,.;:/–-]*(?:t[ée]l|t[ée]l[ée]phone|contacts?|whatsapp|appelez|infoline)?\s*[:.]*\s*$/iu, "").trim();

/** Description pour Google : bien, lieu, prix, chambres, surface, puis le début du texte de l'annonceur. */
export function listingSeoDescription(l: L & { price: number; bedrooms?: number | null; surface?: number | null; description?: string | null }, money: (n: number) => string): string {
  const rent = l.transaction === "rent", zone = listingZone(l), price = Number(l.price);
  const facts = [
    priceOk(price, l.transaction) ? `${money(price)}${rent ? " / mois" : ""}` : null,
    l.bedrooms && l.bedrooms > 0 ? `${l.bedrooms} chambre${l.bedrooms > 1 ? "s" : ""}` : null,
    l.surface && l.surface >= 9 && l.surface < 1_000_000 ? `${l.surface} m²` : null,
  ].filter(Boolean).join(", ");
  const head = `${TYPE_LABEL[l.propertyType ?? ""] ?? "Bien"} ${rent ? "à louer" : "à vendre"}${zone ? ` à ${cut(zone, 60)}` : ""}${facts ? ` : ${facts}` : ""}.`;
  const text = unshout(excerpt(String(l.description ?? "")));
  const room = 155 - head.length;
  return text.length > 30 && room > 40 ? `${head} ${cut(text, room)}${text.length > room ? "…" : ""}` : `${head} Photos et contact direct sur Moboo.ci.`;
}
