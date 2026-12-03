// Lancer : npm run test:securite
import { test } from "node:test";
import assert from "node:assert/strict";
import { safeNext } from "../lib/safe-next.ts";

test("refuse les redirections vers un autre site", () => {
  for (const bad of [
    "https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "/\n/evil.com", "/\r//evil.com",
    "\\\\evil.com", "/%09/evil.com/../x\\y", "javascript:alert(1)", "", null, undefined, "evil.com",
  ]) {
    const out = safeNext(bad, "/x");
    assert.equal(out, "/x", `accepté à tort : ${JSON.stringify(bad)}`);
    assert.equal(new URL(out, "https://moboo.ci").origin, "https://moboo.ci");
  }
});

test("garde les chemins internes", () => {
  for (const ok of ["/admin", "/mon-espace?tab=2#top", "/forfaits", "/%2F%2Fevil.com"]) {
    assert.equal(safeNext(ok, "/x"), ok);
    assert.equal(new URL(ok, "https://moboo.ci").origin, "https://moboo.ci");
  }
});
