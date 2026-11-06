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

import { exportUrls, unzipFirst, parseEvents, mergeHot } from "./world.mjs";
import { deflateRawSync, inflateRawSync, crc32 } from "node:zlib";
// a one-file zip, built the way GDELT's are
function zipOne(name, text) {
  const data = Buffer.from(text), comp = deflateRawSync(data), nm = Buffer.from(name);
  const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nm.length, 26);
  const cd = Buffer.alloc(46); cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(8, 10); cd.writeUInt32LE(comp.length, 20); cd.writeUInt32LE(data.length, 24); cd.writeUInt16LE(nm.length, 28); cd.writeUInt32LE(0, 42);
  const cdOff = 30 + nm.length + comp.length, eo = Buffer.alloc(22); eo.writeUInt32LE(0x06054b50, 0); eo.writeUInt16LE(1, 8); eo.writeUInt16LE(1, 10); eo.writeUInt32LE(46 + nm.length, 12); eo.writeUInt32LE(cdOff, 16);
  return Buffer.concat([lh, nm, comp, cd, nm, eo]);
}
const row = (root, type, name, lat, lon, arts, url) => { const c = Array(61).fill(""); c[28] = root; c[51] = type; c[52] = name; c[56] = String(lat); c[57] = String(lon); c[33] = String(arts); c[60] = url; return c.join("\t"); };
test("GDELT event files: newest file names, unzip, violent events by place, a rolling day", () => {
  const u = exportUrls("123 abc http://data.gdeltproject.org/gdeltv2/20261106201500.export.CSV.zip\n456 def http://x/20261106201500.mentions.CSV.zip", 2);
  assert.equal(u.length, 3); assert.match(u[0].url, /20261106201500\.export/); assert.match(u[2].url, /20261106194500\.export/);
  const csv = [row("19", "4", "Kharkiv, Kharkivs'ka Oblast', Ukraine", 49.98, 36.25, 5, "https://www.example.com/a"), row("19", "4", "Kharkiv, Kharkivs'ka Oblast', Ukraine", 49.99, 36.25, 3, "https://example.org/b"), row("04", "4", "Paris, France", 48.85, 2.35, 9, ""), row("20", "1", "Sudan", 15, 30, 9, ""), row("18", "3", "Gaza, Israel", 31.5, 34.47, 2, "https://news.example/c")].join("\n");
  const txt = unzipFirst(zipOne("x.CSV", csv), inflateRawSync);
  const agg = parseEvents(txt);
  const ks = Object.values(agg); assert.equal(ks.length, 2);
  const kh = ks.find((a) => /Kharkiv/.test(a.name)); assert.equal(kh.n, 8); assert.equal(kh.urls.length, 2);
  const T = Date.parse("2026-11-06T20:15:00Z");
  const m1 = mergeHot(null, [{ t: T - 25 * 36e5, agg }, { t: T, agg }], T);
  assert.equal(m1.acc.runs.length, 1, "runs older than a day drop out");
  assert.equal(m1.hotspots[0].name.split(",")[0], "Kharkiv"); assert.equal(m1.hotspots[0].links[0].title, "example.com");
  const m2 = mergeHot(m1.acc, [{ t: T, agg }, { t: T + 9e5, agg }], T + 9e5);
  assert.equal(m2.acc.runs.length, 2); assert.equal(m2.hotspots[0].n, 16);
});

import { countryQuery, parseCountryNews } from "./world.mjs";
test("country briefing headlines: query and de-duplicated list", () => {
  assert.match(countryQuery("Sudan"), /%22Sudan%22/);
  const n = parseCountryNews({ articles: [{ title: "Fighting in El Fasher", url: "https://a.example/1", domain: "a.example", seendate: "20261106T150000Z" }, { title: "Fighting in El Fasher", url: "https://b.example/2" }, { title: "", url: "https://c" }, { title: "No link", url: "ftp://x" }] });
  assert.equal(n.length, 1); assert.equal(n[0].seen, Date.UTC(2026, 10, 6, 15));
});
