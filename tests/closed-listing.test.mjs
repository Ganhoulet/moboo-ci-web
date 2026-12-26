// Annonce retirée : node --test tests/closed-listing.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

const ts = createRequire(import.meta.url)("typescript");
const src = ts.transpileModule(readFileSync(new URL("../lib/closed-listing.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const { closedText, wordsOf } = await import(`data:text/javascript;base64,${Buffer.from(src).toString("base64")}`);

test("louée, vendue ou seulement retirée : jamais « loué » sans le savoir", () => {
  const l = { transaction: "rent", propertyType: "studio", listingKind: "classic", title: "Studio Angré" };
  assert.equal(closedText({ ...l, state: "rented" }, "Studio", "Angré").title, "Déjà loué : Studio Angré");
  assert.equal(closedText({ ...l, state: "sold" }, "Studio", "Angré").badge, "Déjà vendu");
  const gone = closedText({ ...l, title: undefined, state: "gone" }, "Studio", "Angré");
  assert.deepEqual([gone.badge, gone.heading, gone.title], ["Plus disponible", "Studio à louer · Angré", "Annonce plus disponible"]);
  assert.doesNotMatch(gone.text, /lou|vend/);
});
test("mots de l'adresse, sans l'identifiant", () => {
  assert.equal(wordsOf("2-pieces-angre-a-louer-760eabb7-e20f-44db-afb3-0326eb6e9bd2"), "2 pieces angre a louer");
  assert.equal(wordsOf("2-pieces-yopougon-maroc-edbe91f9"), "2 pieces yopougon maroc");
  assert.equal(wordsOf("%E0%A4%A"), "%E0%A4%A");
});
