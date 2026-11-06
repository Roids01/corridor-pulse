// Run with: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { riskScores, riskHistory, withTrend, canonical, hotspotCountry } from "./risk.mjs";
import { diffWorld } from "./changes.mjs";

const W = {
  hotspots: [{ name: "Khartoum, Al Khartum, Sudan", n: 400 }, { name: "El Fasher, Sudan", n: 200 }, { name: "Gaza, Israel (general), Israel", n: 580 }, { name: "Paris, France", n: 20 }],
  advisories: [{ country: "Sudan", level: 4 }, { country: "Israel, the West Bank and Gaza", level: 3 }, { country: "France", level: 2 }],
  outages: [{ name: "Sudan", score: 15000 }, { name: "Iran", score: 2000 }],
  disasters: [{ country: "Sudan", level: "orange" }, { country: "Japan, Philippines", level: "red" }, { country: "Chile", level: "green" }]
};

test("names from different sources line up", () => {
  assert.equal(canonical("Burma (Myanmar)"), "Myanmar");
  assert.equal(hotspotCountry("Goma, Nord-Kivu, Democratic Republic of the Congo"), "DR Congo");
  assert.equal(canonical("Israel, the West Bank and Gaza"), canonical("Israel"));
});

test("scores combine conflict, advisory, outage and disaster", () => {
  const r = riskScores(W);
  const sd = r.find((c) => c.country === "Sudan");
  assert.equal(sd.conflict, 40);
  assert.equal(sd.score, 40 + 25 + 15 + 10);
  assert.deepEqual(sd.signals, ["conflict", "advisory", "outage", "disaster"]);
  assert.equal(r[0].country, "Sudan");
  assert.equal(r.find((c) => c.country === "Philippines").disaster, 20);
  assert.equal(r.find((c) => c.country === "Israel and Palestine").advisory, 12);
  assert.ok(!r.some((c) => c.country === "Chile"));
});

test("24-hour change uses the row closest to a day ago", () => {
  const t0 = "2026-11-05T15:00:00Z", t1 = "2026-11-06T15:00:00Z";
  let h = riskHistory([], t0, [{ country: "Sudan", score: 60 }]);
  h = riskHistory(h, t1, [{ country: "Sudan", score: 90 }]);
  const r = withTrend([{ country: "Sudan", score: 90 }, { country: "Haiti", score: 30 }], h, t1);
  assert.equal(r[0].d24, 30);
  assert.equal(r[1].d24, 30);
  assert.equal(withTrend([{ country: "X", score: 5 }], [{ t: t1, s: {} }], t1)[0].d24, null);
});

test("a new convergence becomes a critical change", () => {
  const prev = { t: "x", risk: [{ country: "Sudan", signals: ["conflict", "advisory"] }] };
  const next = { t: "2026-11-06T15:00:00Z", risk: [{ country: "Sudan", score: 90, signals: ["conflict", "advisory", "outage"] }] };
  const c = diffWorld(prev, next);
  assert.equal(c.length, 1);
  assert.equal(c[0].sev, "crit");
  assert.match(c[0].title, /Sudan: 3 warning signs at once/);
  assert.deepEqual(diffWorld(next, next), []);
});
