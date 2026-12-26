// Ordre des annonces d'une page de ville : node --test tests/city-pages.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

const ts = createRequire(import.meta.url)("typescript");
const src = ts.transpileModule(readFileSync(new URL("../lib/city-pages.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const { isIn, localFirst } = await import(`data:text/javascript;base64,${Buffer.from(src).toString("base64")}`);

test("annonces de la ville avant celles qui la citent, mises en avant gardées en tête", () => {
  const l = [{ title: "Terrain partout en Côte d'Ivoire", zone: "Songon" }, { title: "Terrain", zone: "Bassam, Abidjan" }, { title: "Vedette", zone: "Cocody", featured: true }, { title: "Lot à Grand Bassam", zone: "Abidjan" }];
  assert.deepEqual(localFirst(l, "Grand-Bassam").map((x) => x.title), ["Vedette", "Terrain", "Lot à Grand Bassam", "Terrain partout en Côte d'Ivoire"]);
  assert.equal(localFirst(l, null), l);
  assert.deepEqual(localFirst([{ title: "Terrain Bassam", price: 5 }, { title: "Lot Bassam", price: 9000000 }], "Bassam").map((x) => x.price), [9000000, 5]);
});
test("mots entiers : « Man » n'est pas dans « Mankono »", () => {
  assert.equal(isIn({ title: "Terrain à Mankono" }, "Man"), false);
  assert.equal(isIn({ title: "Terrain", zone: "San Pedro" }, "San-Pédro"), true);
  assert.equal(isIn({ title: "Duplex", zone: "Deux plateaux" }, "2 Plateaux"), true);
});
