import test from "node:test";
import assert from "node:assert/strict";
import { planTrip, usualFor, predTimes, parseFuelMix, parseGarden, gdd, frostLevel, scanNotices, parseWorkZones, parseWinterAlerts, collectHome, appendCommute, nyParts, isoneBody, parseEiaDemand } from "./home.mjs";
import { diffHome } from "./changes.mjs";

const T0 = Date.parse("2026-11-06T13:00:00Z"); // 8:00 a.m. in Boston, a Friday
const m = (min) => T0 + min * 6e4;

test("planTrip catches the first bus after the walk and the first train after the transfer", () => {
  const legs = [
    { route: "111", dep: new Map([["a", m(3)], ["b", m(9)], ["c", m(20)]]), arr: new Map([["a", m(20)], ["b", m(26)], ["c", m(37)]]) },
    { route: "Green-E", dep: new Map([["x", m(28)], ["y", m(31)], ["z", m(40)]]), arr: new Map([["x", m(52)], ["y", m(55)], ["z", m(64)]]) }
  ];
  const p = planTrip(legs, T0);
  assert.equal(p.legs[0].dep, m(9)); // 3 min bus is gone during the 5-minute walk
  assert.equal(p.legs[1].dep, m(31)); // 26 + 4 transfer = 30
  assert.equal(p.min, 55);
  assert.equal(planTrip([{ route: "111", dep: new Map(), arr: new Map() }], T0), null);
});

test("predTimes reads departures and arrivals by trip", () => {
  const j = { data: [{ attributes: { departure_time: "2026-11-06T08:09:00-05:00", arrival_time: null }, relationships: { trip: { data: { id: "t1" } } } }, { attributes: {}, relationships: { trip: { data: { id: "t2" } } } }] };
  const d = predTimes(j, "dep");
  assert.equal(d.get("t1"), m(9)); assert.equal(d.has("t2"), false);
});

test("usualFor uses the same kind of day within half an hour, not today", () => {
  const hist = [];
  for (let d = 1; d <= 7; d++) hist.push({ t: new Date(T0 - d * 864e5 + 10 * 6e4).toISOString(), w: 40 + d });
  hist.push({ t: new Date(T0 - 30 * 6e4).toISOString(), w: 99 }); // earlier today: ignored
  const u = usualFor(hist, "w", T0);
  // previous 7 days from Friday: Thu, Wed, Tue, Mon (weekdays), Sun, Sat (weekend), Fri
  assert.equal(u, 43); // median of 41,42,43,44,47 (weekdays d=1..4,7)
  assert.equal(usualFor(hist.slice(0, 2), "w", T0), null);
  assert.equal(nyParts(T0).min, 8 * 60);
  assert.equal(appendCommute([{ t: new Date(T0 - 40 * 864e5).toISOString(), w: 1 }], { t: new Date(T0).toISOString(), w: 2 }).length, 1);
});

test("parseFuelMix takes the latest row and works out shares", () => {
  const j = [{ data: [
    { BeginDate: "2026-11-06T07:00:00.000-05:00", NaturalGas: 6000, Nuclear: 3300, Hydro: 900, Wind: 300, Solar: 0, Oil: 0, Renewables: 999 },
    { BeginDate: "2026-11-06T07:05:00.000-05:00", NaturalGas: 6500, Nuclear: 3300, Hydro: 800, Wind: 400, Solar: 200, Oil: 800, Other: -20 }
  ] }];
  const g = parseFuelMix(j);
  assert.equal(g.total, 12000);
  assert.equal(g.mix[0].k, "gas");
  assert.equal(g.oilPct, 6.7);
  assert.equal(g.cleanPct, 39);
  assert.equal(parseFuelMix([{ data: [] }]), null);
  assert.ok(isoneBody(T0).includes("_nstmp_requestType=genfuelmix"));
  assert.ok(isoneBody(T0).includes("11%2F06%2F2026"));
});

test("parseEiaDemand reads the latest hour", () => {
  const rows = Array.from({ length: 30 }, (_, i) => ({ period: "2026-11-06T" + String(i % 24).padStart(2, "0"), value: 12000 + i * 10 }));
  const d = parseEiaDemand({ response: { data: rows } });
  assert.ok(d.mw > 12000);
});

