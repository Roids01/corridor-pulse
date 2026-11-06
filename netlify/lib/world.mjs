// Global Watch: open-source world picture for the war room.
// Conflict hotspots (GDELT), disasters (GDACS), internet outages (IODA), military aircraft (adsb.lol),
// travel advisories (U.S. State Department), markets (FRED) and exploited software flaws (CISA).
// Pure parsers plus one collect function, so everything can be tested outside Netlify.
import { getJSON } from "./core.mjs";
import { riskScores, riskHistory, withTrend } from "./risk.mjs";

const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const settle = async (p) => { try { return { ok: true, v: await p }; } catch (e) { return { ok: false, err: String(e.message || e) }; } };
async function getText(fetchFn, url, ms = 12000, headers = {}) {
  const r = await fetchFn(url, { signal: AbortSignal.timeout(ms), headers: { "User-Agent": "corridor-pulse (personal dashboard)", ...headers } });
  if (!r.ok) throw new Error("HTTP " + r.status + " " + url.split("?")[0]);
  return r.text();
}
const stripTags = (s) => String(s || "").replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

// ---------- Conflict hotspots: places named in conflict reporting, last 24 hours (GDELT GEO 2.0) ----------
export const CONFLICT_GEO_QUERY = '(airstrike OR "missile strike" OR shelling OR "drone strike" OR "military offensive" OR "rocket attack" OR clashes OR insurgents) sourcelang:english';
export const GDELT_GEO = "https://api.gdeltproject.org/api/v2/geo/geo?format=GeoJSON&mode=PointData&timespan=24h&maxpoints=300&query=" + encodeURIComponent(CONFLICT_GEO_QUERY);
export function parseGeo(j) {
  const out = [];
  for (const f of (j && j.features) || []) {
    const c = (f.geometry || {}).coordinates || [], p = f.properties || {};
    const lon = +c[0], lat = +c[1]; if (!isFinite(lat) || !isFinite(lon)) continue;
    const n = +(p.count ?? p.numarticles ?? p.numberofarticles ?? 1) || 1;
    const html = String(p.html || "");
    const links = [...html.matchAll(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)].slice(0, 3).map((m) => ({ url: m[1], title: stripTags(m[2]).slice(0, 140) })).filter((l) => /^https?:/.test(l.url) && l.title);
    out.push({ name: stripTags(p.name || p.location || "").slice(0, 80), lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100, n, links });
  }
  out.sort((a, b) => b.n - a.n);
  return out.length ? out.slice(0, 250) : null;
}

