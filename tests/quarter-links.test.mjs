// Liens de l'accueil vers les pages de quartier : node --test tests/quarter-links.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

const ts = createRequire(import.meta.url)("typescript");
const src = ts.transpileModule(readFileSync(new URL("../lib/quarter-links.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const { distinctPlaces, quarterColumns, placeHubs, placeSlug, stayPages, nationalColumns, zonePages } = await import(`data:text/javascript;base64,${Buffer.from(src).toString("base64")}`);

const gen = (slug, tx, type, zone, n, more = {}) => ({ slug, kind: "landing", title: `T ${slug}`, noindex: false, source: "generator", listingCount: n, genMeta: { tx, type, zone, zoneName: zone, level: "commune", mod: null, ...more } });

test("les quartiers les plus fournis d'abord, sans pages nationales, filtrées, vides ou cachées", () => {
  const links = [
    gen("location/appartement/angre", "rent", "appartement", "angre", 124), gen("location/appartement/cocody", "rent", "appartement", "cocody", 346),
    gen("location/appartement/cote-divoire", "rent", "appartement", "cote-divoire", 900, { level: "pays" }),
    gen("location/appartement/cocody/pas-cher", "rent", "appartement", "cocody", 80, { mod: "pas-cher" }),
    gen("location/appartement/x", "rent", "appartement", "x", 2), { ...gen("location/appartement/y", "rent", "appartement", "y", 50), noindex: true },
  ];
  assert.deepEqual(quarterColumns(links).map((c) => [c.title, c.links.map((l) => l.href)]), [["Appartements à louer", ["/location/appartement/cocody", "/location/appartement/angre"]]]);
});
test("les anciennes pages du même sujet suivent", () => {
  const old = { slug: "maisons-a-louer-cocody", kind: "landing", title: "Maisons à louer Cocody", noindex: false, source: "manual", hubLabel: "Maisons à Cocody", hubColumn: "Maisons à louer" };
  assert.equal(quarterColumns([{ ...old, hubLabel: "Maisons" }, gen("location/villa/angre", "rent", "villa", "angre", 15)])[0].links[1].label, "Maisons à louer Cocody");
  assert.deepEqual(quarterColumns([old, gen("location/villa/angre", "rent", "villa", "angre", 15)])[0].links.map((l) => l.href), ["/location/villa/angre", "/maisons-a-louer-cocody"]);
});
test("vignettes : page du lieu et vrai nombre", () => {
  const h = placeHubs([gen("immobilier/2-plateaux", "hub", null, "2-plateaux", 30)]);
  assert.equal(h.get(placeSlug("Deux-Plateaux")).href, "/immobilier/2-plateaux");
  assert.equal(h.get(placeSlug("Angré")), undefined);
});
test("lieux distincts", () => {
  assert.deepEqual(distinctPlaces([["abidjan", 1], ["riviera", 2], ["riviera-faya", 3], ["faya", 4], ["angre", 5]]).map(([z]) => z), ["riviera", "faya", "angre"]);
});
test("ancienne version du serveur (sans nombre d'annonces) : rien, sans erreur", () => {
  assert.deepEqual(quarterColumns([{ slug: "a", kind: "landing", title: "A", noindex: false }]), []);
});
test("duplex et immeubles ont leur colonne", () => {
  const links = ["cocody", "angre"].flatMap((z) => [gen(`vente/duplex/${z}`, "sale", "duplex", z, 34), gen(`location/duplex/${z}`, "rent", "duplex", z, 5), gen(`vente/immeuble/${z}`, "sale", "immeuble", z, 6)]);
  assert.deepEqual(quarterColumns(links).map((c) => c.title), ["Duplex à louer", "Duplex à vendre", "Immeubles à vendre"]);
});
test("page Réserver : meublés par lieu ; accueil : pages nationales par rubrique", () => {
  const links = [gen("residence-meublee/angre", "furnished", null, "angre", 40), gen("residence-meublee/riviera", "furnished", null, "riviera", 90), gen("location/villa/angre", "rent", "villa", "angre", 15),
    gen("residence-meublee/cote-divoire", "furnished", null, "cote-divoire", 793, { level: "pays" }), gen("vente/cote-divoire", "sale", null, "cote-divoire", 592, { level: "pays" })];
  assert.deepEqual(stayPages(links).map((p) => p.href), ["/residence-meublee/riviera", "/residence-meublee/angre"]);
  const cocody = { slug: "appartements-meubles-a-cocody", kind: "landing", title: "Appartements meublés à Cocody", noindex: false, source: "manual" };
  assert.deepEqual(stayPages([...links, cocody])[0], { href: "/appartements-meubles-a-cocody", label: "Cocody", count: null });
  assert.deepEqual(nationalColumns(links).map((c) => [c.title, c.links.map((l) => l.href)]), [["À vendre", ["/vente/cote-divoire"]], ["Séjours et événements", ["/residence-meublee/cote-divoire"]]]);
});

test("pages d'une zone : ses biens seulement, sans page générale ni filtre", () => {
  const links = [
    gen("location/studio/cocody", "rent", "studio", "cocody", 56), gen("location/appartement/cocody", "rent", "appartement", "cocody", 347),
    gen("location/cocody", "rent", null, "cocody", 522), gen("immobilier/cocody", "hub", null, "cocody", 720), gen("residences-meublees/cocody", "furnished", null, "cocody", 90),
    gen("location/appartement/cocody/pas-cher", "rent", "appartement", "cocody", 80, { mod: "pas-cher" }), gen("location/appartement/angre", "rent", "appartement", "angre", 124),
  ];
  assert.deepEqual(zonePages(links, "cocody").map((l) => [l.href, l.count]), [["/location/appartement/cocody", 347], ["/residences-meublees/cocody", 90], ["/location/studio/cocody", 56]]);
});
