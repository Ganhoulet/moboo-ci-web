// Titre de la fiche pour Google : type, transaction et lieu, ce que les gens cherchent
// (« terrain à vendre Songon »). Le titre saisi par l'annonceur reste affiché tel quel sur la page.

const TYPE_LABEL: Record<string, string> = {
  appartement: "Appartement", maison: "Maison", villa: "Villa", studio: "Studio",
  terrain: "Terrain", bureau: "Bureau", magasin: "Magasin", autre: "Bien",
  duplex: "Duplex", triplex: "Triplex", immeuble: "Immeuble", parcelles: "Terrain", "maison-familiale": "Maison", "bureaux-commerces": "Local commercial", hotel: "Hôtel",
};
const MAX = 60; // au-delà, Google coupe le titre (« · Moboo.ci » est ajouté par le site)

const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/** Lettres décoratives (« 𝐋𝐎𝐂𝐀𝐓𝐈𝐎𝐍 ») remises en lettres normales, « # », « | » et « _ » retirés ; « m² » reste. */
const readable = (s: string) => s.replace(/[\u{1D400}-\u{1D7FF}]/gu, (c) => c.normalize("NFKC")).normalize("NFC").replace(/[#|_*]+/g, " ").replace(/\s+/g, " ").trim();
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

/** Titre coupé au mot entier, sans finir sur « à », « de », « et »… */
const cutTitle = (s: string, n: number) => {
  let t = cut(s, n);
  if (t === s) return t;
  for (let prev = ""; prev !== t;) { prev = t; t = t.replace(/[\s,;:.(&–-]+$/, "").replace(/\s+(?:à|a|au|aux|de|du|des|d['’]\S{0,2}|l['’]|le|la|les|un|une|et|ou|en|dans|sur|sous|avec|pour|par|chez|près|n°)$/iu, ""); }
  return t;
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
  return [l.quartier, l.commune, l.city].flatMap((x) => String(x ?? "").split(",")).map((x) => unshout(x)).filter((x) => {
    if (/^c[oô]te d['’ ]?ivoire$/i.test(x)) return false;
    const k = plain(x);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  }).join(", ");
}

export function listingSeoTitle(l: L): string {
  const title = unshout(readable(l.title.replace(/&#0?38;|&amp;/g, "&").replace(/&#8217;|&rsquo;/g, "’").replace(/&#?\w+;/g, " ")));
  const place = titlePlace(l)?.name ?? unshout(String(l.commune || l.quartier || l.city || ""));
  const hay = plain(title);
  const saysDeal = /\b(louer|location|vendre|vente)\b/.test(hay);
  if (place && hay.includes(plain(place)) && saysDeal) return cutTitle(title, MAX);
  const head = `${TYPE_LABEL[l.propertyType ?? ""] ?? "Bien"} ${l.transaction === "rent" ? "à louer" : "à vendre"}${place ? ` à ${place}` : ""}`;
  if (`${head} : ${title}`.length <= MAX) return `${head} : ${title}`;
  // Trop long : le lieu n'est pas répété, pour garder le quartier (« Yopougon toit rouge » → « toit rouge »).
  return cutTitle(`${head} : ${withoutPlace(title, place)}`, MAX);
}

/** Texte sans le lieu déjà dit ; inchangé s'il ne reste presque rien, ou si le lieu fait partie d'un nom (« plage de Bassam »). */
function withoutPlace(text: string, place: string): string {
  const words = text.split(" "), p = plain(place).split(" ").filter(Boolean);
  if (!p.length) return text;
  const at = words.findIndex((_, i) => p.every((w, k) => plain(words[i + k] ?? "").replace(/[,.;:]+$/, "") === w));
  if (at < 0 || /^(?:de|du|des|d['’]?|la|le|les|cite|quartier|rue|et|ou|entre|vers|pres)$/.test(plain(words[at - 1] ?? ""))) return text;
  const before = words.slice(0, at), after = words.slice(at + p.length);
  if (/^(?:a|au|sur|dans|en)$/.test(plain(before[before.length - 1] ?? ""))) before.pop();
  const left = [...before, ...after].join(" ").replace(/^[\s,–-]+/, "").replace(/\s+([,.])/g, "$1");
  return left.length >= 8 ? left : text;
}

const SHORT_MAX = 54; // titre entier, « · Moboo.ci » compris, visible dans Google
/**
 * Nom le plus complet qui tient avec sa suite. La suite est recalculée à chaque mot retiré :
 * le lieu ou « meublé » perdus en raccourcissant le nom y reviennent.
 */
const fit = (full: string, tails: (name: string) => string[]) => {
  // « 2 Plateaux », « Riviera 3 » : jamais coupés en deux (espace insécable le temps du calcul).
  const glued = full.replace(/\b(2|deux|les)\s+(plateaux?)\b/gi, "$1\u00a0$2").replace(/\b(rivi[eé]ra)\s+(\d)\b/gi, "$1\u00a0$2");
  return fitTo(glued, (x) => tails(x.replace(/\u00a0/g, " "))).replace(/\u00a0/g, " ");
};
const fitTo = (full: string, tails: (name: string) => string[]) => {
  for (let name = full; ;) {
    for (const t of tails(name)) if (name.length + t.length <= SHORT_MAX) return name + t;
    const next = cutTitle(name, name.length - 1);
    if (!name.includes(" ") || next === name || next.length < 8) { const t = tails(name).slice(-1)[0]; return cut(name, Math.max(8, SHORT_MAX - t.length)) + t; }
    name = next;
  }
};

/** Résidence meublée : nom, lieu et prix de la nuit, sans répéter « meublé » ni le lieu déjà dits dans le nom. */
export function staySeoTitle(r: { name: string; place: string; nightly?: number | null }): string {
  const typed = r.name.trim().replace(/\s+/g, " ");
  const name = typed === typed.toLowerCase() || typed === typed.toUpperCase() ? typed.charAt(0).toUpperCase() + typed.slice(1).toLowerCase() : typed;
  const n = r.nightly ? r.nightly.toLocaleString("fr-FR").replace(/\s/g, " ") : "";
  return fit(name, (x) => {
    const hay = plain(x), kind = /\bmeubl/.test(hay), here = !r.place || hay.includes(plain(r.place));
    const where = here ? (kind ? "" : " – Meublé") : kind ? ` – ${r.place}` : ` – Meublé à ${r.place}`;
    // Quartier déjà dans le nom (« 2 pièces Deux Plateaux ») : on retire « Abidjan » avant de couper le nom.
    const bare = !here && /^abidjan$/i.test(r.place) && x.split(" ").length > 3 ? (kind ? "" : " – Meublé") : null;
    const wheres = bare === null ? [where] : [where, bare];
    return n ? wheres.flatMap((w) => [`${w} dès ${n} FCFA/nuit`, `${w} dès ${n} F/nuit`]) : wheres;
  });
}

/** Espace événementiel : nom, type court et commune, sans répéter la commune déjà dite dans le nom. */
export function venueSeoTitle(e: { name: string; label: string; place?: string | null }): string {
  const typed = e.name.trim().replace(/\s+/g, " ");
  // Nom tout en capitales : une majuscule par mot (c'est un nom propre).
  const name = typed.length > 4 && typed === typed.toUpperCase() ? typed.toLowerCase().replace(/(^|[\s('’-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase()) : typed;
  const label = e.label.replace(/^Salle de réunion ou de conférence$/, "Salle de réunion").replace(/^Bureau ou espace pro$/, "Bureau");
  return fit(name, (x) => {
    const place = e.place && !plain(x).includes(plain(e.place)) ? e.place : "";
    return [[label, place].filter(Boolean).join(", "), place || label].map((t) => ` · ${t}`);
  });
}

/** Prix plausible : « 5 FCFA » ou « 380 FCFA » (faute de saisie, prix au m²) n'est pas annoncé à Google. */
export const priceOk = (price: number, tx: string) => price >= (tx === "rent" ? 5_000 : 500_000);

/** Texte de l'annonceur pour Google : sans balises, numéros de téléphone ni adresses e-mail. */
const excerpt = (s: string) => s.replace(/<[^>]*>/g, " ").replace(/&#8217;|&rsquo;/g, "’").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;|&#0?38;/g, "&").replace(/&#?\w+;/g, " ")
  .replace(/https?:\/\/\S+|\S+@\S+/g, " ").replace(/(?:\+|00)?\d(?:[ .\-/]?\d){7,}/g, (m) => (/^\d{1,3}(?:[ .]\d{3})+$/.test(m) ? m : " "))
  .replace(/[\p{Extended_Pictographic}\uFE0F*_#•|]+/gu, " ").replace(/\s+/g, " ").replace(/[\s,.;:/–-]*(?:t[ée]l|t[ée]l[ée]phone|contacts?|whatsapp|appelez|infoline)?\s*[:.]*\s*$/iu, "").trim();

const DESC_MAX = 155; // au-delà, Google coupe la description
/** Mots d'un titre qui n'apprennent rien de plus que le début de la description. */
const EMPTY_WORDS = new Set(["louer", "location", "vendre", "vente", "disponible", "appartement", "appartements", "studio", "studios", "villa", "villas", "maison", "terrain", "terrains", "pour", "dans", "avec", "une", "des", "les"]);

/** Description pour Google : bien, lieu, prix, chambres, surface, puis le début du texte de l'annonceur. */
export function listingSeoDescription(l: L & { price: number; bedrooms?: number | null; bathrooms?: number | null; surface?: number | null; photos?: string[] | null; description?: string | null }, money: (n: number) => string): string {
  const rent = l.transaction === "rent", zone = listingZone(l), price = Number(l.price);
  const land = l.propertyType === "terrain" || l.propertyType === "parcelles"; // « 1 chambre » saisi par erreur
  // `baths` : retirées quand la place manque (le quartier compte plus).
  const start = (baths: boolean) => {
    const facts = [
      priceOk(price, l.transaction) ? `${money(price)}${rent ? " / mois" : ""}` : null,
      l.bedrooms && l.bedrooms > 0 && !land ? `${l.bedrooms} chambre${l.bedrooms > 1 ? "s" : ""}` : null,
      baths && !land && l.bathrooms && l.bathrooms > 0 && l.bathrooms < 12 ? `${l.bathrooms} salle${l.bathrooms > 1 ? "s" : ""} de bain` : null,
      l.surface && l.surface >= 9 && l.surface < 1_000_000 ? `${l.surface} m²` : null,
    ].filter(Boolean).join(", ");
    return `${TYPE_LABEL[l.propertyType ?? ""] ?? "Bien"} ${rent ? "à louer" : "à vendre"}${zone ? ` à ${cut(zone, 60)}` : ""}${facts ? ` : ${facts}` : ""}.`;
  };
  const text = unshout(readable(excerpt(String(l.description ?? ""))));
  const head = start(false), room = DESC_MAX - head.length;
  if (text.length > 30 && room > 40) return `${head} ${cut(text, room)}${text.length > room ? "…" : ""}`;
  // Pas de texte de l'annonceur : ce que dit son titre (« 2 pièces toit rouge »), puis le nombre de photos.
  const n = l.photos?.length ?? 0, end = `${n > 1 ? `${n} photos` : "Photos"} et contact direct sur Moboo.ci.`;
  const known = new Set(plain(head).split(/[^a-z0-9]+/));
  const title = withoutPlace(unshout(readable(excerpt(l.title))).replace(/[\s.:;,!–-]+$/, ""), unshout(String(l.commune || l.quartier || l.city || "")).split(",")[0]);
  const adds = plain(title).split(/[^a-z0-9]+/).some((w) => (w.length > 2 || /\d/.test(w)) && !known.has(w) && !EMPTY_WORDS.has(w));
  if (!adds) return `${start(true)} ${end}`;
  const tail = (t: string) => ` ${t.charAt(0).toUpperCase()}${t.slice(1)} : ${n > 1 ? end : end.charAt(0).toLowerCase() + end.slice(1)}`;
  const full = start(true) + tail(title);
  return full.length <= DESC_MAX ? full : head + tail(cutTitle(title, Math.max(12, DESC_MAX - head.length - end.length - 4)));
}
