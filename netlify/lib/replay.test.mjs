import test from "node:test";
import assert from "node:assert/strict";
import { makeFrame, addFrame, dayKey, saveFrame } from "./replay.mjs";
import { parseAcled, acledUrl } from "./acled.mjs";

const NOW = Date.parse("2026-11-06T17:20:00Z");
const parts = { world: { hotspots: [{ name: "Kharkiv, Ukraine", lat: 49.99, lon: 36.23, n: 40, links: [{ title: "x" }] }], disasters: [{ id: "d1", lat: 14, lon: 121, level: "red", kind: "Tropical cyclone", type: "TC" }, { id: "d2", lat: null }], mil: { ac: [{ lat: 50, lon: 30, hdg: 90, extra: 1 }] }, risk: [{ country: "Sudan", score: 77 }] }, ais: { ships: Array.from({ length: 2000 }, (_, i) => ({ lat: 1, lon: 2, k: "cargo", box: "bab", m: String(i) })) }, shipping: { storms: [{ name: "Kirk", lat: 20, lon: -50, track: [[1, 2]] }] } };
test("a replay frame keeps only what the map draws, thinned", () => {
  const f = makeFrame(parts, NOW);
  assert.equal(f.hot.length, 1); assert.deepEqual(f.hot[0].links, []);
  assert.equal(f.dis.length, 1); assert.equal(f.mil[0].extra, undefined);
  assert.ok(f.ships.length <= 700 && f.ships.length > 500);
  assert.equal(f.storms[0].name, "Kirk");
  assert.equal(dayKey(NOW), "replay-2026-11-06");
  const l = addFrame(addFrame([], f), { ...f, t: "2026-11-06T17:50:00.000Z" });
  assert.equal(l.length, 1);
});
test("saveFrame writes once an hour and drops days past two weeks", async () => {
  const mem = new Map([["replay-2026-10-01", []]]);
  const store = { get: async (k) => mem.get(k) ?? null, setJSON: async (k, v) => mem.set(k, v), list: async () => ({ blobs: [...mem.keys()].map((key) => ({ key })) }), delete: async (k) => mem.delete(k) };
  assert.equal(await saveFrame(store, parts, NOW), true);
  assert.equal(await saveFrame(store, parts, NOW + 10 * 6e4), false);
  assert.equal(await saveFrame(store, parts, NOW + 60 * 6e4), true);
  assert.equal(mem.get("replay-2026-11-06").length, 2);
  assert.equal(mem.has("replay-2026-10-01"), false);
});
test("ACLED events parse into country totals and map points", () => {
  const a = parseAcled({ status: 200, data: [
    { event_id_cnty: "SDN1", event_date: "2026-11-01", event_type: "Battles", country: "Sudan", location: "El Fasher", latitude: "13.6", longitude: "25.3", fatalities: "12" },
    { event_id_cnty: "SDN2", event_date: "2026-11-03", event_type: "Explosions/Remote violence", country: "Sudan", location: "Khartoum", latitude: "15.5", longitude: "32.5", fatalities: "3" },
    { event_id_cnty: "UKR1", event_date: "2026-11-02", event_type: "Explosions/Remote violence", country: "Ukraine", location: "Kharkiv", latitude: "49.9", longitude: "36.2", fatalities: "0" }
  ] });
  assert.equal(a.n, 3); assert.equal(a.dead, 15); assert.equal(a.latest, "2026-11-03");
  assert.equal(a.countries[0].country, "Sudan"); assert.equal(a.countries[0].top, "Battles");
  assert.equal(parseAcled({ data: [] }), null);
  assert.match(acledUrl(NOW), /event_date_where=BETWEEN/);
});

import { acledMessage } from "./acled.mjs";
test("ACLED's refusal text is kept for the status page", () => {
  assert.match(acledMessage('{"status":403,"message":"Your account is restricted to only downloading the data via the Data Export Tool."}'), /Data Export Tool/);
  assert.equal(acledMessage(""), "");
});
