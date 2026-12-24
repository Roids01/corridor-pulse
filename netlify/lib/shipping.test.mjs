// Run with: npm test
import test from "node:test";
import assert from "node:assert/strict";
import WebSocket, { WebSocketServer } from "ws";
import { groupSeries, parseBaseline, trafficStatus, parsePriceCSV, parseAsam, parseNhc, parseEonetStorms, mergeStorms, filterShipNews,
  foldAis, summarizeAis, sampleAis, collectShipping, matchChokepoint, appendAisHistory, shipKind, parseGatun, decodeBytes, BOXES } from "./shipping.mjs";

const day = (i) => new Date(Date.UTC(2026, 9, 1) + i * 864e5);

test("PortWatch names map to chokepoints", () => {
  assert.equal(matchChokepoint("Strait of Hormuz"), "hormuz");
  assert.equal(matchChokepoint("Bab el-Mandeb Strait"), "bab");
  assert.equal(matchChokepoint("Bosporus Strait"), "turkish");
  assert.equal(matchChokepoint("Cape of Good Hope"), "cape");
  assert.equal(matchChokepoint("Kerch Strait"), null);
});

test("daily rows group by chokepoint, sorted by date, with epoch or text dates", () => {
  const g = groupSeries([
    { portname: "Suez Canal", date: day(1).getTime(), n_total: 30, n_tanker: 8, n_container: 10, n_dry_bulk: 7 },
    { portname: "Suez Canal", date: "2026-10-01", n_total: 28 },
    { portname: "Kerch Strait", date: "2026-10-01", n_total: 9 }
  ]);
  assert.deepEqual(Object.keys(g), ["suez"]);
  assert.equal(g.suez[0].d, "2026-10-01");
  assert.equal(g.suez[1].n, 30);
});

test("baseline averages come from the statistics query", () => {
  const b = parseBaseline({ features: [{ attributes: { portname: "Suez Canal", avg_total: 71.4 } }, { attributes: { portname: "Panama Canal", avg_total: null } }] });
  assert.deepEqual(b, { suez: 71.4 });
});

test("traffic status compares the last week with the 2023 baseline and the month before", () => {
  const mk = (vals) => vals.map((n, i) => ({ d: day(i).toISOString().slice(0, 10), n }));
  assert.equal(trafficStatus(mk(Array(40).fill(30)), 70).status, "disrupted");
  assert.equal(trafficStatus(mk(Array(40).fill(50)), 70).status, "reduced");
  assert.equal(trafficStatus(mk(Array(40).fill(100)), 70).status, "surge");
  assert.equal(trafficStatus(mk(Array(40).fill(70)), 70).status, "normal");
  // a sudden drop counts even without a baseline
  assert.equal(trafficStatus(mk([...Array(33).fill(100), ...Array(7).fill(40)]), null).status, "disrupted");
  assert.equal(trafficStatus(mk([1, 2]), 70), null);
});

test("price CSV gives the latest value and changes", () => {
  const rows = ["observation_date,DCOILBRENTEU"];
  for (let i = 0; i <= 400; i++) rows.push(new Date(Date.UTC(2025, 9, 1) + i * 864e5).toISOString().slice(0, 10) + "," + (i % 7 === 6 ? "." : String(60 + i * 0.05)));
  const p = parsePriceCSV(rows.join("\n"));
  assert.equal(p.date, "2026-11-05");
  assert.ok(Math.abs(p.value - 80) < 0.01);
  assert.ok(p.ch30 > 1 && p.ch30 < 3);
  assert.ok(p.ch365 > 25);
  assert.ok(p.pts.length <= 130);
  assert.equal(parsePriceCSV(""), null);
});

test("ASAM records keep recent ones with positions", () => {
  const now = Date.parse("2026-11-05");
  const a = parseAsam({ asam: [
    { reference: "2026-101", date: "2026-10-20", latitude: 12.5, longitude: 43.3, hostility: "Drone attack", victim: "Bulk carrier", description: "Vessel  hit." },
    { reference: "2025-1", date: "20250101", latitude: 1, longitude: 104 },
    { reference: "x", date: "2026-10-30", latitude: "bad", longitude: 3 }] }, 180, now);
  assert.equal(a.length, 1);
  assert.equal(a[0].kind, "Drone attack");
  assert.equal(a[0].text, "Vessel hit.");
});

