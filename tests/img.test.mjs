// Photos allégées : node --test tests/img.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

const ts = createRequire(import.meta.url)("typescript");
const src = ts.transpileModule(readFileSync(new URL("../lib/img.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const { allowedImageHost, imgProps } = await import(`data:text/javascript;base64,${Buffer.from(src).toString("base64")}`);
const R2 = "pub-8473bcfcb4fa4eac8aa0a3b7176a171e.r2.dev";

test("photos du stockage actuel allégées", () => {
  const p = imgProps(`https://${R2}/photos/a.jpg`, { width: 480, sizes: "100vw" });
  assert.match(p.src, /^\/img\?u=https%3A%2F%2Fpub-/);
  assert.match(p.srcSet, /w=960 960w$/);
});
test("pas de proxy ouvert : autres stockages r2.dev refusés", () => {
  assert.equal(allowedImageHost(R2), true);
  for (const h of ["pub-autre.r2.dev", "r2.dev", `${R2}.exemple.com`, "exemple.com"]) assert.equal(allowedImageHost(h), false, h);
});
