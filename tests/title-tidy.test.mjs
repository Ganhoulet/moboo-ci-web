// Titres des pages SEO : node --test tests/title-tidy.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

const ts = createRequire(import.meta.url)("typescript");
const src = ts.transpileModule(readFileSync(new URL("../lib/title-tidy.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const { tidyTitle } = await import(`data:text/javascript;base64,${Buffer.from(src).toString("base64")}`);

test("fautes corrigées, titres justes inchangés", () => {
  assert.equal(tidyTitle("Residence meublée à Marcory"), "Résidence meublée à Marcory");
  assert.equal(tidyTitle("Appartements meublées à Bingerville"), "Appartements meublés à Bingerville");
  assert.equal(tidyTitle("Appartements meublés  Yamoussoukro"), "Appartements meublés Yamoussoukro");
  for (const t of ["Résidences meublées à Angré", "Villa meublée à louer Côte d'Ivoire", "Studio meublé à louer"]) assert.equal(tidyTitle(t), t);
  assert.equal(tidyTitle(null), null);
});