// GDELT retired the GEO API in 2026, so hotspots now come from GDELT 2.0's event files: every 15 minutes, a zipped
// table of coded events with places and coordinates. We keep fights, assaults and mass violence (CAMEO root codes
// 18, 19, 20) located at least to a province, and add them up over a rolling 24 hours.
export const GDELT_LAST = "http://data.gdeltproject.org/gdeltv2/lastupdate.txt";
export const GDELT_FILES = "http://data.gdeltproject.org/gdeltv2/";
export function exportUrls(lastTxt, back = 0) {
  const m = /(https?:\/\/\S+\/(\d{14})\.export\.CSV\.zip)/i.exec(String(lastTxt || "")); if (!m) return [];
  const t0 = Date.UTC(+m[2].slice(0, 4), +m[2].slice(4, 6) - 1, +m[2].slice(6, 8), +m[2].slice(8, 10), +m[2].slice(10, 12));
  const p = (n) => String(n).padStart(2, "0"), name = (ms) => { const d = new Date(ms); return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}00`; };
  return Array.from({ length: back + 1 }, (_, i) => ({ url: GDELT_FILES + name(t0 - i * 9e5) + ".export.CSV.zip", t: t0 - i * 9e5 }));
}
// the first file in a zip archive (GDELT's hold exactly one), found through the central directory
export function unzipFirst(buf, inflateRaw) {
  const b = Buffer.from(buf); let e = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) if (b.readUInt32LE(i) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error("not a zip");
  const cd = b.readUInt32LE(e + 16); if (b.readUInt32LE(cd) !== 0x02014b50) throw new Error("bad zip directory");
  const method = b.readUInt16LE(cd + 10), size = b.readUInt32LE(cd + 20), off = b.readUInt32LE(cd + 42);
  const start = off + 30 + b.readUInt16LE(off + 26) + b.readUInt16LE(off + 28), data = b.subarray(start, start + size);
  return (method === 8 ? inflateRaw(data) : data).toString("utf8");
}
const VIOLENT = new Set(["18", "19", "20"]);
export function parseEvents(csv) {
  const agg = {};
  for (const line of String(csv || "").split("\n")) {
    const c = line.split("\t"); if (c.length < 61 || !VIOLENT.has(c[28])) continue;
    if (c[51] === "1" || !c[51]) continue; // country-level only: too coarse to map
    const lat = +c[56], lon = +c[57]; if (!isFinite(lat) || !isFinite(lon) || (lat === 0 && lon === 0)) continue;
    const name = String(c[52] || "").slice(0, 80), k = name + "|" + lat.toFixed(1) + "," + lon.toFixed(1);
    const a = (agg[k] = agg[k] || { name, lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100, n: 0, urls: [] });
    a.n += Math.max(1, +c[33] || 1);
    const u = String(c[60] || "").trim(); if (/^https?:/.test(u) && a.urls.length < 3 && !a.urls.includes(u)) a.urls.push(u);
  }
  return agg;
}
// keep 24 hours of runs: each run's counts by place, and each place's name, position and a few links
export function mergeHot(acc, runs, now = Date.now()) {
  const A = { runs: ((acc && acc.runs) || []).filter((r) => now - r.t < 24 * 36e5), places: (acc && acc.places) || {}, last: (acc && acc.last) || null };
  for (const r of runs) {
    if (now - r.t >= 24 * 36e5 || A.runs.some((x) => x.t === r.t)) continue;
    const top = Object.entries(r.agg).sort((a, b) => b[1].n - a[1].n).slice(0, 300);
    A.runs.push({ t: r.t, p: Object.fromEntries(top.map(([k, v]) => [k, v.n])) });
    for (const [k, v] of top) { const pl = A.places[k] || { name: v.name, lat: v.lat, lon: v.lon, urls: [] }; for (const u of v.urls) if (pl.urls.length < 3 && !pl.urls.includes(u)) pl.urls.push(u); A.places[k] = pl; }
    A.last = Math.max(A.last || 0, r.t);
  }
  const used = new Set(A.runs.flatMap((r) => Object.keys(r.p)));
  for (const k of Object.keys(A.places)) if (!used.has(k)) delete A.places[k];
  const tot = {}; for (const r of A.runs) for (const [k, n] of Object.entries(r.p)) tot[k] = (tot[k] || 0) + n;
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return u; } };
  const hotspots = Object.entries(tot).sort((a, b) => b[1] - a[1]).slice(0, 250).map(([k, n]) => { const p = A.places[k]; return { name: p.name, lat: p.lat, lon: p.lon, n, links: p.urls.map((u) => ({ url: u, title: host(u) })) }; });
  return { acc: A, hotspots: hotspots.length ? hotspots : null };
}
async function fetchHot(fetchFn, acc, now) {
  const { inflateRawSync } = await import("node:zlib");
  const r = await fetchFn(GDELT_LAST, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error("HTTP " + r.status + " " + GDELT_LAST);
  // the first time, read the last two hours so the map isn't empty
  const files = exportUrls(await r.text(), acc && acc.runs && acc.runs.length ? 2 : 7).filter((f) => !(acc && acc.runs || []).some((x) => x.t === f.t));
  const got = await Promise.all(files.map(async (f) => { try { const x = await fetchFn(f.url, { signal: AbortSignal.timeout(15000) }); if (!x.ok) return null; return { t: f.t, agg: parseEvents(unzipFirst(await x.arrayBuffer(), inflateRawSync)) }; } catch (e) { return null; } }));
  const ok = got.filter(Boolean); if (files.length && !ok.length) throw new Error("no event files");
  return mergeHot(acc, ok, now);
}
export { fetchHot };

// ---------- Disasters with an alert level (GDACS: UN and European Commission) ----------
export const GDACS = "https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH";
export const GDACS_TYPE = { EQ: "Earthquake", TC: "Tropical cyclone", FL: "Flood", VO: "Volcano", DR: "Drought", WF: "Wildfire", TS: "Tsunami" };
export function parseGdacs(j, now = Date.now()) {
  const out = [];
  for (const f of (j && j.features) || []) {
    const p = f.properties || {}, c = (f.geometry || {}).coordinates || [];
    const lon = +c[0], lat = +c[1];
    const level = String(p.episodealertlevel || p.alertlevel || "").toLowerCase();
    if (!["green", "orange", "red"].includes(level)) continue;
    const to = Date.parse(p.todate || ""), from = Date.parse(p.fromdate || "");
    if (isFinite(to) && now - to > 10 * 864e5) continue;
    out.push({ id: (p.eventtype || "") + (p.eventid || ""), type: p.eventtype || "", kind: GDACS_TYPE[p.eventtype] || p.eventtype || "Event", name: stripTags(p.eventname || p.name || p.description || "").slice(0, 90), country: stripTags(p.country || "").slice(0, 80), level, sev: stripTags((p.severitydata || {}).severitytext || "").slice(0, 140), lat: isFinite(lat) ? lat : null, lon: isFinite(lon) ? lon : null, from: isFinite(from) ? from : null, to: isFinite(to) ? to : null, url: (p.url && (p.url.report || p.url.details)) || "https://www.gdacs.org/" });
  }
  const rank = { red: 0, orange: 1, green: 2 };
  const seen = new Set();
  return out.filter((e) => (seen.has(e.id) ? false : seen.add(e.id))).sort((a, b) => rank[a.level] - rank[b.level] || (b.from || 0) - (a.from || 0)).slice(0, 60);
}

// ---------- Internet outages by country (IODA, Georgia Tech) ----------
export const IODA = "https://api.ioda.inetintel.cc.gatech.edu/v2/outages/summary";
export function parseIoda(j) {
  const rows = Array.isArray(j) ? j : (j && (j.data || j.result)) || [];
  const list = Array.isArray(rows) ? rows : [];
  const out = list.map((r) => {
    const e = r.entity || {}, sc = r.scores || {};
    return { code: String(e.code || "").toUpperCase(), name: e.name || e.code || "", score: +sc.overall || 0, events: +r.event_cnt || 0 };
  }).filter((r) => r.code && r.score > 0).sort((a, b) => b.score - a.score);
  return out.slice(0, 40);
}

// ---------- Military aircraft broadcasting ADS-B (adsb.lol, open community network) ----------
export const MIL = "https://api.adsb.lol/v2/mil";
export const THEATERS = [
  { id: "europe", name: "Europe", box: [[34, -12], [72, 45]] },
  { id: "mideast", name: "Middle East", box: [[12, 25], [42, 63]] },
  { id: "pacific", name: "East Asia and Pacific", box: [[-12, 95], [50, 180]] },
  { id: "na", name: "North America", box: [[14, -170], [72, -50]] },
  { id: "other", name: "Elsewhere", box: null }
];
const inBox = (b, lat, lon) => lat >= b[0][0] && lat <= b[1][0] && lon >= b[0][1] && lon <= b[1][1];
export function parseMil(j) {
  const ac = ((j && (j.ac || j.aircraft)) || []).map((a) => ({
    hex: String(a.hex || "").replace(/^~/, ""), cs: String(a.flight || "").trim(), reg: a.r || "", type: a.t || "", desc: String(a.desc || "").slice(0, 60),
    lat: +a.lat, lon: +a.lon, alt: a.alt_baro === "ground" ? 0 : +a.alt_baro || null, kt: a.gs != null ? Math.round(+a.gs) : null, hdg: a.track != null ? Math.round(+a.track) : null
  })).filter((a) => a.hex && isFinite(a.lat) && isFinite(a.lon));
  const by = {}; for (const t of THEATERS) by[t.id] = 0;
  for (const a of ac) { const t = THEATERS.find((x) => x.box && inBox(x.box, a.lat, a.lon)); a.th = t ? t.id : "other"; by[a.th]++; }
  const types = {}; for (const a of ac) if (a.type) types[a.type] = (types[a.type] || 0) + 1;
  return { n: ac.length, byTheater: by, topTypes: Object.entries(types).sort((a, b) => b[1] - a[1]).slice(0, 8), ac: ac.slice(0, 600) };
}

// ---------- U.S. State Department travel advisories (RSS) ----------
export const ADVISORIES = "https://travel.state.gov/_res/rss/TAsTWs.xml";
export function parseAdvisories(xml) {
  const items = String(xml || "").split(/<item[\s>]/i).slice(1);
  const out = [];
  for (const it of items) {
    const get = (tag) => { const m = new RegExp("<" + tag + "[^>]*>([\\s\\S]*?)</" + tag + ">", "i").exec(it); return m ? stripTags(m[1].replace(/<!\[CDATA\[|\]\]>/g, "")) : ""; };
    const title = get("title"); const lm = /Level\s*(\d)/i.exec(title); if (!lm) continue;
    const country = title.replace(/\s*[-–—]\s*Level[\s\S]*$/i, "").replace(/\s+Travel Advisory$/i, "").trim();
    const cat = [...it.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)].map((m) => stripTags(m[1]));
    const code = (cat.find((c) => /^[A-Z]{2}$/.test(c)) || "").toUpperCase();
    const d = Date.parse(get("pubDate") || get("dc:date") || "");
    out.push({ country, code, level: +lm[1], link: get("link"), t: isFinite(d) ? d : null });
  }
  return out.length ? out.sort((a, b) => b.level - a.level || a.country.localeCompare(b.country)) : null;
}

// ---------- Markets (FRED public CSV, no key) ----------
export const MARKETS = [
  { id: "spx", name: "S&P 500", fred: "SP500", dp: 0, unit: "" },
  { id: "vix", name: "Volatility (VIX)", fred: "VIXCLS", dp: 1, unit: "" },
  { id: "ust10", name: "10-year Treasury", fred: "DGS10", dp: 2, unit: "%" },
  { id: "usd", name: "Dollar index (broad)", fred: "DTWEXBGS", dp: 1, unit: "" },
  { id: "btc", name: "Bitcoin", fred: "CBBTCUSD", dp: 0, unit: "$" }
];
export function parseSeriesCSV(text) {
  const pts = String(text || "").trim().split(/\r?\n/).slice(1).map((l) => l.split(","))
    .filter((r) => r.length >= 2 && /^\d{4}-\d{2}-\d{2}$/.test(r[0]) && isFinite(parseFloat(r[1]))).map((r) => [r[0], parseFloat(r[1])]);
  if (pts.length < 2) return null;
  const [d, v] = pts[pts.length - 1];
  const back = (days) => { const cut = iso(Date.parse(d) - days * 864e5); let p = null; for (const x of pts) { if (x[0] <= cut) p = x; else break; } return p ? p[1] : null; };
  const p1 = pts[pts.length - 2][1], p30 = back(30);
  return { date: d, value: v, ch1: p1 ? (v / p1 - 1) * 100 : null, ch30: p30 ? (v / p30 - 1) * 100 : null, d1: v - p1, d30: p30 != null ? v - p30 : null, pts: pts.slice(-90) };
}

// ---------- Software flaws being exploited right now (CISA KEV catalog) ----------
export const KEV = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json";
export function parseKev(j, now = Date.now()) {
  const v = ((j && j.vulnerabilities) || []).map((x) => ({ id: x.cveID, vendor: x.vendorProject || "", product: x.product || "", name: String(x.vulnerabilityName || "").slice(0, 120), added: x.dateAdded || "", ransomware: /^known$/i.test(String(x.knownRansomwareCampaignUse || "").trim()) }))
    .filter((x) => x.id && /^\d{4}-\d{2}-\d{2}$/.test(x.added)).sort((a, b) => (a.added < b.added ? 1 : -1));
  if (!v.length) return null;
  const cut = iso(now - 30 * 864e5);
  return { total: v.length, last30: v.filter((x) => x.added >= cut).length, recent: v.slice(0, 12) };
}

// Fast sources every run; slow ones (advisories, markets, CISA) every 3 hours. `prev` keeps a source's last good value when it fails.
export async function collectWorld(fetchFn, prev = null, now = Date.now()) {
  const errors = [];
  const slow = !prev || !prev.slowAt || now - Date.parse(prev.slowAt) > 3 * 36e5;
  const day = (ms) => iso(ms);
  const gq = new URLSearchParams({ eventlist: "EQ;TC;FL;VO;DR;WF", fromDate: day(now - 10 * 864e5), toDate: day(now + 864e5), alertlevel: "Green;Orange;Red", pageSize: "100" });
  const iq = new URLSearchParams({ from: String(Math.floor(now / 1000) - 24 * 3600), until: String(Math.floor(now / 1000)), entityType: "country" });
  const cosd = day(now - 120 * 864e5);
  const fast = await Promise.all([
    settle(fetchHot(fetchFn, (prev || {}).hotAcc, now)),
    settle(getJSON(fetchFn, GDACS + "?" + gq, 15000)),
    settle(getJSON(fetchFn, IODA + "?" + iq, 15000)),
    settle(getJSON(fetchFn, MIL, 15000))
  ]);
  const slowR = slow ? await Promise.all([
    settle(getText(fetchFn, ADVISORIES, 15000, { Accept: "application/rss+xml, application/xml, text/xml" })),
    settle(getJSON(fetchFn, KEV, 20000)),
    ...MARKETS.map((m) => settle(getText(fetchFn, `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${m.fred}&cosd=${cosd}`)))
  ]) : null;
  const keep = (r, f, name, old) => { if (r && r.ok) { try { const v = f(r.v); if (v != null) return v; errors.push(name + ": empty"); } catch (e) { errors.push(name + ": parse"); } } else if (r) errors.push(name + ": " + r.err); return old ?? null; };
  const P = prev || {};
  const out = {
    t: new Date(now).toISOString(),
    hotspots: keep(fast[0], (h) => h.hotspots, "gdelt events", P.hotspots),
    hotAcc: fast[0].ok ? fast[0].v.acc : P.hotAcc || null,
    disasters: keep(fast[1], (j) => parseGdacs(j, now), "gdacs", P.disasters),
    outages: keep(fast[2], parseIoda, "ioda", P.outages),
    mil: keep(fast[3], parseMil, "adsb.lol", P.mil),
    advisories: P.advisories || null, kev: P.kev || null, markets: P.markets || {}, slowAt: P.slowAt || null,
    errors
  };
  if (slowR) {
    out.advisories = keep(slowR[0], parseAdvisories, "state dept", P.advisories);
    out.kev = keep(slowR[1], (j) => parseKev(j, now), "cisa kev", P.kev);
    const mk = {}; MARKETS.forEach((m, i) => { mk[m.id] = keep(slowR[2 + i], parseSeriesCSV, "fred " + m.fred, (P.markets || {})[m.id]); });
    out.markets = mk; out.slowAt = new Date(now).toISOString();
  }
  // country risk scores with a 24-hour change
  const scores = riskScores(out);
  out.riskHist = riskHistory(P.riskHist, out.t, scores);
  out.risk = withTrend(scores, out.riskHist, out.t).slice(0, 60);
  return out;
}

// ---------- Country briefing headlines (GDELT DOC API, 24 hours) ----------
export const countryQuery = (name) => "https://api.gdeltproject.org/api/v2/doc/doc?" + new URLSearchParams({ query: `"${name.replace(/"/g, "")}" (attack OR strike OR killed OR protest OR election OR crisis OR talks OR sanctions OR outage OR flood OR earthquake) sourcelang:english`, mode: "artlist", format: "json", maxrecords: "40", timespan: "24h", sort: "datedesc" });
export function parseCountryNews(j) {
  const seen = new Set(), out = [];
  for (const a of (j && j.articles) || []) {
    const title = String(a.title || "").replace(/\s+/g, " ").trim(), k = title.toLowerCase().slice(0, 60);
    if (!title || !/^https?:/.test(a.url || "") || seen.has(k)) continue; seen.add(k);
    const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/.exec(a.seendate || "");
    out.push({ title: title.slice(0, 160), url: a.url, domain: a.domain || "", seen: m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : null });
    if (out.length >= 12) break;
  }
  return out;
}
