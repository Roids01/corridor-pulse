// Shipping watch: chokepoint traffic, ship positions, energy prices, incidents and storms.
// Pure parsers plus fetch helpers, so everything can be tested outside Netlify.
import { getJSON, gdDate } from "./core.mjs";

// Each chokepoint: where it is, how to find it in IMF PortWatch (by name), and a box for AIS sampling.
// risk: a written note on the security picture, separate from the measured traffic. Update `riskAsOf` when you edit one.
export const RISK_AS_OF = "2026-11-05";
export const CHOKEPOINTS = [
  { id: "hormuz", name: "Strait of Hormuz", at: [56.45, 26.55], pw: /hormuz/i, box: [[25.6, 55.2], [27.2, 57.6]],
    risk: "watch", riskNote: "Military tension around Iran keeps insurance and freight premiums high.",
    facts: [["Oil + condensate", "~20 mb/d · 1/5 of world use"], ["LNG", "~1/5 of world trade"], ["Helium (Qatar)", "~1/3 of world supply"]] },
  { id: "malacca", name: "Strait of Malacca", at: [100.8, 2.9], pw: /malacca/i, box: [[1.0, 98.5], [4.5, 104.2]],
    risk: "normal", riskNote: "No unusual threats reported.",
    facts: [["Oil", "~23 mb/d · largest by volume"], ["Vessels", "80,000+ a year"]] },
  { id: "bab", name: "Bab el-Mandeb", at: [43.4, 12.6], pw: /mandeb/i, box: [[11.8, 42.6], [13.6, 44.2]],
    risk: "high", riskNote: "Attacks on merchant ships since late 2023; most large carriers still sail around Africa.",
    facts: [["Oil (2023)", "~8.7 mb/d"], ["Oil (2024)", "Roughly halved"]] },
  { id: "suez", name: "Suez Canal", at: [32.55, 30.4], pw: /suez/i, box: [[29.8, 32.2], [31.4, 32.7]],
    risk: "high", riskNote: "Open, but traffic stays low while the Red Sea is unsafe.",
    facts: [["World trade (pre-2023)", "~12%"], ["Toll revenue", "Under half of FY2023"]] },
  { id: "cape", name: "Cape of Good Hope", at: [18.5, -35.2], pw: /good hope/i, box: [[-36.5, 17.0], [-33.5, 21.0]],
    risk: "normal", riskNote: "Carrying the Asia–Europe traffic diverted from Suez.",
    facts: [["Shanghai → Rotterdam", "42–46 days vs. 30–32 via Suez"], ["Oil rerouted (2024)", "~9 mb/d"]] },
  { id: "panama", name: "Panama Canal", at: [-79.7, 9.1], pw: /panama/i, box: [[8.6, -80.2], [9.6, -79.3]],
    risk: "normal", riskNote: "Water levels in Gatun Lake set how many ships can pass.",
    facts: [["Seaborne trade", "~5%"], ["Transits", "~13,000 a year"]] },
  { id: "taiwan", name: "Taiwan Strait", at: [119.6, 24.2], pw: /taiwan/i, box: [[22.5, 118.0], [25.8, 121.2]],
    risk: "watch", riskNote: "Periodic military exercises near shipping lanes.",
    facts: [["Container fleet (2022)", "~half passed through"]] },
  { id: "turkish", name: "Turkish Straits", at: [29.05, 41.1], pw: /bosp|dardanel|turkish/i, box: [[40.0, 26.0], [41.4, 29.3]],
    risk: "watch", riskNote: "Black Sea war risk affects grain and oil exports.",
    facts: [["Oil", "~3.4 mb/d"], ["Grain", "Black Sea wheat, corn, sunflower oil"]] },
  { id: "danish", name: "Danish Straits", at: [11.0, 55.6], pw: /oresund|øresund|danish|great belt|kattegat/i, box: [[54.8, 10.4], [56.3, 13.0]],
    risk: "normal", riskNote: "Heavy Russian tanker traffic, including older uninsured ships.",
    facts: [["Oil", "~4.9 mb/d"]] },
  { id: "gibraltar", name: "Strait of Gibraltar", at: [-5.6, 35.95], pw: /gibraltar/i, box: [[35.6, -6.4], [36.3, -4.9]],
    risk: "normal", riskNote: "No unusual threats reported.",
    facts: [["Transits", "~100,000 a year"]] },
  { id: "dover", name: "Dover Strait", at: [1.45, 51.0], pw: /dover/i, box: [[50.6, 0.8], [51.4, 2.2]],
    risk: "normal", riskNote: "No unusual threats reported.",
    facts: [["Vessels", "400–500 a day"]] },
];
// Not a chokepoint: the AIS box for Boston Harbor and Chelsea Creek, for the local panel.
export const LOCAL_BOX = { id: "boston", name: "Boston Harbor", box: [[42.28, -71.08], [42.42, -70.88]] };

