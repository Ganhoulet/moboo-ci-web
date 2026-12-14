// Lancer : npm run test:app-stores
import { test } from "node:test";
import assert from "node:assert/strict";
import { storeConfig, checkEarlyAccess, earlyAccessWhatsappUrl, earlyAccessWhatsappText, gmailListForPlay, campaignLabel } from "../lib/app-stores.ts";

const PLAY = "https://play.google.com/store/apps/details?id=ci.moboo";
const APPLE = "https://apps.apple.com/app/id123";

test("par défaut (test fermé) : les deux boutons ouvrent le formulaire, App Store « Bientôt »", () => {
  assert.deepEqual(storeConfig(undefined), { playHref: null, appleHref: null, appleSoon: true, testers: null });
  assert.deepEqual(storeConfig({ playStoreUrl: PLAY, appStoreUrl: APPLE }), { playHref: null, appleHref: null, appleSoon: true, testers: null });
});

test("lien direct Google Play une fois l'app publique", () => {
  assert.equal(storeConfig({ playStoreUrl: PLAY, playStoreDirect: true }).playHref, PLAY);
  // Coché sans lien : on garde le formulaire plutôt qu'un bouton mort.
  assert.equal(storeConfig({ playStoreDirect: true }).playHref, null);
  // Le lien propre au bloc (pied de page) l'emporte.
  assert.equal(storeConfig({ playStoreUrl: PLAY, playStoreDirect: true }, { play: "https://play.google.com/x" }).playHref, "https://play.google.com/x");
});

test("badge « Bientôt » retiré quand l'app est sur l'App Store", () => {
  assert.deepEqual(storeConfig({ appStoreUrl: APPLE, appStoreSoon: false }), { playHref: null, appleHref: APPLE, appleSoon: false, testers: null });
  // Sans lien App Store, le badge reste.
  assert.equal(storeConfig({ appStoreSoon: false }).appleSoon, true);
});

test("test fermé par groupe Google : il faut les deux liens, chez Google", () => {
  const G = "https://groups.google.com/g/testeurs-moboo", T = "https://play.google.com/apps/testing/com.moboo.ci.app";
  assert.deepEqual(storeConfig({ playTestGroupUrl: G, playTestUrl: T }).testers, { groupUrl: G, testUrl: T });
  assert.equal(storeConfig({ playTestGroupUrl: G }).testers, null);
  assert.equal(storeConfig({ playTestUrl: T }).testers, null);
  assert.equal(storeConfig({ playTestGroupUrl: "https://exemple.com/g/x", playTestUrl: T }).testers, null);
  // Application publique : le lien direct l'emporte, plus d'étapes de test.
  assert.equal(storeConfig({ playTestGroupUrl: G, playTestUrl: T, playStoreUrl: PLAY, playStoreDirect: true }).testers, null);
});

test("refuse les liens non https", () => {
  assert.equal(storeConfig({ playStoreUrl: "javascript:alert(1)", playStoreDirect: true }).playHref, null);
  assert.equal(storeConfig({ appStoreUrl: "http://apps.apple.com", appStoreSoon: false }).appleHref, null);
});

test("contrôle des champs du formulaire", () => {
  const ok = { name: "Awa Koné", phone: "07 89 31 13 23", email: "awa@gmail.com" };
  assert.equal(checkEarlyAccess(ok), null);
  assert.match(checkEarlyAccess({ ...ok, name: "A" }), /nom/);
  assert.match(checkEarlyAccess({ ...ok, name: "promo www.spam.io" }), /lien/);
  assert.match(checkEarlyAccess({ ...ok, phone: "123" }), /numéro/);
  assert.match(checkEarlyAccess({ ...ok, email: "awa@gmail" }), /e-mail/);
});

test("message WhatsApp pré-rédigé (comme Resi et Event)", () => {
  const d = { name: "Awa", phone: "0789311323", email: "awa@gmail.com", platform: "ios" };
  assert.match(earlyAccessWhatsappText(d), /iPhone/);
  const u = new URL(earlyAccessWhatsappUrl("+225 07 89 31 13 23", d));
  assert.equal(u.origin + u.pathname, "https://wa.me/2250789311323");
  assert.match(u.searchParams.get("text"), /E-mail : awa@gmail\.com/);
  assert.equal(new URL(earlyAccessWhatsappUrl("", d)).pathname, "/2250789311323");
});

test("liste des e-mails à inscrire sur Google Play", () => {
  const items = [
    { email: "A@gmail.com", platform: "android", status: "new" },
    { email: "a@gmail.com", platform: "android", status: "contacted" },
    { email: "b@gmail.com", platform: null, status: "new" },
    { email: "c@gmail.com", platform: "android", status: "added" },
    { email: "d@gmail.com", platform: "android", status: "rejected" },
    { email: "e@icloud.com", platform: "ios", status: "new" },
  ];
  assert.deepEqual(gmailListForPlay(items), ["a@gmail.com", "b@gmail.com"]);
});

test("campagne d'origine (utm) résumée pour le back-office", () => {
  assert.equal(campaignLabel("?utm_source=facebook&utm_medium=video&utm_campaign=decembre-2026"), "Campagne : source=facebook · support=video · campagne=decembre-2026");
  assert.equal(campaignLabel("?fbclid=abc"), "");
  assert.equal(campaignLabel("?utm_source=%3Cscript%3E"), "Campagne : source=script");
});
