import assert from "node:assert/strict";
import { test } from "node:test";
import { completionOrder, gapLabels, hasPhone } from "../lib/listing-gaps.ts";

test("prix faux d'abord, puis les plus vues, photos seules à la fin", () => {
  const l = (id, views, ...keys) => ({ id, views, gaps: keys.map((key) => ({ key })) });
  assert.deepEqual(completionOrder([l("photos", 900, "photos"), l("texte", 10, "description"), l("ok", 999), l("vue", 80, "place"), l("prix", 1, "price")]).map((x) => x.id), ["prix", "vue", "texte", "photos"]);
  assert.equal(gapLabels([{ key: "price" }, { key: "photos" }]), "prix à vérifier, photos");
});

test("numéro de téléphone repéré, pas un prix ni une surface", () => {
  for (const s of ["Appelez le 07 07 12 34 56", "+2250707123456", "07.07.12.34.56"]) assert.equal(hasPhone(s), true, s);
  for (const s of ["Prix : 150 000 000 FCFA", "Terrain de 500 m² à 12.000.000 F", "3 pièces au 2e étage, 2 mois de caution"]) assert.equal(hasPhone(s), false, s);
});