// ---------- IMF PortWatch (daily transit counts from satellite AIS) ----------
export const PW = "https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services/Daily_Chokepoints_Data/FeatureServer/0/query";
// Baseline: the last ten months before the Red Sea attacks began.
export const BASELINE = { from: "2023-01-01", to: "2023-10-31" };
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
export const pwDate = (v) => (typeof v === "number" ? iso(v) : String(v || "").slice(0, 10));

export function matchChokepoint(portname) {
  const c = CHOKEPOINTS.find((c) => c.pw.test(portname || ""));
  return c ? c.id : null;
}
// rows: PortWatch attribute objects -> { id: [{d, n, tk, ct, db}] } sorted by date
export function groupSeries(rows) {
  const out = {};
  for (const a of rows || []) {
    const id = matchChokepoint(a.portname); if (!id) continue;
    (out[id] = out[id] || []).push({ d: pwDate(a.date), n: +a.n_total || 0, tk: +a.n_tanker || 0, ct: +a.n_container || 0, db: +a.n_dry_bulk || 0 });
  }
  for (const id in out) {
    const byDay = new Map(); for (const r of out[id]) byDay.set(r.d, byDay.has(r.d) ? { ...r, n: byDay.get(r.d).n + r.n } : r);
    out[id] = [...byDay.values()].sort((a, b) => (a.d < b.d ? -1 : 1));
  }
  return out;
}
// stats rows -> { id: avg daily transits }
export function parseBaseline(j) {
  const out = {};
  for (const f of (j && j.features) || []) {
    const a = f.attributes || {}; const id = matchChokepoint(a.portname); const v = +a.avg_total;
    if (id && isFinite(v) && v > 0) out[id] = (out[id] || 0) + v;
  }
  return out;
}
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
// Traffic status from the measured counts: last 7 days vs. the 2023 baseline, and vs. the 28 days before.
export function trafficStatus(series, baseline) {
  if (!series || series.length < 7) return null;
  const last7 = mean(series.slice(-7).map((r) => r.n));
  const prev28 = mean(series.slice(-35, -7).map((r) => r.n));
  const vsBase = baseline ? last7 / baseline : null;
  const vsPrev = prev28 ? last7 / prev28 : null;
  let status = "normal";
  if (vsBase != null) {
    if (vsBase < 0.5) status = "disrupted"; else if (vsBase < 0.8) status = "reduced"; else if (vsBase > 1.3) status = "surge";
  }
  if (vsPrev != null && vsPrev < 0.7 && status !== "disrupted") status = vsPrev < 0.5 ? "disrupted" : "reduced";
  return { last7: Math.round(last7 * 10) / 10, baseline: baseline ? Math.round(baseline * 10) / 10 : null, vsBase, vsPrev, status, latest: series[series.length - 1].d };
}