test("storms from NHC and EONET merge without duplicates", () => {
  const n = parseNhc({ activeStorms: [{ name: "Melissa", classification: "HU", intensity: "90", latitudeNumeric: 18.2, longitudeNumeric: -76.1 }] });
  const e = parseEonetStorms({ events: [
    { title: "Hurricane Melissa", geometry: [{ type: "Point", coordinates: [-76, 18], date: "2026-10-28", magnitudeValue: 90, magnitudeUnit: "kts" }] },
    { title: "Typhoon Kalmaegi", geometry: [{ type: "Point", coordinates: [125, 12], date: "2026-11-04" }] }] });
  const m = mergeStorms(n, e);
  assert.equal(m.length, 2);
  assert.equal(m[0].wind, 90);
  assert.equal(m[1].lon, 125);
});

test("shipping headlines are deduplicated and tagged", () => {
  const f = filterShipNews({ articles: [
    { title: "Tanker attacked in Red Sea", url: "u1", seendate: "20261105T120000Z" },
    { title: "Tanker attacked in Red Sea!", url: "u2" },
    { title: "Election results tonight", url: "u3" }] });
  assert.equal(f.length, 1);
  assert.equal(f[0].tag, "bab");
});

test("AIS messages build ships with types and per-box counts", () => {
  const ships = new Map(), types = {};
  foldAis({ MessageType: "ShipStaticData", MetaData: { MMSI: 1 }, Message: { ShipStaticData: { Type: 84 } } }, ships, types);
  foldAis({ MessageType: "PositionReport", MetaData: { MMSI: 1, latitude: 26.5, longitude: 56.4, ShipName: "PEARL " }, Message: { PositionReport: { Sog: 12.3, Cog: 101 } } }, ships, types);
  foldAis({ MessageType: "PositionReport", MetaData: { MMSI: 2, latitude: 42.38, longitude: -71.03 }, Message: { PositionReport: { Sog: 0 } } }, ships, types);
  const s = summarizeAis(ships, types);
  assert.equal(s.ships.length, 2);
  assert.equal(s.ships[0].k, "tanker");
  assert.equal(s.ships[0].n, "PEARL");
  assert.deepEqual(s.boxes.hormuz, { seen: 1, tanker: 1, cargo: 0, moving: 1 });
  assert.equal(s.boxes.boston.seen, 1);
  assert.equal(shipKind(72), "cargo");
});

test("sampleAis subscribes, listens and closes", async () => {
  let sent = null;
  class FakeWS {
    constructor() { setTimeout(() => { this.onopen(); this.onmessage({ data: JSON.stringify({ MessageType: "PositionReport", MetaData: { MMSI: 9, latitude: 1.2, longitude: 103.6 }, Message: { PositionReport: { Sog: 5 } } }) }); }, 5); }
    send(x) { sent = JSON.parse(x); }
    close() {}
  }
  const r = await sampleAis(FakeWS, "k", 40);
  assert.equal(sent.APIKey, "k");
  assert.equal(sent.BoundingBoxes.length, 12);
  assert.equal(r.boxes.malacca.seen, 1);
});

// A local stand-in for Open Waters AIS, following its documented behavior: a User-Agent is required, a confirmation frame
// comes before any data, and a refusal is one {"error"} frame followed by a close.
async function fakeOpenWaters(onSubscribe) {
  const seen = {};
  const srv = new WebSocketServer({ port: 0 }); await new Promise((r) => srv.on("listening", r));
  srv.on("connection", (c, req) => { seen.ua = req.headers["user-agent"]; c.on("message", (d) => { seen.sub = JSON.parse(d.toString()); onSubscribe(c, seen.sub); }); });
  const port = srv.address().port;
  class LocalWS extends WebSocket { constructor(url, opts) { super(`ws://127.0.0.1:${port}`, opts); seen.url = url; } }
  return { LocalWS, seen, close: () => new Promise((r) => { for (const c of srv.clients) c.terminate(); srv.close(r); }) };
}

test("the live stream works with Open Waters AIS: address, User-Agent, confirmation frame, ships", async () => {
  const f = await fakeOpenWaters((c) => {
    c.send(JSON.stringify({ MessageType: "SubscriptionConfirmation" }));
    c.send(JSON.stringify({ MessageType: "ShipStaticData", MetaData: { MMSI: 7 }, Message: { ShipStaticData: { Type: 80, Destination: "CHELSEA@@@", Dimension: { A: 100, B: 83 } } } }));
    c.send(JSON.stringify({ MessageType: "PositionReport", MetaData: { MMSI: 7, latitude: 42.38, longitude: -71.03, ShipName: "TEST TANKER" }, Message: { PositionReport: { Sog: 3 } } }));
  });
  const r = await sampleAis(f.LocalWS, "tok", 300); await f.close();
  assert.equal(f.seen.url, "wss://ais.openwaters.io/v0/stream");
  assert.match(f.seen.ua, /^corridor-pulse\/\d+\.\d+ \(\+https:\/\/.+\)$/);
  assert.equal(f.seen.sub.APIKey, "tok");
  assert.equal(r.error, null);
  assert.equal(r.ships.length, 1);
  assert.deepEqual([r.ships[0].k, r.ships[0].d, r.ships[0].len, r.ships[0].box], ["tanker", "CHELSEA", 183, "boston"]);
});

