import test from "node:test";
import assert from "node:assert/strict";
import { addRun, recent } from "./health.mjs";
test("health: runs are kept, a source down 12 hours alerts once, and coming back is noticed", () => {
  const T = Date.parse("2026-11-06T00:00:00Z"); let doc = null, alerts = [], back = [];
  for (let h = 0; h <= 13; h++) { const r = addRun(doc, new Date(T + h * 36e5).toISOString(), ["gdelt articles: timeout", "opensky: HTTP 429"].slice(0, h < 2 ? 2 : 1)); doc = r.doc; alerts.push(...r.alerts); back.push(...r.back); }
  assert.equal(alerts.length, 1); assert.equal(alerts[0].name, "gdelt articles");
  const r = addRun(doc, new Date(T + 14 * 36e5).toISOString(), []); assert.deepEqual(r.back, ["gdelt articles"]);
  assert.equal(recent(r.doc, T + 14 * 36e5).length, 15);
  assert.equal(Object.keys(r.doc.down).length, 0);
});
