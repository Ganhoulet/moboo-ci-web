// Fiche → pages de quartier, titre et description Google : node --test tests/listing-links.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

const ts = createRequire(import.meta.url)("typescript");
const js = (f) => ts.transpileModule(readFileSync(new URL(`../lib/${f}`, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const url = (s) => `data:text/javascript;base64,${Buffer.from(s).toString("base64")}`;
export const { relatedPages, listingZones } = await import(url(js("listing-links.ts").replace(/from "\.\/quarter-links"/, `from "${url(js("quarter-links.ts"))}"`)));
export const { listingSeoTitle, listingSeoDescription } = await import(url(js("listing-seo-title.ts")));

const gen = (tx, type, zone, n = 10, more = {}) => ({ slug: `${tx}/${type ?? "tout"}/${zone}`, kind: "landing", title: `${tx} ${type} ${zone}`, noindex: false, source: "generator", listingCount: n, genMeta: { tx, type, zone, zoneName: zone, mod: null, ...more } });
const pages = [
  gen("rent", "appartement", "cocody"), gen("rent", "appartement", "riviera-faya"), gen("rent", "appartement", "riviera"), gen("rent", "appartement", "abidjan"), gen("rent", "appartement", "cote-divoire"),
  gen("rent", "studio", "cocody"), gen("hub", null, "riviera"), gen("hub", null, "cocody"), gen("sale", "terrain", "jacqueville"), gen("sale", "terrain", "plateau"), gen("sale", "terrain", "2-plateaux"), gen("sale", "terrain", "cote-divoire"),
  { slug: "terrains-a-vendre-abidjan", kind: "landing", title: "Terrains à vendre à Abidjan", noindex: false, source: "manual" },
  { slug: "appartements-meubles-a-cocody", kind: "landing", title: "Appartements meublés à Cocody", noindex: false, source: "manual" },
];
const hrefs = (p) => relatedPages(p, pages).links.map((l) => l.href);

test("quartier du titre d'abord, puis commune, Abidjan et pays", () => {
  const p = { transaction: "rent", propertyType: "appartement", title: "3 pièces RIVIERA FAYA", commune: "Cocody", city: "Abidjan" };
  assert.deepEqual(hrefs(p).slice(0, 4), ["/rent/appartement/riviera-faya", "/rent/appartement/riviera", "/rent/appartement/cocody", "/rent/appartement/abidjan"]);
  assert.equal(relatedPages(p, pages).crumb.href, "/rent/appartement/riviera-faya");
  assert.ok(hrefs(p).includes("/rent/studio/cocody"));
});
test("terrain de Jacqueville rangé à Abidjan : pas de lien vers Abidjan", () => {
  assert.deepEqual(hrefs({ transaction: "sale", propertyType: "terrain", title: "TERRAIN JACQUEVILLE", city: "Abidjan" }), ["/sale/terrain/jacqueville", "/sale/terrain/cote-divoire"]);
});
test("« 2 Plateaux » n'est pas le Plateau ; anciennes pages et meublés reconnus", () => {
  const p = { transaction: "sale", propertyType: "terrain", title: "Terrain", quartier: "Les deux plateaux", city: "Abidjan" };
  assert.equal(hrefs(p)[0], "/sale/terrain/2-plateaux");
  assert.ok(!hrefs(p).includes("/sale/terrain/plateau"));
  assert.ok(hrefs(p).includes("/terrains-a-vendre-abidjan"));
  assert.equal(relatedPages({ transaction: "furnished", furnished: true, title: "Studio Angré", city: "Abidjan" }, pages).crumb.href, "/appartements-meubles-a-cocody");
});
test("type mal rangé : lu dans le titre", () => {
  assert.equal(hrefs({ transaction: "sale", propertyType: "autre", title: "Terrain à Jacqueville", city: "Abidjan" })[0], "/sale/terrain/jacqueville");
});
test("titre : duplex nommé, vrai lieu à la place d'Abidjan", () => {
  assert.equal(listingSeoTitle({ title: "TERRAIN JACQUEVILLE", propertyType: "terrain", transaction: "sale", city: "Abidjan" }), "Terrain à vendre à Jacqueville : Terrain jacqueville");
  assert.equal(listingSeoTitle({ title: "3 pièces Angré château", propertyType: "appartement", transaction: "rent", city: "Abidjan" }), "Appartement à louer à Angré : 3 pièces Angré château");
  assert.equal(listingSeoTitle({ title: "Terrain entre Bingerville et Bassam", propertyType: "terrain", transaction: "sale", city: "Abidjan" }), "Terrain à vendre à Abidjan : Terrain entre Bingerville et");
  assert.equal(listingSeoTitle({ title: "Belle occasion", propertyType: "duplex", transaction: "sale", commune: "Cocody" }), "Duplex à vendre à Cocody : Belle occasion");
});
test("description : faits, texte sans téléphone, prix absurde caché", () => {
  const money = (n) => `${n} FCFA`;
  const d = listingSeoDescription({ title: "x", propertyType: "appartement", transaction: "rent", commune: "Cocody", city: "Abidjan", price: 200000, bedrooms: 2, surface: 80, description: "<p>Bel appartement lumineux au 3e étage, proche du marché. Tel 07 00 00 00 00</p>" }, money);
  assert.equal(d, "Appartement à louer à Cocody, Abidjan : 200000 FCFA / mois, 2 chambres, 80 m². Bel appartement lumineux au 3e étage, proche du marché");
  assert.equal(listingSeoDescription({ title: "x", propertyType: "studio", transaction: "rent", city: "Abidjan", price: 5 }, money), "Studio à louer à Abidjan. Photos et contact direct sur Moboo.ci.");
});
