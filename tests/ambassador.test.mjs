// Lancer : npm run test:ambassadeurs
import { test } from "node:test";
import assert from "node:assert/strict";
import { AMB_COOKIE, fcfa, inviteLink, inviteMessage } from "../lib/ambassador.ts";

test("lien d'invitation marqué par provenance", () => {
  assert.equal(inviteLink("https://moboo.ci/", "awa-kone"), "https://moboo.ci/ambassadeur/awa-kone");
  assert.equal(inviteLink("https://moboo.ci", "awa-kone", "whatsapp"), "https://moboo.ci/ambassadeur/awa-kone?src=whatsapp");
});

test("message WhatsApp : bonus annoncé seulement s'il existe", () => {
  const m = inviteMessage("Awa Koné", { welcomeCredits: 2000, minListings: 3 });
  assert.match(m, /2 000 crédits/);
  assert.match(m, /3 annonces en ligne/);
  assert.match(m, /— Awa Koné$/);
  assert.doesNotMatch(inviteMessage("Awa", { welcomeCredits: 0, minListings: 1 }), /crédits/);
  assert.match(inviteMessage("Awa", { welcomeCredits: 500, minListings: 1 }), /1 annonce en ligne/);
});

test("montants et nom du cookie", () => {
  assert.equal(fcfa(5000), "5 000");
  assert.equal(AMB_COOKIE, "moboo_amb");
});
