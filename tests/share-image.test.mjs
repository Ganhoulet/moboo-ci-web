// Images des liens partagés : node --test tests/share-image.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

const ts = createRequire(import.meta.url)("typescript");
const js = (f) => ts.transpileModule(readFileSync(new URL(`../lib/${f}.ts`, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const data = (s) => `data:text/javascript;base64,${Buffer.from(s).toString("base64")}`;
const { sharePhoto, shareCard, cardLines, DEFAULT_SHARE } = await import(data(js("share-image").replace('"@/lib/img"', JSON.stringify(data(js("img"))))));

test("photo d'une fiche : réduite si elle est chez nous, image Moboo sans photo", () => {
  assert.equal(sharePhoto(["https://moboo.ci/a b.jpg"], "x")[0].url, `/image-partage?u=${encodeURIComponent("https://moboo.ci/a b.jpg")}`);
  assert.equal(sharePhoto(["https://ailleurs.example/a.jpg"], "x")[0].url, "https://ailleurs.example/a.jpg");
  for (const v of [null, [], [null, ""], ["pas-une-adresse"]]) assert.deepEqual(sharePhoto(v, "x"), [DEFAULT_SHARE]);
  assert.equal(shareCard("location/cocody", "x")[0].url, "/image-partage?p=location%2Fcocody");
});

test("carte : seulement les chiffres connus", () => {
  assert.deepEqual(cardLines({ count: 347, unit: "month", median: 250000 }), { count: "347 annonces en ligne", price: "Loyer médian : 250 000 FCFA / mois" });
  assert.deepEqual(cardLines({ count: 1, unit: null, median: 15000000 }), { count: "1 annonce en ligne", price: "Prix médian : 15 000 000 FCFA" });
  assert.deepEqual(cardLines({ count: 90, unit: "night", median: 30000, min: 15000 }), { count: "90 annonces en ligne", price: "Dès 15 000 FCFA la nuit" });
  assert.deepEqual(cardLines({ count: 0 }), { count: null, price: null });
});
