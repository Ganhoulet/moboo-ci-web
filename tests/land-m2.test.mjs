// Résumé du prix du terrain au m² : node --test tests/land-m2.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

const ts = createRequire(import.meta.url)("typescript");
const src = ts.transpileModule(readFileSync(new URL("../lib/land-m2.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const { landSummary } = await import(`data:text/javascript;base64,${Buffer.from(src).toString("base64")}`);
const r = (zone, median) => ({ zone, slug: zone, median, p25: 1, p75: 2, count: 10 });

test("phrase lisible selon le nombre de communes", () => {
  assert.equal(landSummary([]), "");
  assert.equal(landSummary([r("Cocody", 130000)]), "Le terrain se vend autour de 130 000 FCFA le m² à Cocody.");
  assert.equal(landSummary([r("Cocody", 130000), r("Grand-Bassam", 62500), r("Songon", 26000), r("X", 1)]), "Le terrain se vend autour de 130 000 FCFA le m² à Cocody, 62 500 FCFA à Grand-Bassam et 26 000 FCFA à Songon.");
});