async function pwPaged(fetchFn, params, max = 4) {
  const rows = []; let offset = 0;
  for (let i = 0; i < max; i++) {
    const q = new URLSearchParams({ ...params, resultOffset: String(offset), resultRecordCount: "2000", f: "json" });
    const j = await getJSON(fetchFn, PW + "?" + q, 15000);
    if (j.error) throw new Error("PortWatch: " + (j.error.message || "error"));
    const fs = j.features || []; rows.push(...fs.map((f) => f.attributes || {}));
    if (!j.exceededTransferLimit || !fs.length) break; offset += fs.length;
  }
  return rows;
}
export async function fetchPortwatch(fetchFn, days = 120, now = Date.now()) {
  return pwPaged(fetchFn, { where: `date >= DATE '${iso(now - days * 864e5)}'`, outFields: "portname,date,n_total,n_tanker,n_container,n_dry_bulk", orderByFields: "date", returnGeometry: "false" });
}
export async function fetchBaseline(fetchFn) {
  const q = new URLSearchParams({
    where: `date >= DATE '${BASELINE.from}' AND date <= DATE '${BASELINE.to}'`,
    outStatistics: JSON.stringify([{ statisticType: "avg", onStatisticField: "n_total", outStatisticFieldName: "avg_total" }]),
    groupByFieldsForStatistics: "portname", returnGeometry: "false", f: "json"
  });
  const j = await getJSON(fetchFn, PW + "?" + q, 15000);
  if (j.error) throw new Error("PortWatch baseline: " + (j.error.message || "error"));
  return parseBaseline(j);
}

// ---------- Energy prices (FRED public CSV, no key) ----------
export const PRICES = [
  { id: "brent", name: "Brent crude", unit: "$/barrel", fred: "DCOILBRENTEU", dp: 2 },
  { id: "heat", name: "NY Harbor heating oil", unit: "$/gallon", fred: "DHOILNYH", dp: 3 },
  { id: "jet", name: "Jet fuel (Gulf Coast)", unit: "$/gallon", fred: "DJFUELUSGULF", dp: 3 },
  { id: "gas", name: "Henry Hub natural gas", unit: "$/MMBtu", fred: "DHHNGSP", dp: 2 },
];
export function parsePriceCSV(text) {
  const pts = String(text || "").trim().split(/\r?\n/).slice(1).map((l) => l.split(","))
    .filter((r) => r.length >= 2 && /^\d{4}-\d{2}-\d{2}$/.test(r[0]) && isFinite(parseFloat(r[1]))).map((r) => [r[0], parseFloat(r[1])]);
  if (!pts.length) return null;
  const [d, v] = pts[pts.length - 1];
  const back = (days) => { const cut = iso(Date.parse(d) - days * 864e5); let p = null; for (const x of pts) { if (x[0] <= cut) p = x; else break; } return p ? (v / p[1] - 1) * 100 : null; };
  return { date: d, value: v, ch30: back(30), ch90: back(90), ch365: back(365), pts: pts.slice(-130) };
}

// ---------- Incidents ----------
// NGA Anti-Shipping Activity Messages: piracy, attacks, suspicious approaches, with positions.
export const ASAM = "https://msi.nga.mil/api/publications/asam?sort=date&output=json";
export function parseAsam(j, days = 180, now = Date.now()) {
  const list = Array.isArray(j) ? j : (j && (j.asam || j.asams || j.data || j.results)) || [];
  const cut = now - days * 864e5;
  return list.map((a) => {
    const ds = String(a.date || a.occurrenceDate || "").replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3");
    const t = Date.parse(ds);
    const lat = parseFloat(a.latitude ?? a.lat), lon = parseFloat(a.longitude ?? a.lon);
    return { t: isFinite(t) ? t : null, lat, lon, ref: a.reference || "", kind: a.hostility || a.hostilityType || "", victim: a.victim || "", text: String(a.description || "").replace(/\s+/g, " ").slice(0, 400) };
  }).filter((a) => a.t && a.t >= cut && isFinite(a.lat) && isFinite(a.lon)).sort((a, b) => b.t - a.t).slice(0, 60);
}
// Shipping news from GDELT, tagged with the chokepoint it mentions.
export const SHIP_QUERY = '("Strait of Hormuz" OR "Red Sea" OR "Bab el-Mandeb" OR "Suez Canal" OR "Panama Canal" OR "Strait of Malacca" OR "Taiwan Strait" OR "Black Sea" OR Bosphorus) (tanker OR "cargo ship" OR "container ship" OR vessel OR shipping OR freighter) sourcelang:english';
const TAGS = [["hormuz", /hormuz|persian gulf|gulf of oman/i], ["bab", /red sea|mandeb|houthi|gulf of aden|yemen/i], ["suez", /suez/i], ["panama", /panama/i], ["malacca", /malacca|singapore strait/i], ["taiwan", /taiwan/i], ["turkish", /black sea|bosph|bospor|dardanel/i]];
export const SHIP_RELEVANT = /tanker|ship|vessel|freight|cargo|shipping|strait|canal|port|navy|maritime|seiz|hijack|drone|missile|attack|transit|reroute|insurance/i;
export function filterShipNews(j) {
  const seen = new Set();
  return ((j && j.articles) || []).filter((a) => {
    const t = a.title || ""; const k = t.toLowerCase().replace(/[^a-z ]/g, "").slice(0, 60);
    if (!k || seen.has(k) || !SHIP_RELEVANT.test(t)) return false; seen.add(k); return true;
  }).slice(0, 25).map((a) => ({ title: a.title, url: a.url, domain: a.domain, seen: gdDate(a.seendate), tag: (TAGS.find(([, re]) => re.test(a.title)) || [null])[0] }));
}

