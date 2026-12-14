// Lancer : npm run test:acces-resi
import { test } from "node:test";
import assert from "node:assert/strict";
import { loginText } from "../lib/resi-login.ts";

test("l'identifiant est toujours un texte, jamais l'objet de l'API (sinon la page plante)", () => {
  assert.equal(loginText({ phone: "+2250700000001", email: "awa@exemple.test" }), "+2250700000001 ou awa@exemple.test");
  assert.equal(loginText({ phone: "+2250700000001", email: null }), "+2250700000001");
  assert.equal(loginText("+2250700000001"), "+2250700000001");
  assert.equal(loginText(undefined), "");
});
