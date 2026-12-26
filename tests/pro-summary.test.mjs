// Page d'un pro : node --test tests/pro-summary.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

const ts = createRequire(import.meta.url)("typescript");
const js = (f) => ts.transpileModule(readFileSync(new URL(`../lib/${f}`, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const url = (s) => `data:text/javascript;base64,${Buffer.from(s).toString("base64")}`;
const links = url(js("listing-links.ts").replace(/from "\.\/quarter-links"/, `from "${url(js("quarter-links.ts"))}"`));
const { proStatCards, proSummary, proPlaces, atPlaces, proLinks } = await import(url(js("pro-summary.ts").replace(/from "\.\/listing-links"/, `from "${links}"`)));

const l = (o) => ({ transaction: "rent", propertyType: "appartement", title: "2 pièces", price: 150000, priceUnit: "month", city: "Abidjan", commune: null, quartier: null, ...o });
const pro = (listings, o = {}) => proSummary({ name: "Ouattara", label: "Agent immobilier", listings, total: listings.length, ...o });

test("lieu et biens lus dans les annonces", () => {
  const s = pro([l({ quartier: "Cocody" }), l({ title: "Studio angré", propertyType: "studio", price: 90000 }), l({ quartier: "Yopougon", transaction: "sale", propertyType: "terrain", price: 12000000, priceUnit: null })]);
  assert.equal(s.title, "Ouattara · Agent immobilier à Cocody et Yopougon");
  assert.match(s.description, /^Ouattara, agent immobilier à Cocody et Yopougon : 1 appartement à louer, 1 studio à louer, 1 terrain à vendre\./);
  assert.ok(s.description.length <= 158);
  assert.match(s.about, /Loyers de 90 000 à 150 000 FCFA par mois et prix de vente de 12 000 000 FCFA\.$/);
});
test("un seul genre de bien : phrase courte", () => {
  assert.equal(pro([l({ quartier: "Abobo" })]).about, "Ouattara a 1 appartement à louer sur Moboo.ci, à Abobo. Loyer de 150 000 FCFA par mois.");
});
test("rien de connu : rien d'inventé", () => {
  const s = pro([]);
  assert.equal(s.title, "Ouattara · Agent immobilier");
  assert.equal(s.about, null);
  assert.equal(s.description, "Ouattara, agent immobilier. Contact direct sur Moboo.ci.");
});
test("prix de saisie ignorés, « au Plateau », zones saisies prioritaires", () => {
  assert.doesNotMatch(pro([l({ price: 5 })]).about, /oyer/);
  assert.equal(atPlaces(["Cocody", "Marcory", "Plateau"]), "à Cocody, Marcory et au Plateau");
  assert.equal(pro([l({ quartier: "Cocody" })], { areas: ["Marcory"] }).title, "Ouattara · Agent immobilier à Marcory");
});
test("Abidjan seulement si aucune commune n'est connue ; ville hors d'Abidjan gardée", () => {
  assert.deepEqual(proPlaces([l({})]).map((x) => x.name), ["Abidjan"]);
  assert.deepEqual(proPlaces([l({}), l({}), l({ quartier: "Marcory" })]).map((x) => x.name), ["Marcory"]);
  assert.deepEqual(proPlaces([l({ city: "San Pedro" })]).map((x) => x.name), ["San-Pédro"]);
});
test("beaucoup d'annonces : total réel, sans dire que la liste est complète", () => {
  const s = pro([l({ quartier: "Cocody" })], { total: 140 });
  assert.match(s.description, /: 140 annonces en ligne, dont 1 appartement à louer\./);
});
test("liens vers les pages de recherche les plus fréquentes", () => {
  const g = (zone, n = 10) => ({ slug: `location/${zone}`, kind: "landing", title: zone, noindex: false, source: "generator", listingCount: n, genMeta: { tx: "rent", type: "appartement", zone, zoneName: zone, mod: null } });
  assert.equal(proLinks([l({ quartier: "Yopougon" }), l({ quartier: "Yopougon" }), l({ quartier: "Cocody" })], [g("cocody"), g("yopougon")])[0].href, "/location/yopougon");
});
test("chiffres : seulement ceux qui existent, jamais « 0 » ni « — »", () => {
  assert.deepEqual(proStatCards(null), []);
  assert.deepEqual(proStatCards({ closedTotal: 0, closedLast12: 0, sold: 0, rented: 0, priceMin: null, priceMax: null, avgSale: null }), []);
  const c = proStatCards({ closedTotal: 4, closedLast12: 3, sold: 1, rented: 3, priceMin: 12e6, priceMax: 85e6, avgSale: 40e6 });
  assert.deepEqual(c.map((x) => x.value), ["4", "3", "12 M – 85 M", "40 M"]);
  assert.equal(c[0].hint, "1 vente · 3 locations");
  assert.equal(proStatCards({ closedTotal: 1, sold: 0, rented: 1 })[0].hint, "1 location");
});
test("un seul prix : pas de fourchette ; prix de saisie écarté", () => {
  assert.deepEqual(proStatCards({ priceMin: 8e6, priceMax: 8e6 }).map((x) => [x.value, x.label]), [["8 M", "Prix de vente"]]);
  assert.deepEqual(proStatCards({ priceMin: 5, priceMax: 45e6 }), []);
});
