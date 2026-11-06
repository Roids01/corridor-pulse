// Run with: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { briefFacts, briefRequest, parseBriefResponse, writeBrief, SYSTEM, weekFacts, computedDigest, writeDigest, SYSTEM_WEEK } from "./brief.mjs";

const NOW = Date.parse("2026-11-06T12:00:00Z");

test("facts cover changes, Chelsea, the world and the sea lanes", () => {
  const f = briefFacts({
    changes: [{ t: "2026-11-06T09:00:00Z", kind: "tide", sev: "crit", title: "High tide of 12.9 ft expected", detail: "minor flood stage" }, { t: "2026-11-01T00:00:00Z", kind: "x", sev: "info", title: "old" }],
    latest: { nws: ["Coastal Flood Advisory"], transit: { today: 2, severe: false }, aqi: 41 },
    world: { risk: [{ country: "Sudan", score: 90, d24: 5 }], hotspots: [{ name: "Kharkiv, Ukraine", n: 40 }], disasters: [{ level: "red", kind: "Tropical cyclone", country: "Philippines" }], outages: [], markets: { vix: { value: 22.1, ch1: 3.2 } } },
    shipping: { traffic: { suez: { status: "disrupted" }, hormuz: { status: "normal" } }, prices: { brent: { value: 79.1, ch30: 4.2 } } }
  }, NOW);
  assert.match(f, /High tide of 12\.9 ft expected/);
  assert.doesNotMatch(f, /old/);
  assert.match(f, /Coastal Flood Advisory/);
  assert.match(f, /Sudan 90 \(\+5 in 24h\)/);
  assert.match(f, /red Tropical cyclone in Philippines/);
  assert.match(f, /suez disrupted/);
  assert.doesNotMatch(f, /hormuz/);
});

test("the request asks for a grounded plain-text brief", () => {
  const r = briefRequest("facts", "claude-haiku-5-5");
  assert.equal(r.model, "claude-haiku-5-5");
  assert.match(SYSTEM, /Use only the facts given/);
  assert.match(r.messages[0].content, /facts/);
});

test("replies are cleaned, and errors are reported, not thrown", async () => {
  assert.equal(parseBriefResponse({ content: [{ type: "text", text: "# Brief\n**Chelsea** is calm." }] }), "Chelsea is calm.");
  assert.equal(parseBriefResponse({ content: [] }), null);
  assert.deepEqual(await writeBrief(async () => ({}), "f", {}), { error: "no ANTHROPIC_API_KEY" });
  const bad = await writeBrief(async () => ({ ok: false, status: 401, text: async () => "unauthorized" }), "f", { ANTHROPIC_API_KEY: "k" });
  assert.match(bad.error, /HTTP 401/);
  const good = await writeBrief(async (u, init) => { assert.equal(init.headers["x-api-key"], "k"); return { ok: true, status: 200, text: async () => JSON.stringify({ content: [{ type: "text", text: "All quiet." }] }) }; }, "f", { ANTHROPIC_API_KEY: "k" });
  assert.equal(good.text, "All quiet.");
});

test("the weekly digest works with or without an AI key", async () => {
  const f = weekFacts({ changes: [{ t: "2026-11-05T00:00:00Z", kind: "tide", sev: "crit", title: "Boston Harbor at 12.8 ft: minor coastal flooding" }, { t: "2026-11-04T00:00:00Z", kind: "weather", sev: "warn", title: "Wind Advisory" }, { t: "2026-10-01T00:00:00Z", kind: "x", sev: "crit", title: "old" }],
    daily: [{ d: "2026-10-30", brent: 74, vix: 18, risk: 70 }, { d: "2026-11-06", brent: 79, vix: 22, risk: 77 }] }, NOW);
  assert.match(f, /2 notable changes/);
  assert.match(f, /flood tides 1, weather alerts 1/);
  assert.match(f, /Brent \$ 74 to 79/);
  const c = computedDigest(f);
  assert.match(c, /^This week: 2 notable changes \(flood tides 1, weather alerts 1\)\./);
  assert.match(c, /Most serious: Boston Harbor at 12\.8 ft/);
  assert.match(SYSTEM_WEEK, /weekly digest/);
  const plain = await writeDigest(async () => { throw new Error("should not call"); }, f, {});
  assert.equal(plain.model, null);
  const ai = await writeDigest(async () => ({ ok: true, status: 200, text: async () => JSON.stringify({ content: [{ type: "text", text: "A calm week." }] }) }), f, { ANTHROPIC_API_KEY: "k" });
  assert.equal(ai.text, "A calm week.");
});
