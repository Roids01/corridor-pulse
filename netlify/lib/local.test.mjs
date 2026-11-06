// Run with: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { parseTide, parseBikes, parsePlanes, parseGauges, parseCounts, parse311Recent, collectLocal, floodLevel, pmToAqi, parsePurple } from "./local.mjs";

test("tide reads the latest level, trend and the next flood-stage high", () => {
  const now = Date.parse("2026-11-06T12:00:00Z");
  const obs = { data: Array.from({ length: 20 }, (_, i) => ({ t: `2026-11-06 ${String(10 + Math.floor(i / 10)).padStart(2, "0")}:${String((i % 10) * 6).padStart(2, "0")}`, v: String(8 + i * 0.1) })) };
  const pred = { predictions: [{ t: "2026-11-06 09:00", v: "11.0", type: "H" }, { t: "2026-11-06 15:10", v: "1.2", type: "L" }, { t: "2026-11-06 21:20", v: "13.1", type: "H" }] };
  const t = parseTide(obs, pred, now);
  assert.equal(t.ft, 9.9);
  assert.equal(t.trend, "rising");
  assert.equal(t.flood, null);
  assert.equal(t.nextHigh.ft, 13.1);
  assert.equal(t.nextHighFlood, "minor");
  assert.equal(floodLevel(15.2), "major");
  assert.equal(parseTide({}, {}), null);
});

test("Bluebikes keeps stations near the corridor with their bikes and docks", () => {
  const info = { data: { stations: [{ station_id: "1", name: "Chelsea Square", lat: 42.3925, lon: -71.0335, capacity: 15 }, { station_id: "2", name: "Far away", lat: 42.45, lon: -71.2 }] } };
  const status = { data: { stations: [{ station_id: "1", num_bikes_available: 4, num_ebikes_available: 1, num_docks_available: 11, is_renting: 1 }] } };
  const b = parseBikes(info, status);
  assert.equal(b.stations.length, 1);
  assert.equal(b.stations[0].near, "chelsea");
  assert.equal(b.byArea.chelsea.bikes, 4);
  assert.equal(parseBikes({}, {}), null);
});

test("planes convert to feet and knots", () => {
  const p = parsePlanes({ time: 1793939600, states: [["a1", "JBU123 ", "US", 0, 0, -71.0, 42.36, 900, false, 120, 270], ["a2", "", "US", 0, 0, -71.01, 42.37, null, true, 5, 0], ["x", "", "", 0, 0, null, null]] });
  assert.equal(p.planes.length, 2);
  assert.equal(p.planes[0].cs, "JBU123");
  assert.equal(p.planes[0].alt, 2953);
  assert.equal(p.airborne, 1);
});

test("USGS gauges group stage and flow by site", () => {
  const ts = (code, val) => ({ sourceInfo: { siteName: "MYSTIC RIVER AT X", siteCode: [{ value: "011" }], geoLocation: { geogLocation: { latitude: 42.4, longitude: -71.1 } } }, variable: { variableCode: [{ value: code }] }, values: [{ value: [{ value: val, dateTime: "2026-11-06T07:00:00-05:00" }] }] });
  const g = parseGauges({ value: { timeSeries: [ts("00065", "3.2"), ts("00060", "45"), ts("00060", "-999999")] } });
  assert.equal(g.length, 1);
  assert.equal(g[0].stage, 3.2);
  assert.equal(g[0].flow, 45);
});

test("311 counts and recent requests parse", () => {
  assert.deepEqual(parseCounts({ features: [{ attributes: { Neighborhood: "East Boston", n: 40 } }, { attributes: { Neighborhood: "Back Bay", n: 60 } }] }, "Neighborhood").map((x) => x.k), ["Back Bay", "East Boston"]);
  const r = parse311Recent({ features: [{ attributes: { CreatedDate: 1793900000000, SRType: "Pothole", Neighborhood: "East Boston", Latitude: "42.37", Longitude: "-71.03" } }] });
  assert.equal(r[0].type, "Pothole");
  assert.equal(r[0].lat, 42.37);
});

test("collectLocal survives every source failing and keeps old values", async () => {
  const bad = async () => ({ ok: false, status: 503, text: async () => "" });
  const prev = { tide: { ft: 5 }, b311: { byHood: [] }, b311At: new Date().toISOString() };
  const s = await collectLocal(bad, prev, {});
  assert.equal(s.tide.ft, 5);
  assert.ok(s.b311);
  assert.ok(s.errors.length >= 4);
});

test("PurpleAir PM2.5 turns into the EPA index", () => {
  assert.equal(pmToAqi(0), 0);
  assert.equal(pmToAqi(9), 50);
  assert.equal(pmToAqi(35.4), 100);
  assert.equal(pmToAqi(12), 56); // 2024 EPA breakpoints
  assert.equal(pmToAqi(null), null);
  const p = parsePurple({ fields: ["sensor_index", "name", "latitude", "longitude", "pm2.5_10minute"], data: [[1, "Bellingham Sq", 42.39, -71.03, 6.2], [2, "Route 1", 42.40, -71.04, 21.5], [3, "bad", null, null, 4]] });
  assert.equal(p.n, 2);
  assert.equal(p.worst, "Route 1");
  assert.equal(p.max, pmToAqi(21.5));
});

import { parseAdsbPlanes } from "./local.mjs";
test("adsb.lol planes around Logan parse as a fallback", () => {
  const p = parseAdsbPlanes({ now: 1793990000000, ac: [{ hex: "a1", flight: "JBU123 ", lat: 42.4, lon: -71.0, alt_baro: 3500, gs: 180, track: 90 }, { hex: "a2", lat: 42.36, lon: -71.01, alt_baro: "ground" }, { hex: "a3" }] });
  assert.equal(p.planes.length, 2); assert.equal(p.airborne, 1); assert.equal(p.ground, 1); assert.equal(p.planes[0].cs, "JBU123"); assert.equal(p.src, "adsb.lol");
});
