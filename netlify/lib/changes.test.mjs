// Run with: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { diffPulse, diffShipping, diffLocal, appendChanges, mergeChanges } from "./changes.mjs";

const T = "2026-11-06T12:00:00Z";

test("new weather alerts, MBTA disruptions and air quality show up", () => {
  const prev = { t: T, nws: ["Wind Advisory"], transit: { severe: false }, aqi: 60, quakes: { max: 5 }, kp: 3, conflict: { ratio: 1 } };
  const next = { t: T, nws: ["Coastal Flood Warning"], transit: { severe: true }, aqi: 120, quakes: { max: 6.4 }, kp: 5.3, conflict: { ratio: 1.7 } };
  const c = diffPulse(prev, next);
  const titles = c.map((e) => e.title).join(" | ");
  assert.match(titles, /Coastal Flood Warning/);
  assert.match(titles, /Wind Advisory ended/);
  assert.match(titles, /MBTA suspension/);
  assert.match(titles, /AQI 120/);
  assert.match(titles, /6\.4/);
  assert.match(titles, /Kp 5\.3/);
  assert.equal(c.find((e) => /Flood/.test(e.title)).sim, "flood");
  assert.deepEqual(diffPulse(null, next), []);
  assert.deepEqual(diffPulse(next, next), []);
});

test("chokepoint, oil, incident, storm and Panama changes show up", () => {
  const prev = { t: T, traffic: { suez: { status: "reduced" } }, prices: { brent: { ch30: 4, value: 70 } }, asam: [{ ref: "a" }], storms: [], gatun: { status: "normal", ft: 84 } };
  const next = { t: T, traffic: { suez: { status: "disrupted", last7: 30, vsBase: 0.42 } }, prices: { brent: { ch30: 12, value: 80 } }, asam: [{ ref: "b", kind: "Hijacking", victim: "Tanker", lat: 12, lon: 44 }, { ref: "a" }], storms: [{ name: "Kirk", wind: 85, src: "NHC" }], gatun: { status: "watch", ft: 81.8 } };
  const c = diffShipping(prev, next);
  assert.equal(c.length, 5);
  assert.equal(c.find((e) => e.kind === "energy").sim, "energy:0.12");
  assert.match(c.find((e) => e.kind === "shipping").title, /Suez Canal: traffic down sharply/);
});

test("flood tides and rising rivers show up", () => {
  const prev = { t: T, tide: { ft: 9, flood: null, nextHigh: { t: 1, ft: 11 }, nextHighFlood: null }, rivers: [{ id: "1", name: "MYSTIC RIVER AT X", stage: 2 }] };
  const next = { t: T, tide: { ft: 12.8, flood: "minor", nextHigh: { t: Date.parse("2026-11-06T23:00:00Z"), ft: 13.4 }, nextHighFlood: "minor" }, rivers: [{ id: "1", name: "MYSTIC RIVER AT X", stage: 3.4 }] };
  const c = diffLocal(prev, next);
  assert.equal(c.length, 3);
  assert.ok(c.every((e) => e.kind === "tide" ? e.sim === "flood" : true));
  assert.match(c[2].title, /Rivers rising: MYSTIC RIVER/);
});

test("the change log keeps a week and merges newest first", () => {
  const old = [{ t: "2026-10-01T00:00:00Z", title: "old" }, { t: "2026-11-05T00:00:00Z", title: "keep" }];
  const l = appendChanges(old, [{ t: T, title: "new" }], Date.parse(T));
  assert.deepEqual(l.map((e) => e.title), ["new", "keep"]);
  const m = mergeChanges([{ t: "2026-11-06T01:00:00Z", title: "a" }], null, [{ t: "2026-11-06T03:00:00Z", title: "b" }]);
  assert.deepEqual(m.map((e) => e.title), ["b", "a"]);
});
