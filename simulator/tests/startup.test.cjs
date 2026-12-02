// A new economy settles in before the clock starts (warm() in src/ui.js). From Oct 30 to Nov 11, 2026 the warm-up
// loop sat at the end of a comment line and never ran, so every game started cold: no dividends, interest or rent
// income in the first month, a jump in output, and "Who's better off since the start" showing owners up ~160%.
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs"), path = require("node:path");
const { S, PLACES } = require("./helpers.cjs");

test("the warm-up loop in warm() is code, not part of a comment", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "src", "ui.js"), "utf8");
  const start = src.indexOf("function warm(");
  assert.ok(start >= 0, "warm() is in ui.js");
  const body = src.slice(start, src.indexOf("\nfunction ", start + 10));
  const code = body.split("\n").map((l) => l.replace(/\/\/.*$/, "")).join("\n");
  // warm() runs the whole warm-up at once; resetAsync() runs the same months a few at a time. Both must really step, and warmStart() must ask for warmN months
  assert.match(code, /for\s*\(\s*;\s*W\.i\s*<\s*W\.n\s*;\s*W\.i\+\+\s*\)\s*step\(W\.M,\s*W\.P\)/, "warm() steps the economy W.n times");
  const ws = src.slice(src.indexOf("function warmStart("), src.indexOf("\nfunction ", src.indexOf("function warmStart(") + 10)).split("\n").map((l) => l.replace(/\/\/.*$/, "")).join("\n");
  assert.match(ws, /return\s*\{[^}]*\bn:\s*warmN\b/, "warmStart() asks for warmN months");
  const ra = src.slice(src.indexOf("function resetAsync("), src.indexOf("\nfunction ", src.indexOf("function resetAsync(") + 10)).split("\n").map((l) => l.replace(/\/\/.*$/, "")).join("\n");
  assert.match(ra, /step\(W\.M,\s*W\.P\);\s*W\.i\+\+/, "resetAsync() steps the economy too");
});

test("after a warm-up, two and a half years change owners' and renters' real money left by a believable amount", () => {
  const P = Object.assign({}, S.DEFAULTS);
  const M = S.newModel(Object.assign({ seed: 1 }, PLACES.corridor()));
  for (let i = 0; i < 36; i++) S.step(M, P);
  S.step(M, P);
  const v = (h) => (h.inc || 0) / (M.cpi || 1), snap = new Map(M.hh.map((h) => [h.uid, { v: v(h), renter: !!h.renter }]));
  for (let t = 0; t < 28; t++) S.step(M, P);
  for (const renter of [false, true]) {
    let a = 0, b = 0;
    for (const h of M.hh) { const o = snap.get(h.uid); if (!o || o.renter !== renter) continue; a += o.v; b += v(h); }
    const ch = b / a - 1;
    assert.ok(Math.abs(ch) < 0.6, `${renter ? "renters" : "owners"} changed ${(ch * 100).toFixed(0)}% in 28 months`);
  }
});
