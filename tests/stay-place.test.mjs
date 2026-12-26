// Lieu affiché d'un meublé : node --test tests/stay-place.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

const ts = createRequire(import.meta.url)("typescript");
const src = ts.transpileModule(readFileSync(new URL("../lib/stay-place.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const { stayPlace } = await import(`data:text/javascript;base64,${Buffer.from(src).toString("base64")}`);

test("une ville de l'intérieur n'est pas à Abidjan", () => {
  assert.deepEqual(stayPlace({ quartier: "Air France 1", commune: "Bouaké", city: "Abidjan" }), { main: "Bouaké", city: "Bouaké", zone: "Air France 1, Bouaké" });
});
test("commune d'Abidjan inchangée, sans répétition", () => {
  assert.deepEqual(stayPlace({ quartier: "Angré", commune: "Cocody", city: "Abidjan" }), { main: "Cocody", city: "Abidjan", zone: "Angré, Cocody, Abidjan" });
  assert.equal(stayPlace({ commune: null, city: "Abidjan" }).zone, "Abidjan");
});
test("mot du formulaire ou phrase à la place de la commune : ignoré", () => {
  assert.equal(stayPlace({ commune: "Commune", city: "Abidjan" }).main, "Abidjan");
  assert.equal(stayPlace({ commune: "DANS LA COMUNE D'ANGRE. UN LIEU TRES SÉCURISÉ", city: "Abidjan" }).main, "Abidjan");
});
