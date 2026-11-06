import test from "node:test";
import assert from "node:assert/strict";
import { addHit, summarize } from "./usage.mjs";

test("usage counts views and panels, rejects junk, keeps 60 days", () => {
  let d = null;
  d = addHit(d, "/", "view", "2026-11-06"); d = addHit(d, "/", "view", "2026-11-06"); d = addHit(d, "/", "panel:p-sky", "2026-11-06");
  assert.equal(addHit(d, "/<script>", "view", "2026-11-06"), null);
  assert.equal(addHit(d, "/", "click:x", "2026-11-06"), null);
  assert.deepEqual(d.d["2026-11-06"]["/"], { view: 2, "panel:p-sky": 1 });
  const s = summarize(d, 30, Date.parse("2026-11-07T00:00:00Z"));
  assert.equal(s[0].views, 2); assert.equal(s[0].panels[0].share, 50);
  for (let i = 0; i < 70; i++) d = addHit(d, "/", "view", new Date(Date.parse("2026-01-01") + i * 864e5).toISOString().slice(0, 10));
  assert.equal(Object.keys(d.d).length, 60);
});