// ---------- Storms ----------
export const NHC = "https://www.nhc.noaa.gov/CurrentStorms.json";
export const EONET_STORMS = "https://eonet.gsfc.nasa.gov/api/v3/events?category=severeStorms&status=open&limit=40";
export function parseNhc(j) {
  return ((j && j.activeStorms) || []).map((s) => ({
    name: s.name, kind: s.classification || "", wind: s.intensity != null ? +s.intensity : null, src: "NHC",
    lat: parseFloat(s.latitudeNumeric ?? s.latitude_numeric), lon: parseFloat(s.longitudeNumeric ?? s.longitude_numeric), t: s.lastUpdate || null
  })).filter((s) => isFinite(s.lat) && isFinite(s.lon));
}
export function parseEonetStorms(j) {
  return ((j && j.events) || []).map((e) => {
    const g = (e.geometry || []).filter((x) => x.type === "Point").slice(-1)[0];
    const wind = g && g.magnitudeUnit === "kts" ? +g.magnitudeValue : null;
    return g ? { name: e.title, kind: "Storm", wind, src: "NASA EONET", lon: +g.coordinates[0], lat: +g.coordinates[1], t: g.date, track: (e.geometry || []).filter((x) => x.type === "Point").slice(-12).map((x) => x.coordinates) } : null;
  }).filter(Boolean);
}
export function mergeStorms(a, b) {
  const out = [...a]; const key = (s) => String(s.name || "").toLowerCase().replace(/^(hurricane|tropical storm|typhoon|super typhoon|tropical depression|cyclone|tropical cyclone)\s+/, "").split(/\s/)[0];
  for (const s of b) if (!out.some((o) => key(o) === key(s))) out.push(s);
  return out;
}

