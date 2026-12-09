// Lancer : npm run test:confirmation
import { test } from "node:test";
import assert from "node:assert/strict";
import { ocListHref, pickChannel, OC_STATUS, OC_CHANNELS } from "../lib/owner-confirm.ts";

test("filtres du recensement : valeurs vides retirées, retour à la page 1 quand un filtre change", () => {
  assert.equal(ocListHref({}, {}), "/admin/moderation/confirmation");
  assert.equal(ocListHref({ q: "", status: "sent", page: "3" }, { seller: "am1" }), "/admin/moderation/confirmation?status=sent&seller=am1");
  assert.equal(ocListHref({ status: "sent" }, { page: "2" }), "/admin/moderation/confirmation?status=sent&page=2");
});

test("canal par défaut : seulement s'il est branché, sinon WhatsApp à la main", () => {
  assert.equal(pickChannel("sms", { sms: true }), "sms");
  assert.equal(pickChannel("sms", { sms: false }), "whatsapp_manual");
  assert.equal(pickChannel("whatsapp", { whatsapp: false }), "whatsapp_manual");
  assert.equal(pickChannel("whatsapp", { whatsapp: true }), "whatsapp");
  assert.equal(pickChannel("email", { email: true }), "email");
});

test("tous les statuts et canaux ont un libellé en français", () => {
  for (const k of ["todo", "sent", "confirmed", "refused", "partial", "no_answer", "hidden"]) assert.ok(OC_STATUS[k][0].length > 2);
  assert.deepEqual(OC_CHANNELS.map(([k]) => k), ["whatsapp_manual", "whatsapp", "sms", "email"]);
});
