// Lancer : node --test tests/nom-complet.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { nomComplet } from "../lib/nom-complet.ts";

test("nom saisi en une fois → prénom et nom", () => {
  assert.deepEqual(nomComplet("  Awa Marie  Koné "), { firstName: "Awa", lastName: "Marie Koné" });
  assert.deepEqual(nomComplet("Awa"), { firstName: "Awa", lastName: undefined });
  assert.deepEqual(nomComplet(""), { firstName: undefined, lastName: undefined });
});