// ---------- Panama Canal: Gatun Lake level (Panama Canal Authority) ----------
// The lake feeds the locks; when it runs low the canal cuts daily transits and ship drafts (as in 2023-24).
export const GATUN = "https://evtms-rpts.pancanal.com/eng/h2o/Download_Gatun_Lake_Water_Level_History.csv";
export const GATUN_LOW = 80; // feet: around this level the canal limited transits in 2023-24
export function decodeBytes(buf) {
  const b = new Uint8Array(buf);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder("utf-16le").decode(b.subarray(2));
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder("utf-16be").decode(b.subarray(2));
  if (b.length > 3 && b[1] === 0 && b[3] === 0) return new TextDecoder("utf-16le").decode(b);
  return new TextDecoder("utf-8").decode(b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf ? b.subarray(3) : b);
}
const toISO = (s) => {
  let m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(s); if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/.exec(s); if (m) return `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  m = /^(\d{1,2})[- ]([A-Za-z]{3})[a-z]*[- ](\d{4})/.exec(s);
  if (m) { const mo = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"].indexOf(m[2].toLowerCase()); if (mo >= 0) return `${m[3]}-${String(mo + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`; }
  return null;
};
// Reads whatever columns the file has: a date and a lake level in feet (Gatun normally runs 78-88 ft).
export function parseGatun(text) {
  const byDay = new Map();
  for (const line of String(text || "").split(/\r?\n/)) {
    const cells = line.split(/[,;\t]/).map((c) => c.trim().replace(/^"|"$/g, ""));
    const d = cells.map(toISO).find(Boolean); if (!d) continue;
    const v = cells.map((c) => parseFloat(c)).find((x, i) => isFinite(x) && x > 60 && x < 95 && !toISO(cells[i]));
    if (v != null) byDay.set(d, v);
  }
  const pts = [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  if (!pts.length) return null;
  const [date, ft] = pts[pts.length - 1];
  const at = (days) => { const cut = iso(Date.parse(date) - days * 864e5); let p = null; for (const x of pts) { if (x[0] <= cut) p = x; else break; } return p ? p[1] : null; };
  const yearAgo = at(365), m30 = at(30);
  return { date, ft, ch30: m30 != null ? ft - m30 : null, yearAgo, low: GATUN_LOW, status: ft < GATUN_LOW ? "low" : ft < GATUN_LOW + 2.5 ? "watch" : "normal", pts: pts.slice(-180) };
}
async function getDecoded(fetchFn, url, ms = 12000) {
  const r = await fetchFn(url, { signal: AbortSignal.timeout(ms), headers: { "User-Agent": "corridor-pulse (personal dashboard)" } });
  if (!r.ok) throw new Error("HTTP " + r.status + " " + url.split("?")[0]);
  return typeof r.arrayBuffer === "function" ? decodeBytes(await r.arrayBuffer()) : r.text();
}

const settle = async (p) => { try { return { ok: true, v: await p }; } catch (e) { return { ok: false, err: String(e.message || e) }; } };
async function getText(fetchFn, url, ms = 10000) {
  const r = await fetchFn(url, { signal: AbortSignal.timeout(ms), headers: { "User-Agent": "corridor-pulse (personal dashboard)" } });
  if (!r.ok) throw new Error("HTTP " + r.status + " " + url.split("?")[0]);
  return r.text();
}

// Everything except AIS. `prev` is the last saved snapshot, so a failed source keeps its old value.
export async function collectShipping(fetchFn, prev = null, now = Date.now()) {
  const errors = [];
  const needBase = !prev || !prev.baseline || !Object.keys(prev.baseline).length || now - Date.parse(prev.baselineAt || 0) > 7 * 864e5;
  const cosd = iso(now - 400 * 864e5);
  const gq = encodeURIComponent(SHIP_QUERY);
  // PortWatch and NGA publish once a day and throttle busy callers, so ask them every 6 hours
  const P0 = prev || {}, age = (t) => (t ? now - Date.parse(t) : Infinity);
  const needPw = age(P0.seriesAt) > 6 * 36e5 || !P0.series || !Object.keys(P0.series).length, needAsam = age(P0.asamAt) > 6 * 36e5 || !(P0.asam && P0.asam.length);
  const skip = Promise.resolve({ ok: true, v: null, skipped: true });
  const [pw, base, asam, nhc, eon, news, gat, ...px] = await Promise.all([
    needPw ? settle(fetchPortwatch(fetchFn, 120, now)) : skip,
    needBase ? settle(fetchBaseline(fetchFn)) : Promise.resolve({ ok: true, v: null }),
    needAsam ? settle(getJSON(fetchFn, ASAM, 15000)) : skip,
    settle(getJSON(fetchFn, NHC, 8000)),
    settle(getJSON(fetchFn, EONET_STORMS, 10000)),
    settle(getJSON(fetchFn, `https://api.gdeltproject.org/api/v2/doc/doc?query=${gq}&mode=artlist&format=json&maxrecords=75&timespan=3d&sort=datedesc`, 15000)),
    settle(getDecoded(fetchFn, GATUN)),
    ...PRICES.map((p) => settle(getText(fetchFn, `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${p.fred}&cosd=${cosd}`)))
  ]);
  const keep = (r, f, name, old) => { if (r.ok) { try { const v = f(r.v); if (v != null) return v; } catch (e) { errors.push(name + ": parse"); return old ?? null; } } else errors.push(name + ": " + r.err); return old ?? null; };

  const baseline = needBase ? keep(base, (v) => (Object.keys(v).length ? v : null), "portwatch baseline", prev && prev.baseline) || {} : prev.baseline;
  const series = pw.skipped ? P0.series || {} : keep(pw, (rows) => { const g = groupSeries(rows); return Object.keys(g).length ? g : null; }, "portwatch", prev && prev.series) || {};
  const seriesAt = !pw.skipped && pw.ok ? new Date(now).toISOString() : P0.seriesAt || null, asamAt = !asam.skipped && asam.ok ? new Date(now).toISOString() : P0.asamAt || null;
  const traffic = {};
  for (const c of CHOKEPOINTS) traffic[c.id] = trafficStatus(series[c.id], (baseline || {})[c.id]);
  const prices = {};
  PRICES.forEach((p, i) => { prices[p.id] = keep(px[i], parsePriceCSV, "fred " + p.fred, prev && prev.prices && prev.prices[p.id]); });
  const storms = mergeStorms(keep(nhc, parseNhc, "nhc", []) || [], keep(eon, parseEonetStorms, "eonet", []) || []);
  return {
    t: new Date(now).toISOString(),
    baseline: baseline || {}, baselineAt: needBase && base.ok && base.v && Object.keys(base.v).length ? new Date(now).toISOString() : (prev && prev.baselineAt) || null,
    series: Object.fromEntries(Object.entries(series).map(([k, v]) => [k, v.slice(-120)])),
    traffic, prices,
    asam: asam.skipped ? P0.asam || [] : keep(asam, (j) => parseAsam(j, 180, now), "asam", prev && prev.asam) || [],
    seriesAt, asamAt,
    news: keep(news, filterShipNews, "gdelt shipping", prev && prev.news) || [],
    storms,
    gatun: keep(gat, parseGatun, "gatun lake", prev && prev.gatun),
    errors
  };
}

