import test from "node:test";
import assert from "node:assert/strict";
import { addRun, recent } from "./health.mjs";
test("health: runs are kept, a source failing three runs in a row alerts once, and coming back is noticed", () => {
  const T = Date.parse("2026-11-06T00:00:00Z"); let doc = null, alerts = [], back = [];
  for (let h = 0; h <= 13; h++) { const r = addRun(doc, new Date(T + h * 36e5).toISOString(), ["gdelt articles: timeout", "opensky: HTTP 429"].slice(0, h < 2 ? 2 : 1)); doc = r.doc; alerts.push(...r.alerts); back.push(...r.back); }
  assert.equal(alerts.length, 1); assert.equal(alerts[0].name, "gdelt articles");
  const r = addRun(doc, new Date(T + 14 * 36e5).toISOString(), []); assert.deepEqual(r.back, ["gdelt articles"]);
  assert.equal(recent(r.doc, T + 14 * 36e5).length, 15);
  assert.equal(Object.keys(r.doc.down).length, 0);
});

import { staleCollectors } from "./health.mjs";
test("health: a quick collector failing 3 runs in a row waits for 2 hours before alerting", () => {
  const T = Date.parse("2026-11-06T00:00:00Z"); let doc = null, n = 0;
  for (let i = 0; i < 14; i++) { const r = addRun(doc, new Date(T + i * 6e5).toISOString(), ["mbta: timeout"]); doc = r.doc; n += r.alerts.length; if (i === 5) assert.equal(n, 0); }
  assert.equal(n, 1); // 110 minutes in: not yet; 120: one alert, then no more
});
test("watchdog: a collector that stops running alerts once, and again when it's back", () => {
  const now = Date.parse("2026-11-06T12:00:00Z"), ago = (m) => new Date(now - m * 6e4).toISOString();
  const runs = { latest: ago(50), "ais-status": ago(14), local: ago(75), home: ago(5), world: ago(10), shipping: ago(70), civic: ago(100), countries: ago(600) };
  const a = staleCollectors(runs, {}, now);
  assert.deepEqual(a.alerts.map((x) => x.key), ["local"]);
  assert.equal(staleCollectors(runs, a.state, now).alerts.length, 0);
  const b = staleCollectors({ ...runs, local: ago(3) }, a.state, now); assert.deepEqual(b.back, ["local"]);
});
