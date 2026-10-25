// Run with: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { parseBLS, parseFredCSV, collectEcon, summarizeAlerts, parseKp } from "./core.mjs";

const bls = (rows) => ({ status: "REQUEST_SUCCEEDED", Results: { series: [{ seriesID: "x", data: rows }] } });

test("parseBLS reads the latest month and the change over a year", () => {
  const u = parseBLS(bls([{ year: "2026", period: "M08", periodName: "August", value: "4.1" }, { year: "2026", period: "M07", periodName: "July", value: "4.0" }]));
  assert.deepEqual(u, { year: 2026, month: 8, label: "August 2026", value: 4.1 });
  const c = parseBLS(bls([{ year: "2026", period: "M07", periodName: "July", value: "352.1" }, { year: "2025", period: "M07", periodName: "July", value: "341.2" }]), true);
  assert.ok(Math.abs(c.change - 3.19) < 0.01);
  assert.equal(parseBLS({}), null);
  assert.equal(parseBLS(bls([{ year: "2026", period: "M13", periodName: "Annual", value: "4" }])), null);
});

test("collectEcon survives a failed source", async () => {
  const bad = async () => ({ ok: false, status: 503, text: async () => "" });
  const e = await collectEcon(bad);
  assert.equal(e.unemp, null);
  assert.equal(e.errors.length, 5);
  assert.equal(e.mort, null);
});

test("alerts are split into today and long-term, and severe ones are flagged", () => {
  const s = summarizeAlerts({ data: [
    { attributes: { effect: "SHUTTLE", severity: 7, lifecycle: "NEW" } },
    { attributes: { effect: "ELEVATOR_CLOSURE", lifecycle: "NEW" } },
    { attributes: { effect: "DELAY", lifecycle: "ONGOING" } }] });
  assert.deepEqual(s, { today: 1, longTerm: 1, severe: true });
});

test("parseKp reads either table layout", () => {
  assert.equal(parseKp([["time_tag", "Kp"], ["2026-10-25", "3.33"]]), 3.33);
  assert.equal(parseKp([{ Kp: 2 }]), 2);
  assert.equal(parseKp([]), null);
});

test("parseFredCSV reads the latest observation", () => {
  const m = parseFredCSV("observation_date,MORTGAGE30US\n2026-10-15,7.40\n2026-10-22,7.32\n", true);
  assert.deepEqual(m, { date: "2026-10-22", value: 7.32, label: "week of October 22, 2026" });
  assert.equal(parseFredCSV("observation_date,FEDFUNDS\n2026-09-01,3.88").label, "September 2026");
  assert.equal(parseFredCSV("observation_date,FEDFUNDS\n2026-09-01,."), null);
  assert.equal(parseFredCSV(""), null);
});