// ---------- AIS sampling (Open Waters AIS, openwaters.io) ----------
// The /v0/stream endpoint speaks the protocol of aisstream.io, which this used until it shut down on December 31, 2026.
// A free personal token allows 2 streams at once and 400 square degrees; the boxes below add up to about 62.
export const AIS_URL = "wss://ais.openwaters.io/v0/stream";
// Open Waters refuses connections that don't say which app is calling and how to reach its owner.
export const AIS_USER_AGENT = "corridor-pulse/1.0 (+https://roidswarroom.netlify.app)";
export const AIS_WS_OPTIONS = { headers: { "User-Agent": AIS_USER_AGENT } };
// The one message that starts the stream; it has to be sent within 3 seconds of connecting.
export const aisSubscribe = (token) => JSON.stringify({ APIKey: token, BoundingBoxes: BOXES.map((b) => b.box), FilterMessageTypes: ["PositionReport", "ShipStaticData"] });
export const shipKind = (type) => { const t = +type; if (t >= 80 && t <= 89) return "tanker"; if (t >= 70 && t <= 79) return "cargo"; if (t >= 60 && t <= 69) return "passenger"; return t ? "other" : "unknown"; };
export const BOXES = [...CHOKEPOINTS.map((c) => ({ id: c.id, box: c.box })), LOCAL_BOX];
export const inBox = (b, lat, lon) => lat >= b[0][0] && lat <= b[1][0] && lon >= b[0][1] && lon <= b[1][1];

