import test from "node:test";
import assert from "node:assert/strict";
import { commandOf, answer } from "./telegram.mjs";
import { buildNow, weatherWord } from "./now.mjs";
import { sendAlerts } from "./notify.mjs";

test("commands and plain questions map to answers", () => {
  assert.equal(commandOf("/brief"), "brief");
  assert.equal(commandOf("is the Blue Line OK"), "commute");
  assert.equal(commandOf("/tide@CorridorBot"), "tide");
  assert.equal(commandOf("lng"), "ships");
  assert.equal(commandOf("hello"), "help");
});
const D = {
  home: { commute: { work: { min: 52, legs: [{ arr: Date.parse("2026-11-06T14:00:00Z") }] }, usualWork: 45, home: { min: 50 } }, grid: { total: 12000, mix: [{ k: "gas", pct: 54 }, { k: "nuclear", pct: 27.5 }], cleanPct: 39, oilPct: 6.7 },
    garden: { tonight: 31, tonightLevel: "frost", soil: 47, nextFrost: { d: "2026-11-07", lo: 31 }, season: { since: "2026-04-01", gdd: 2900 }, now: { f: 44, sky: "Cloudy", wind: 9, feels: 40, code: 61, day: true, rain: 0.02 }, days: [{}, { hi: 49, lo: 31 }], sunrise: "2026-11-06T06:28", sunset: "2026-11-06T16:30" },
    winter: { places: { chelsea: { name: "Chelsea", active: true, snow: [{ text: "Parking ban in effect" }] } }, alerts: [] } },
  local: { tide: { ft: 9.1, trend: "rising", nextHigh: { ft: 12.7, t: "2026-11-07T07:45:00Z" }, nextHighFlood: "minor" } },
  latest: { transit: { today: 2, severe: false }, nws: ["Frost Advisory"], aqi: 42 },
  harbor: { n: 3, tankers: 1, ships: [{ m: "1", n: "GAS SPIRIT", kind: "Tanker", k: "tanker", zone: "mystic", d: "EVERETT" }] },
  world: { risk: [{ country: "Sudan", score: 77 }], hotspots: [{ name: "Kharkiv, Ukraine" }] },
  changes: [{ title: "Frost tonight", detail: "Cover plants", t: "2026-11-06T17:00:00Z" }]
};
test("answers read the saved snapshots", () => {
  assert.match(answer("commute", D), /52 min \(usual 45\)/);
  assert.match(answer("tide", D), /minor flood stage/);
  assert.match(answer("ships", D), /GAS SPIRIT — Tanker, Mystic River, to EVERETT/);
  assert.match(answer("grid", D), /gas 54%/);
  assert.match(answer("snow", D), /Chelsea: parking ban/);
  assert.match(answer("garden", D), /frost/);
  assert.match(answer("weather", D), /Frost Advisory/);
  assert.match(answer("brief", {}), /No brief/);
  assert.match(answer("help", {}), /Ask me/);
});
test("/api/now gives games a plain summary", () => {
  const n = buildNow({ ...D, shipping: { prices: { brent: { value: 78.776 }, heat: { value: 2.63 } } } }, Date.parse("2026-11-06T17:00:00Z"));
  assert.equal(n.clock.season, "fall"); assert.equal(n.clock.hour, 12);
  assert.equal(n.weather.word, "rain"); assert.equal(n.snowEmergency, true); assert.equal(n.harbor.lngInMystic, true);
  assert.equal(n.prices.brent, 78.78); assert.equal(n.tide.ft, 9.1);
  assert.equal(weatherWord(73), "snow"); assert.equal(weatherWord(61, 30), "ice"); assert.equal(weatherWord(0), "clear");
});
test("alerts go to Telegram too when the bot is set up", async () => {
  const calls = [];
  const f = async (url) => { calls.push(url); return { ok: true }; };
  await sendAlerts(f, [{ kind: "snow", sev: "crit", title: "Snow emergency in Chelsea" }], { TELEGRAM_BOT_TOKEN: "x", TELEGRAM_CHAT_ID: "1" });
  assert.equal(calls.length, 1); assert.match(calls[0], /api.telegram.org/);
});
