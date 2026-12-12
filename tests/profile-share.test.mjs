// Lancer : npm run test:partage
import { test } from "node:test";
import assert from "node:assert/strict";
import { profileLink, shareMessage, SHARE_SOURCES } from "../lib/profile-share.ts";

test("lien du profil marqué par provenance (statistiques des partages)", () => {
  assert.equal(profileLink("https://moboo.ci/", "agence-kone", "whatsapp"), "https://moboo.ci/pro/agence-kone?src=whatsapp");
  assert.equal(profileLink("https://moboo.ci", "awa diallo", "qr"), "https://moboo.ci/pro/awa%20diallo?src=qr");
  // Les mêmes provenances que le moteur (listing-stats/track.ts SHARE_SOURCES).
  assert.deepEqual([...SHARE_SOURCES], ["whatsapp", "facebook", "qr", "copie", "partage"]);
});

test("message WhatsApp : le sien, ou une recommandation, avec annonces et avis", () => {
  assert.equal(shareMessage({ name: "Agence Koné", mine: true, listings: 12, rating: { note: 4.8, count: 23 } }),
    "Bonjour ! Retrouvez toutes mes annonces immobilières sur Moboo (12 annonces en ligne, noté 4,8/5 (23 avis)) :");
  assert.equal(shareMessage({ name: "Agence Koné", mine: false, listings: 1 }), "Je te recommande Agence Koné sur Moboo : 1 annonce en ligne.");
  assert.equal(shareMessage({ name: "Awa", mine: false, listings: 0, rating: null }), "Je te recommande Awa sur Moboo.");
});
