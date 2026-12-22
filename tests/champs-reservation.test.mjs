// Lancer : node --test tests/champs-reservation.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { champsOuDefaut, questionVisite } from "../lib/champs-reservation.ts";

test("champs du moteur gardés ; sans eux, travail et fête ne posent pas la même question", () => {
  const c = { question: "Q", motifs: ["tournage"], personnes: "personnes", nombre: 3, precision: "P" };
  assert.equal(champsOuDefaut(c), c);
  assert.ok(!champsOuDefaut(null, true).motifs.includes("mariage"));
  assert.ok(champsOuDefaut({ motifs: [] }).motifs.includes("mariage"));
});

test("visite : une question adaptée au bien", () => {
  assert.equal(questionVisite({ transaction: "sale", propertyType: "terrain" }).nom, "Projet");
  assert.equal(questionVisite({ transaction: "sale", propertyType: "villa" }).nom, "Financement");
  assert.equal(questionVisite({ transaction: "rent", propertyType: "Entrepôt" }).nom, "Usage prévu");
  assert.equal(questionVisite({ transaction: "rent", propertyType: "appartement" }).nom, "Emménagement");
});