test("garden: tonight's low, frost level, next frost and season growing degree days", () => {
  const base = "2026-11-06T";
  const hours = Array.from({ length: 30 }, (_, i) => { const d = new Date(Date.parse(base + "00:00Z") + i * 36e5); return d.toISOString().slice(0, 16); });
  const fc = { utc_offset_seconds: -18000, current: { temperature_2m: 44.4, weather_code: 3, wind_speed_10m: 9, is_day: 1 },
    hourly: { time: hours, temperature_2m: hours.map((_, i) => (i === 25 ? 31 : 40)), soil_temperature_6cm: hours.map(() => 47.2), soil_moisture_3_to_9cm: hours.map(() => 0.3) },
    daily: { time: ["2026-11-06", "2026-11-07", "2026-11-08"], temperature_2m_min: [38, 31, 35], temperature_2m_max: [52, 49, 50], precipitation_sum: [0, 0.2, 0], snowfall_sum: [0, 0, 0], sunrise: ["2026-11-06T06:28"], sunset: ["2026-11-06T16:30"] } };
  const arch = { daily: { time: ["2026-04-01", "2026-07-01"], temperature_2m_max: [60, 90], temperature_2m_min: [40, 70], precipitation_sum: [0.1, 1.0] } };
  const g = parseGarden(fc, arch, T0);
  assert.equal(g.tonight, 31); assert.equal(g.tonightLevel, "frost");
  assert.equal(g.nextFrost.d, "2026-11-07");
  assert.equal(g.season.gdd, Math.round(gdd(60, 40) + gdd(90, 70)));
  assert.equal(g.now.f, 44); assert.equal(g.now.sky, "Cloudy");
  assert.equal(frostLevel(27), "hard freeze"); assert.equal(frostLevel(35), "frost possible"); assert.equal(frostLevel(40), null);
});

test("scanNotices finds snow and street lines, keeps first-seen times and expires old ones", () => {
  const txt = "City News\nSnow Emergency Declared: Parking Ban in Effect Starting 6 PM\nWater main work: Broadway closed to traffic between 3rd and 4th\nCouncil meeting recap";
  const a = scanNotices(txt, {}, T0);
  assert.equal(a.active, true); assert.equal(a.snow.length, 1); assert.equal(a.street.length, 1);
  const b = scanNotices("Snow Parking Ban Lifted, Trash Collection Delayed by 1 Day\n" + txt, a.seen, T0 + 36e5);
  assert.equal(b.active, false);
  const c = scanNotices(txt, a.seen, T0 + 5 * 864e5);
  assert.equal(c.snow.length, 0);
});

test("parseWorkZones keeps corridor streets and finds columns by name", () => {
  const z = parseWorkZones([{ Street: "Huntington Ave", Description: "Water main", Start_Date: "2026-11-01T00:00", End_Date: "2026-12-01" }, { Street: "Dorchester Ave", Description: "Paving" }]);
  assert.equal(z.length, 1); assert.equal(z[0].from, "2026-11-01");
  const w = parseWinterAlerts({ features: [{ properties: { event: "Winter Storm Watch", headline: "x" } }, { properties: { event: "Coastal Flood Advisory" } }] });
  assert.equal(w.length, 1);
});

test("diffHome: frost, snow emergency, oil on the grid, long commute", () => {
  const prev = { t: "2026-11-06T12:00:00Z", garden: { tonightLevel: null }, winter: { places: { chelsea: { name: "Chelsea", active: false, snow: [] } } }, grid: { oilPct: 1 }, commute: { work: { min: 50 }, usualWork: 45 } };
  const next = { t: "2026-11-06T13:00:00Z", garden: { tonightLevel: "frost", tonight: 31 }, winter: { places: { chelsea: { name: "Chelsea", active: true, snow: [{ text: "Parking ban" }] } } }, grid: { oilPct: 7 }, commute: { work: { min: 62 }, usualWork: 45 } };
  const k = diffHome(prev, next).map((e) => e.kind).sort();
  assert.deepEqual(k, ["garden", "grid", "snow", "transit"]);
});

