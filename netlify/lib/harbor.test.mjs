import test from "node:test";
import assert from "node:assert/strict";
import { harborList, harborEvents, zoneOf } from "./harbor.mjs";
import { foldAis, summarizeAis, trimInfo } from "./shipping.mjs";
import { cleanAis } from "./ingest.mjs";

const NOW = Date.parse("2026-11-06T17:00:00Z");
test("zones: Mystic, Chelsea Creek, Conley, inner and outer harbor", () => {
  assert.equal(zoneOf(42.395, -71.062), "mystic");
  assert.equal(zoneOf(42.388, -71.03), "creek");
  assert.equal(zoneOf(42.344, -71.024), "conley");
  assert.equal(zoneOf(42.36, -71.04), "inner");
  assert.equal(zoneOf(42.33, -70.95), "outer");
  assert.equal(zoneOf(41, -70), null);
});
test("harborList sorts by zone and kind; harborEvents announces each tanker once per visit", () => {
  const ships = [
    { m: "1", n: "OUTER BULKER", k: "cargo", lat: 42.33, lon: -70.95, sog: 10, box: "boston" },
    { m: "2", n: "GAS SPIRIT", k: "tanker", lat: 42.395, lon: -71.062, sog: 0, box: "boston", d: "EVERETT", len: 290 },
    { m: "3", n: "CREEK FUEL", k: "tanker", lat: 42.388, lon: -71.03, sog: 3, box: "boston" },
    { m: "4", n: "FAR AWAY", k: "cargo", lat: 12, lon: 43, box: "bab" }
  ];
  const h = harborList(ships, NOW);
  assert.equal(h.n, 3); assert.equal(h.ships[0].n, "GAS SPIRIT"); assert.equal(h.byZone.creek, 1); assert.equal(h.tankers, 2);
  const a = harborEvents(h, {}, NOW);
  assert.equal(a.events.length, 2); assert.match(a.events[0].title, /Mystic/); assert.match(a.events[0].detail, /EVERETT/);
  const b = harborEvents(h, a.seen, NOW + 36e5);
  assert.equal(b.events.length, 0);
  const c = harborEvents(h, a.seen, NOW + 13 * 36e5);
  assert.equal(c.events.length, 2);
});
test("static data carries destination and length into the Boston list and through /api/ingest", () => {
  const ships = new Map(), types = {}, info = {};
  foldAis({ MessageType: "ShipStaticData", MetaData: { MMSI: 9 }, Message: { ShipStaticData: { Type: 84, Destination: "EVERETT@@@", Dimension: { A: 200, B: 90 }, Eta: { Month: 11, Day: 7, Hour: 6, Minute: 0 } } } }, ships, types, NOW, info);
  foldAis({ MessageType: "PositionReport", MetaData: { MMSI: 9, latitude: 42.36, longitude: -71.0, ShipName: "GAS SPIRIT" }, Message: { PositionReport: { Sog: 5, Cog: 270 } } }, ships, types, NOW, info);
  const s = summarizeAis(ships, types, info).ships[0];
  assert.equal(s.d, "EVERETT"); assert.equal(s.len, 290); assert.equal(s.eta, "11-07 06:00"); assert.equal(s.k, "tanker");
  assert.equal(cleanAis({ kind: "ais", ships: [s], boxes: {} }).ships[0].d, "EVERETT");
  assert.equal(Object.keys(trimInfo(info, NOW + 3 * 864e5)).length, 0);
});
