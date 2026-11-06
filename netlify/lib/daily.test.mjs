// Run with: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { dailyRow, upsertDaily, todayKey } from "./daily.mjs";

test("a day's hourly rows roll up into one row with extras", () => {
  const h = [{ t: "2026-11-06T06:00:00Z", ta: 1, aqi: 40, cv: 0.5, kp: 2 }, { t: "2026-11-06T20:00:00Z", ta: 3, aqi: 55, cv: 0.7, kp: 4.3 }, { t: "2026-11-07T06:00:00Z", ta: 9 }];
  const r = dailyRow("2026-11-06", h, { brent: 79.123, vix: null });
  assert.deepEqual([r.n, r.ta, r.aqi, r.kp, r.cv, r.brent, "vix" in r], [2, 3, 55, 4.3, 0.6, 79.12, false]);
  assert.equal(todayKey("2026-11-07T03:00:00Z"), "2026-11-06");
});

test("rollups replace the same day and stay sorted", () => {
  let l = upsertDaily([], { d: "2026-11-06", n: 1 });
  l = upsertDaily(l, { d: "2026-11-05", n: 24 });
  l = upsertDaily(l, { d: "2026-11-06", n: 5 });
  assert.deepEqual(l.map((r) => r.d + ":" + r.n), ["2026-11-05:24", "2026-11-06:5"]);
});
