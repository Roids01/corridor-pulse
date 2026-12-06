import test from "node:test";
import assert from "node:assert/strict";
import { addRun, recent, EXPECT } from "./health.mjs";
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
  const runs = { latest: ago(50), "ais-status": ago(14), local: ago(75), home: ago(5), world: ago(10), shipping: ago(70), civic: ago(100), countries: ago(600), "civic-summarize": ago(30) };
  const a = staleCollectors(runs, {}, now);
  assert.deepEqual(a.alerts.map((x) => x.key), ["local"]);
  assert.equal(staleCollectors(runs, a.state, now).alerts.length, 0);
  const b = staleCollectors({ ...runs, local: ago(3) }, a.state, now); assert.deepEqual(b.back, ["local"]);
});

test("daily, weekly and monthly jobs alert on their first failure, once, and again when they recover", () => {
  const t1 = "2026-12-06T11:47:00Z", t2 = "2026-12-07T11:47:00Z", t3 = "2026-12-08T11:47:00Z";
  const a = addRun(null, t1, ["brief: truncated"], Date.parse(t1), { immediate: true });
  assert.equal(a.alerts.length, 1); assert.equal(a.alerts[0].name, "brief");
  const b = addRun(a.doc, t2, ["brief: HTTP 529"], Date.parse(t2), { immediate: true });
  assert.equal(b.alerts.length, 0, "no second alert while it stays down");
  const c = addRun(b.doc, t3, [], Date.parse(t3), { immediate: true });
  assert.deepEqual(c.back, ["brief"]);
  // without immediate, one failure is not enough
  assert.equal(addRun(null, t1, ["brief: truncated"]).alerts.length, 0);
});

test("the watchdog also expects the hourly civic summarizer", () => {
  assert.equal(EXPECT["civic-summarize"], 60);
});

test("watchdog: a collector with no runs yet gets a grace period instead of an alert right after deploy", () => {
  const now = Date.parse("2026-11-06T12:00:00Z"), ago = (m) => new Date(now - m * 6e4).toISOString();
  const fresh = (t) => Object.fromEntries(["latest", "ais-status", "local", "home", "world", "shipping", "civic", "countries"].map((k) => [k, new Date(t - 5 * 6e4).toISOString()]));
  const runs = fresh(now), later = now + 3 * 36e5 + 6e4;
  const a = staleCollectors(runs, {}, now);
  assert.deepEqual(a.alerts, [], "civic-summarize has no record yet, but it was only just noticed");
  const b = staleCollectors(fresh(later), a.state, later);
  assert.deepEqual(b.alerts.map((x) => x.key), ["civic-summarize"], "still nothing three hours later: alert");
  const c = staleCollectors({ ...fresh(now + 4 * 36e5), "civic-summarize": new Date(now + 4 * 36e5).toISOString() }, b.state, now + 4 * 36e5);
  assert.deepEqual(c.back, ["civic-summarize"]); assert.equal(c.state._seen, undefined);
});
