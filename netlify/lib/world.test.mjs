// Run with: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { parseGeo, parseGdacs, parseIoda, parseMil, parseAdvisories, parseSeriesCSV, parseKev, collectWorld } from "./world.mjs";
import { diffWorld } from "./changes.mjs";

const NOW = Date.parse("2026-11-06T15:00:00Z");

test("conflict hotspots keep places, counts and article links", () => {
  const g = parseGeo({ features: [
    { geometry: { coordinates: [36.2, 49.99] }, properties: { name: "Kharkiv, Kharkivs'ka Oblast', Ukraine", count: 41, html: '<a href="https://example.com/a" title="x">Shelling hits &amp; damages</a><br><a href="javascript:x">bad</a>' } },
    { geometry: { coordinates: [34.4, 31.5] }, properties: { name: "Gaza", count: 80 } },
    { geometry: { coordinates: [] }, properties: { name: "nowhere" } }] });
  assert.equal(g.length, 2);
  assert.equal(g[0].name, "Gaza");
  assert.deepEqual(g[1].links, [{ url: "https://example.com/a", title: "Shelling hits & damages" }]);
  assert.equal(parseGeo({ features: [] }), null);
});

test("GDACS events sort red first and drop old ones", () => {
  const d = parseGdacs({ features: [
    { geometry: { coordinates: [125, 12] }, properties: { eventtype: "TC", eventid: 1, eventname: "FUNG-WONG", alertlevel: "Orange", country: "Philippines", fromdate: "2026-11-03T00:00:00", todate: "2026-11-06T00:00:00", severitydata: { severitytext: "Typhoon, 150 km/h" }, url: { report: "https://www.gdacs.org/r" } } },
    { geometry: { coordinates: [70, 35] }, properties: { eventtype: "EQ", eventid: 2, alertlevel: "Red", country: "Afghanistan", fromdate: "2026-11-05T00:00:00", todate: "2026-11-05T00:00:00" } },
    { geometry: { coordinates: [0, 0] }, properties: { eventtype: "FL", eventid: 3, alertlevel: "Green", todate: "2026-09-01T00:00:00" } }] }, NOW);
  assert.equal(d.length, 2);
  assert.equal(d[0].level, "red");
  assert.equal(d[1].kind, "Tropical cyclone");
  assert.equal(d[1].url, "https://www.gdacs.org/r");
});

test("IODA outages rank by score", () => {
  const o = parseIoda({ data: [{ entity: { code: "ir", name: "Iran" }, scores: { overall: 52000 }, event_cnt: 3 }, { entity: { code: "VE", name: "Venezuela" }, scores: { overall: 900 } }, { entity: { code: "XX" }, scores: { overall: 0 } }] });
  assert.deepEqual(o.map((x) => x.code), ["IR", "VE"]);
  assert.deepEqual(parseIoda({}), []);
});

test("military aircraft are counted by theater", () => {
  const m = parseMil({ ac: [
    { hex: "ae1234", flight: "RCH123 ", t: "C17", lat: 50, lon: 8, alt_baro: 31000, gs: 440, track: 90 },
    { hex: "~43c001", t: "A400", lat: 26, lon: 51, alt_baro: "ground" },
    { hex: "ae9999", t: "C17", lat: -30, lon: 20 },
    { hex: "bad" }] });
  assert.equal(m.n, 3);
  assert.equal(m.byTheater.europe, 1);
  assert.equal(m.byTheater.mideast, 1);
  assert.equal(m.byTheater.other, 1);
  assert.equal(m.ac[1].alt, 0);
  assert.deepEqual(m.topTypes[0], ["C17", 2]);
});

test("State Department advisories parse level, country and code", () => {
  const xml = `<rss><channel><item><title><![CDATA[Sudan - Level 4: Do Not Travel]]></title><link>https://travel.state.gov/sudan</link><pubDate>Tue, 04 Nov 2026 00:00:00 GMT</pubDate><category domain="Country-Tag">SU</category><category>advisory</category></item>
    <item><title>France - Level 2: Exercise Increased Caution</title><link>https://travel.state.gov/france</link></item><item><title>Not an advisory</title></item></channel></rss>`;
  const a = parseAdvisories(xml);
  assert.equal(a.length, 2);
  assert.deepEqual([a[0].country, a[0].level, a[0].code], ["Sudan", 4, "SU"]);
  assert.equal(a[1].country, "France");
  assert.equal(parseAdvisories("<rss></rss>"), null);
});

test("market series give the latest value and changes", () => {
  const s = parseSeriesCSV("observation_date,VIXCLS\n2026-10-06,15\n2026-11-04,18\n2026-11-05,.\n2026-11-05,20\n");
  assert.equal(s.value, 20);
  assert.ok(Math.abs(s.ch1 - 11.11) < 0.01);
  assert.ok(Math.abs(s.ch30 - 33.33) < 0.01);
  assert.equal(parseSeriesCSV("observation_date,X\n2026-11-05,1\n"), null);
});

test("CISA KEV counts the last 30 days", () => {
  const k = parseKev({ vulnerabilities: [{ cveID: "CVE-2026-1", vendorProject: "Acme", product: "VPN", vulnerabilityName: "Acme VPN auth bypass", dateAdded: "2026-11-01", knownRansomwareCampaignUse: "Known" }, { cveID: "CVE-2020-1", dateAdded: "2020-01-01" }] }, NOW);
  assert.equal(k.total, 2);
  assert.equal(k.last30, 1);
  assert.equal(k.recent[0].ransomware, true);
});

test("collectWorld keeps old values when sources fail and refreshes slow sources every 3 hours", async () => {
  const bad = async () => ({ ok: false, status: 503, text: async () => "" });
  const prev = { hotspots: [{ name: "x" }], advisories: [{ country: "Sudan", level: 4 }], markets: { vix: { value: 20 } }, slowAt: new Date(NOW - 60e3).toISOString() };
  const w = await collectWorld(bad, prev, NOW);
  assert.equal(w.hotspots[0].name, "x");
  assert.equal(w.advisories[0].level, 4);
  assert.equal(w.markets.vix.value, 20);
  assert.equal(w.errors.length, 4, "slow sources not retried within 3 hours");
  const w2 = await collectWorld(bad, { ...prev, slowAt: new Date(NOW - 4 * 36e5).toISOString() }, NOW);
  assert.equal(w2.errors.length, 4 + 2 + 5);
});

test("world changes: new red and orange alerts, advisory moves, big outages, VIX over 30", () => {
  const prev = { t: "x", disasters: [{ id: "TC1", level: "orange" }], advisories: [{ country: "Niger", level: 3 }, { country: "Peru", level: 2 }], outages: [], markets: { vix: { value: 22 } } };
  const next = { t: "2026-11-06T15:00:00Z", disasters: [{ id: "TC1", level: "red", kind: "Tropical cyclone", country: "Philippines" }, { id: "EQ2", level: "orange", kind: "Earthquake", country: "Chile" }, { id: "FL3", level: "green", kind: "Flood" }],
    advisories: [{ country: "Niger", level: 4 }, { country: "Peru", level: 1 }], outages: [{ code: "IR", name: "Iran", score: 50000 }], markets: { vix: { value: 31.2 } } };
  const c = diffWorld(prev, next).map((e) => e.title);
  assert.deepEqual(c, ["Red alert: tropical cyclone in Philippines", "Orange alert: earthquake in Chile", "Niger: travel advisory raised to Level 4", "Internet outage: Iran", "Market fear gauge above 30 (VIX 31.2)"]);
  assert.deepEqual(diffWorld(next, next), []);
});
