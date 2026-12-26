import assert from "node:assert/strict";
import { test } from "node:test";
import { photoSitemap } from "../lib/photo-sitemap.ts";
import { photoUrl } from "../lib/img.ts";
import { priceOk } from "../lib/listing-seo-title.ts";

test("plan des photos : adresses du site échappées, sans doublon ni annonce sans photo", () => {
  const p = "https://pub-8473bcfcb4fa4eac8aa0a3b7176a171e.r2.dev/photos/a.jpg";
  const x = photoSitemap([{ path: "/annonce/villa-1", photos: [p, p] }, { path: "/annonce/vide-2", photos: [] }, { path: "/annonce/ancien-3" }], "https://moboo.ci", photoUrl);
  assert.equal((x.match(/<url>/g) ?? []).length, 1);
  assert.equal((x.match(/<image:loc>/g) ?? []).length, 1);
  assert.ok(x.includes(`https://moboo.ci/img?u=${encodeURIComponent(p)}&amp;w=1280`));
  assert.ok(!/&(?!amp;|lt;|gt;|quot;|apos;)/.test(x));
});

test("prix faux : ni annoncé à Google, ni comparé au marché", () => {
  assert.equal(priceOk(800, "sale"), false);
  assert.equal(priceOk(65_000_000, "sale"), true);
  assert.equal(priceOk(65, "rent"), false);
  assert.equal(priceOk(65_000, "rent"), true);
});
