// Pages de recherche vues par Google : node --test tests/search-seo.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

const ts = createRequire(import.meta.url)("typescript");
const url = (code) => `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`;
const js = (f) => ts.transpileModule(readFileSync(new URL(f, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const { searchSeo } = await import(url(js("../lib/search-seo.ts").replace('"./quarter-links"', JSON.stringify(url(js("../lib/quarter-links.ts"))))));

const gen = (slug, tx, type, zone, more = {}) => ({ slug, kind: "landing", title: `T ${slug}`, noindex: false, source: "generator", listingCount: 9, genMeta: { tx, type, zone, zoneName: zone, level: "commune", mod: null }, ...more });
const links = [gen("immobilier/angre", "hub", null, "angre"), gen("location/appartement/angre", "rent", "appartement", "angre"), gen("location/appartement/cote-divoire", "rent", "appartement", "cote-divoire"), gen("vente/angre", "sale", null, "angre", { noindex: true })];
const canon = (p) => { const s = searchSeo(p, links); return s.noindex ? "noindex" : s.canonical; };

test("onglets : titre et adresse propres, paramètres de publicité ignorés", () => {
  assert.equal(canon({}), "/annonces");
  assert.equal(canon({ transaction: "rent", utm_source: "facebook", page: "1" }), "/annonces?transaction=rent");
  assert.match(searchSeo({ transaction: "sale" }, links).title, /à vendre/);
});
test("recherche qui a sa page de quartier", () => {
  assert.equal(canon({ q: "Angré" }), "/immobilier/angre");
  assert.equal(canon({ transaction: "rent", propertyType: "appartement", q: "angre" }), "/location/appartement/angre");
  assert.equal(canon({ transaction: "rent", propertyType: "appartement" }), "/location/appartement/cote-divoire");
});
test("autres recherches : suivies, pas indexées", () => {
  for (const p of [{ q: "villa avec piscine" }, { transaction: "rent", page: "2" }, { q: "Angré", priceMax: "100000" }, { transaction: "sale", q: "Angré" }, { propertyType: "terrain" }, { transaction: "all", sort: "price" }]) assert.deepEqual([p, canon(p)], [p, "noindex"]);
});