// Fold one stream message into the ships map and the type cache.
// `info` (optional) keeps each ship's destination, length and ETA for the Boston Harbor list.
export function foldAis(msg, ships, types, now = Date.now(), info = null) {
  const md = msg.MetaData || {}; const mmsi = String(md.MMSI || "");
  if (!mmsi) return;
  if (msg.MessageType === "ShipStaticData") {
    const s = (msg.Message || {}).ShipStaticData || {}; if (s.Type) types[mmsi] = +s.Type;
    if (info) { const dm = s.Dimension || {}, e = s.Eta || {}; const len = (+dm.A || 0) + (+dm.B || 0); info[mmsi] = { d: String(s.Destination || "").replace(/@+/g, "").trim().slice(0, 20), len: len || null, eta: e.Month ? `${String(e.Month).padStart(2, "0")}-${String(e.Day).padStart(2, "0")} ${String(e.Hour).padStart(2, "0")}:${String(e.Minute).padStart(2, "0")}` : null, at: now }; }
    return;
  }
  if (msg.MessageType !== "PositionReport") return;
  const p = (msg.Message || {}).PositionReport || {};
  const lat = +(md.latitude ?? md.Latitude ?? p.Latitude), lon = +(md.longitude ?? md.Longitude ?? p.Longitude);
  if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
  const box = (BOXES.find((b) => inBox(b.box, lat, lon)) || {}).id || null;
  ships.set(mmsi, { m: mmsi, lat: Math.round(lat * 1e4) / 1e4, lon: Math.round(lon * 1e4) / 1e4, sog: p.Sog != null ? Math.round(p.Sog * 10) / 10 : null, cog: p.Cog != null ? Math.round(p.Cog) : null, n: String(md.ShipName || "").trim().slice(0, 24), box, at: now });
}
export function summarizeAis(ships, types, info = null) {
  const list = [...ships.values()].map((s) => { const o = { ...s, k: shipKind(types[s.m]) }; const x = info && s.box === "boston" ? info[s.m] : null; if (x) { o.d = x.d; o.len = x.len; o.eta = x.eta; } return o; });
  const boxes = {};
  for (const b of BOXES) boxes[b.id] = { seen: 0, tanker: 0, cargo: 0, moving: 0 };
  for (const s of list) { const b = boxes[s.box]; if (!b) continue; b.seen++; if (s.k === "tanker") b.tanker++; if (s.k === "cargo") b.cargo++; if (s.sog > 1) b.moving++; }
  return { ships: list, boxes };
}
// Opens the stream, listens for `ms`, closes. WS is the ws package's WebSocket (the one built into Node can't send a User-Agent).
// A run that hears no ships always comes back with an error saying why, so it never passes for a quiet sea.
export function sampleAis(WS, token, ms = 18000, types = {}, info = {}) {
  return new Promise((resolve) => {
    const ships = new Map(); let err = null; let done = false;
    const ws = new WS(AIS_URL, AIS_WS_OPTIONS);
    const finish = () => { if (done) return; done = true; if (!ships.size && !err) err = `no ships heard in ${Math.round(ms / 1000)} seconds`; try { ws.close(); } catch (e) {} resolve({ ...summarizeAis(ships, types, info), types, info, error: err }); };
    const timer = setTimeout(finish, ms);
    ws.onopen = () => ws.send(aisSubscribe(token));
    ws.onmessage = async (ev) => {
      try {
        const raw = typeof ev.data === "string" ? ev.data : ev.data instanceof ArrayBuffer ? new TextDecoder().decode(ev.data) : typeof ev.data.text === "function" ? await ev.data.text() : String(ev.data);
        const m = JSON.parse(raw); if (m.error) { err = String(m.error); clearTimeout(timer); finish(); return; }
        foldAis(m, ships, types, Date.now(), info);
      } catch (e) {}
    };
    ws.onerror = (e) => { err = err || (e && e.message) || "connection error"; };
    ws.onclose = (e) => { clearTimeout(timer); if (!done && !err && e && e.code) err = `closed by the server (${e.code}${e.reason ? ": " + e.reason : ""})`; finish(); };
  });
}
// Keep the destination cache small: only what was heard in the last two days.
export function trimInfo(info, now = Date.now(), max = 4000) {
  const e = Object.entries(info || {}).filter(([, v]) => v && now - (v.at || 0) < 2 * 864e5).sort((a, b) => b[1].at - a[1].at).slice(0, max);
  return Object.fromEntries(e);
}
// Keep the type cache bounded.
export function trimTypes(types, max = 25000) {
  const k = Object.keys(types); if (k.length <= max) return types;
  return Object.fromEntries(k.slice(k.length - max).map((x) => [x, types[x]]));
}
export function appendAisHistory(hist, t, boxes, hours = 24 * 7) {
  const row = { t, c: Object.fromEntries(Object.entries(boxes).map(([k, v]) => [k, v.seen])) };
  const cut = Date.parse(t) - hours * 36e5;
  return [...(hist || []).filter((r) => Date.parse(r.t) >= cut), row];
}