test("a stream that brings no ships says why", async () => {
  const run = async (fn) => { const f = await fakeOpenWaters(fn); const r = await sampleAis(f.LocalWS, "tok", 250); await f.close(); assert.equal(r.ships.length, 0); return r.error; };
  assert.equal(await run((c) => { c.send(JSON.stringify({ error: "Api Key Is Not Valid" })); c.close(); }), "Api Key Is Not Valid");
  assert.equal(await run((c) => c.close(1008, "client too slow")), "closed by the server (1008: client too slow)");
  assert.match(await run((c) => c.send(JSON.stringify({ MessageType: "SubscriptionConfirmation" }))), /^no ships heard in/);
  class Nowhere extends WebSocket { constructor(url, opts) { super("ws://127.0.0.1:1", opts); } }
  assert.match((await sampleAis(Nowhere, "tok", 1000)).error, /ECONNREFUSED|connection error/);
});

test("the ship boxes fit the free Open Waters token (400 square degrees)", () => {
  const area = BOXES.reduce((a, { box: [[s, w], [n, e]] }) => a + (n - s) * (e - w), 0);
  assert.ok(area > 50 && area < 400, `${area} square degrees`);
});

test("AIS history keeps a week of rows", () => {
  const h = appendAisHistory([{ t: "2026-10-01T00:00:00Z", c: {} }], "2026-11-05T00:00:00Z", { hormuz: { seen: 4 } });
  assert.deepEqual(h, [{ t: "2026-11-05T00:00:00Z", c: { hormuz: 4 } }]);
});

test("collectShipping survives every source failing and keeps the previous values", async () => {
  const bad = async () => ({ ok: false, status: 503, text: async () => "" });
  const prev = { baseline: { suez: 70 }, baselineAt: new Date().toISOString(), prices: { brent: { value: 70 } }, asam: [{ ref: "old" }] };
  const s = await collectShipping(bad, prev);
  assert.equal(s.prices.brent.value, 70);
  assert.equal(s.asam[0].ref, "old");
  assert.deepEqual(s.baseline, { suez: 70 });
  assert.ok(s.errors.length >= 5);
});

test("collectShipping reads PortWatch and FRED responses", async () => {
  const now = Date.parse("2026-11-05T12:00:00Z");
  const fake = async (url) => {
    let body = "{}";
    if (url.includes("outStatistics")) body = JSON.stringify({ features: [{ attributes: { portname: "Suez Canal", avg_total: 70 } }] });
    else if (url.includes("Daily_Chokepoints")) body = JSON.stringify({ features: Array.from({ length: 40 }, (_, i) => ({ attributes: { portname: "Suez Canal", date: now - (40 - i) * 864e5, n_total: 32 } })) });
    else if (url.includes("fredgraph")) body = "observation_date,X\n2026-10-01,70\n2026-11-03,77\n";
    return { ok: true, status: 200, text: async () => body };
  };
  const s = await collectShipping(fake, null, now);
  assert.equal(s.traffic.suez.status, "disrupted");
  assert.equal(s.traffic.hormuz, null);
  assert.equal(s.prices.heat.value, 77);
  assert.equal(s.series.suez.length, 40);
});

test("Gatun Lake levels parse from several date formats and UTF-16", () => {
  const csv = "DATE,GATUN LAKE LEVEL (FT)\n2025-11-05,86.1\n10/06/2026,84.0\n05-Nov-2026,82.4\n";
  const g = parseGatun(csv);
  assert.equal(g.date, "2026-11-05");
  assert.equal(g.ft, 82.4);
  assert.equal(g.yearAgo, 86.1);
  assert.ok(Math.abs(g.ch30 - -1.6) < 1e-9);
  assert.equal(g.status, "watch");
  const u16 = new Uint8Array([0xff, 0xfe, ...[...csv].flatMap((c) => [c.charCodeAt(0), 0])]);
  assert.equal(parseGatun(decodeBytes(u16.buffer)).ft, 82.4);
  assert.equal(parseGatun("nothing here"), null);
});