test("collectHome works through a fake fetch and keeps going when a source fails", async () => {
  const pr = (stopTimes) => ({ data: Object.entries(stopTimes).map(([trip, t]) => ({ attributes: { arrival_time: new Date(t).toISOString(), departure_time: new Date(t).toISOString() }, relationships: { trip: { data: { id: trip } } } })) });
  const stops = { "111:1": [{ id: "B1", name: "Bellingham Sq", lat: 42.36, lon: -71.05 }, { id: "H1", name: "Haymarket Station", lat: 42.36, lon: -71.05 }], "Green-E:0": [{ id: "place-haecl", name: "Haymarket", lat: 42.36, lon: -71.05 }, { id: "place-brmnl", name: "Brigham Circle", lat: 42.36, lon: -71.05 }], "Green-E:1": [{ id: "place-brmnl", name: "Brigham Circle", lat: 42.36, lon: -71.05 }, { id: "place-haecl", name: "Haymarket", lat: 42.36, lon: -71.05 }], "111:0": [{ id: "H0", name: "Haymarket Station", lat: 42.36, lon: -71.05 }, { id: "B0", name: "Bellingham Sq", lat: 42.36, lon: -71.05 }] };
  const P = { "111:1:B1": { a: m(8) }, "111:1:H1": { a: m(25) }, "Green-E:0:place-haecl": { x: m(31) }, "Green-E:0:place-brmnl": { x: m(55) }, "Green-E:1:place-brmnl": { y: m(10) }, "Green-E:1:place-haecl": { y: m(34) }, "111:0:H0": { b: m(40) }, "111:0:B0": { b: m(58) } };
  const fake = async (url, init) => {
    const u = new URL(url); const ok = (o) => ({ ok: true, status: 200, headers: new Headers(), text: async () => JSON.stringify(o) });
    if (u.host === "api-v3.mbta.com" && u.pathname === "/predictions") return ok(pr(P[`${u.searchParams.get("filter[route]")}:${u.searchParams.get("filter[direction_id]")}:${u.searchParams.get("filter[stop]")}`] || {}));
    if (u.host === "www.iso-ne.com") return { ok: false, status: 403, headers: new Headers(), text: async () => "" };
    if (u.host === "api.open-meteo.com") return ok({ utc_offset_seconds: -18000, current: { temperature_2m: 50 }, hourly: { time: [], temperature_2m: [], soil_temperature_6cm: [] }, daily: { time: ["2026-11-06"], temperature_2m_min: [40], temperature_2m_max: [55] } });
    if (u.host === "api.weather.gov") return ok({ features: [] });
    if (u.host === "www.chelseama.gov") return { ok: true, status: 200, headers: new Headers(), text: async () => "<li>Snow Emergency declared, parking ban in effect</li>" };
    return { ok: false, status: 500, headers: new Headers(), text: async () => "" };
  };
  const { snap, row } = await collectHome(fake, { stops }, {}, T0, []);
  assert.equal(snap.commute.work.min, 55);
  assert.equal(snap.commute.home.min, 58);
  assert.deepEqual(row, { t: new Date(T0).toISOString(), w: 55, h: 58 });
  assert.equal(snap.winter.places.chelsea.active, true);
  assert.equal(snap.garden.now.f, 50);
  assert.ok(snap.errors.some((e) => e.startsWith("iso-ne")));
  assert.ok(snap.errors.some((e) => e.startsWith("boston notices")));
});

import { pickStopFrom } from "./home.mjs";
test("a stop is found by name, or else by where it is", () => {
  const list = [{ id: "a", name: "Broadway @ Fourth St", lat: 42.3925, lon: -71.0331 }, { id: "b", name: "Haymarket Sta", lat: 42.3632, lon: -71.0582 }, { id: "c", name: "Far away", lat: 42.5, lon: -71.2 }];
  assert.equal(pickStopFrom(list, /haymarket/i, null), "b");
  assert.equal(pickStopFrom(list, /bellingham/i, [42.3917, -71.0333]), "a");
  assert.equal(pickStopFrom(list, /nowhere/i, [42.0, -70.0]), null);
});

import { reliability } from "./home.mjs";
test("reliability by weekday hour: typical, a bad day, and how often within 5 minutes", () => {
  const rows = []; for (let d = 0; d < 10; d++) { const t = Date.parse("2026-10-19T12:30:00Z") + d * 864e5; rows.push({ t: new Date(t).toISOString(), w: d === 3 ? 80 : 50 + (d % 3) }); }
  const R = reliability(rows, "w"), h8 = R.find((x) => x.h === 8);
  assert.ok(h8.n >= 6); assert.equal(h8.typical, 51); assert.equal(h8.bad, 80); assert.ok(h8.onTime >= 80 && h8.onTime < 100);
});
