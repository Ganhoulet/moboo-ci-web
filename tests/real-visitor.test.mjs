// Vues réelles : node --test tests/real-visitor.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";

const ts = createRequire(import.meta.url)("typescript");
const src = ts.transpileModule(readFileSync(new URL("../lib/real-visitor.ts", import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText;
const { isRobot, knownRobot, viewsLabel } = await import(`data:text/javascript;base64,${Buffer.from(src).toString("base64")}`);

test("téléphones et ordinateurs comptés", () => {
  for (const ua of [
    "Mozilla/5.0 (Linux; Android 13; TECNO KI5k) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36",
    "Mozilla/5.0 (Linux; Android 12; itel A665L; wv) AppleWebKit/537.36 Version/4.0 Chrome/129 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0;]",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36",
    "Mozilla/5.0 (Linux; Android 10; CUBOT X30) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
    "Mozilla/5.0 (Linux; U; Android 11; fr-fr) AppleWebKit/537.36 Chrome/100 Mobile Safari/537.36 OPR/70 OperaMini",
  ]) assert.equal(isRobot(ua), false, ua);
});
test("robots, aperçus et scripts ignorés", () => {
  for (const ua of [
    "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)", "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    "WhatsApp/2.23.20.0 A", "Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/130.0.0.0 Safari/537.36", "curl/8.4.0", "", null,
    "Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)",
  ]) assert.equal(isRobot(ua), true, String(ua));
});
test("robots connus reconnus, scripts et téléphones non", () => {
  assert.equal(knownRobot("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"), "google");
  assert.equal(knownRobot("facebookexternalhit/1.1"), "facebook");
  for (const ua of ["curl/8.4.0", "python-requests/2.31", "Mozilla/5.0 (Linux; Android 13; TECNO KI5k) Chrome/130 Mobile Safari/537.36", null]) assert.equal(knownRobot(ua), null);
});
test("affichage : tout, visiteurs seulement ou rien, avec un minimum", () => {
  const c = { visitors: 60, all: 240 };
  assert.equal(viewsLabel(c, { viewsMode: "all", minViews: 50 }), "240 consultations, robots compris");
  assert.equal(viewsLabel(c, { viewsMode: "visitors", minViews: 50 }), "60 vues");
  assert.equal(viewsLabel(c, { viewsMode: "visitors", minViews: 61 }), null);
  assert.equal(viewsLabel(c, { viewsMode: "hidden", minViews: 1 }), null);
  assert.equal(viewsLabel(undefined, {}), null);
});
