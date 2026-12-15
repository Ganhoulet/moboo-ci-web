// Lancer : npm run test:utilisateurs
import { test } from "node:test";
import assert from "node:assert/strict";
import { canAccess } from "../lib/admin-perms.ts";

test("« Ajouter un utilisateur » demande users.create (ou users.manage)", () => {
  assert.equal(canAccess(["users.create"], "/admin/utilisateurs/nouveau"), true);
  assert.equal(canAccess(["users.manage"], "/admin/utilisateurs/nouveau"), true);
  assert.equal(canAccess(["users.view", "users.access", "users.edit", "users.assign"], "/admin/utilisateurs/nouveau"), false);
});

test("les nouveaux droits ouvrent la liste et la fiche", () => {
  for (const p of ["users.create", "users.edit", "users.assign"]) {
    assert.equal(canAccess([p], "/admin/utilisateurs"), true, p);
    assert.equal(canAccess([p], "/admin/utilisateurs/abc"), true, p);
  }
  assert.equal(canAccess(["users.edit"], "/admin/utilisateurs/demo-resi"), false);
});
