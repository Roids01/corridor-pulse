// Shared logic for the hourly collector. Pure functions plus a fetch helper, so
// it can be tested outside Netlify.

export const PLACES = [
  { id: "chelsea", name: "Chelsea", lat: 42.3918, lon: -71.0328 },
  { id: "lma", name: "Brigham Circle / LMA", lat: 42.3343, lon: -71.1043 }
];
export const ALERT_ROUTES = ["111", "Blue", "Green-E", "SL3", "112", "116"];
export const CONFLICT_QUERY = '(airstrike OR "missile strike" OR shelling OR "drone strike" OR "military offensive" OR "rocket attack") sourcelang:english';
const GD = "https://api.gdeltproject.org/api/v2/doc/doc";
const HISTORY_HOURS = 24 * 31;

const MINOR = ["ELEVATOR_CLOSURE", "ESCALATOR_CLOSURE", "ACCESS_ISSUE", "PARKING_CLOSURE", "PARKING_ISSUE", "FACILITY_ISSUE", "BIKE_ISSUE", "AMBER_ALERT", "POLICE_ACTION", "SUMMARY", "EXTRA_SERVICE", "SCHEDULE_CHANGE", "SERVICE_CHANGE", "STOP_MOVE", "STOP_MOVED", "TRACK_CHANGE", "CANCELLATION", "OTHER_EFFECT"];
const SEVERE = ["SUSPENSION", "SHUTTLE", "NO_SERVICE", "STATION_CLOSURE", "STOP_CLOSURE"];
const LONG = ["ONGOING", "UPCOMING", "ONGOING_UPCOMING"];
export const RELEVANT = /\b(air ?strikes?|missiles?|shell(ing|ed|s)?|drones?|rockets?|bomb(s|ing|ed)?|strikes?|attacks?|offensive|troops|soldiers|militar(y|ia)|war|clash(es)?|killed|fighting|artillery|invasion|ceasefire|frontline|insurgents?|militants?|gunmen)\b/i;
export const JUNK = /page \d+ of \d+|\bstocks?\b|\bshares\b|crude|oil price|box office|\bsports?\b/i;

export async function getJSON(fetchFn, url, ms = 8000, headers = {}) {
  const r = await fetchFn(url, { signal: AbortSignal.timeout(ms), headers: { Accept: "application/json", "User-Agent": "corridor-pulse (personal dashboard)", ...headers } });
  if (!r.ok) throw new Error("HTTP " + r.status + " " + url.split("?")[0]);
  return JSON.parse(await r.text());
}
export const gdDate = (s) => { const m = /^(\d{4})(\d{2})(\d{2})T?(\d{2})(\d{2})(\d{2})/.exec(s || ""); return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : null; };
const settle = async (p) => { try { return { ok: true, v: await p }; } catch (e) { return { ok: false, err: String(e.message || e) }; } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function summarizeAlerts(j) {
  const all = (j.data || []).map((a) => { const x = a.attributes || {}; return { effect: x.effect || "", sev: x.severity || 0, life: x.lifecycle }; });
  const main = all.filter((a) => !MINOR.includes(a.effect));
  const today = main.filter((a) => !LONG.includes(a.life));
  return { today: today.length, longTerm: main.length - today.length, severe: today.some((a) => SEVERE.includes(a.effect)) };
}
export function summarizeQuakes(j) {
  const qs = (j.features || []).map((f) => ({ ...(f.properties || {}), c: (f.geometry || {}).coordinates || [] })).filter((q) => q.mag != null);
  qs.sort((a, b) => b.mag - a.mag);
  return { count: qs.length, max: qs.length ? qs[0].mag : null };
}
export function parseKp(j) {
  const rows = Array.isArray(j) ? j : [];
  if (!rows.length) return null;
  if (Array.isArray(rows[0])) { const ki = rows[0].indexOf("Kp"); const v = parseFloat(rows[rows.length - 1][ki >= 0 ? ki : 1]); return isFinite(v) ? v : null; }
  const r = rows[rows.length - 1] || {}; const v = parseFloat(r.Kp ?? r.kp_index ?? r.estimated_kp); return isFinite(v) ? v : null;
}
export function filterArticles(j) {
  const seen = new Set();
  return (j.articles || []).filter((a) => {
    const t = a.title || ""; const k = t.toLowerCase().slice(0, 60);
    if (!k || seen.has(k) || !RELEVANT.test(t) || JUNK.test(t)) return false;
    seen.add(k); return true;
  }).slice(0, 20).map((a) => ({ title: a.title, url: a.url, domain: a.domain, country: a.sourcecountry, seen: gdDate(a.seendate) }));
}
export function parseTimeline(j) {
  const series = ((j.timeline || [])[0] || {}).data || [];
  const pts = series.map((d) => ({ t: gdDate(d.date), v: +d.value || 0 })).filter((p) => p.t);
  let ratio = null;
  if (pts.length > 8) {
    const recent = pts.slice(-Math.max(1, Math.round(pts.length / 7)));
    const avg = (a) => a.reduce((s, p) => s + p.v, 0) / a.length;
    ratio = avg(recent) / (avg(pts) || 1);
  }
  return { pts, ratio };
}

// Fetch every source once and build a snapshot. Missing sources come back as null.
export async function collect(fetchFn, { mbtaKey = "", gdeltPause = 5200 } = {}) {
  const t = new Date().toISOString();
  const mbq = new URLSearchParams({ "filter[route]": ALERT_ROUTES.join(","), "filter[datetime]": "NOW", "fields[alert]": "effect,severity,lifecycle" });
  if (mbtaKey) mbq.set("api_key", mbtaKey);
  // GDELT is slow and allows one request every 5 seconds: start the headlines now, alongside everything else
  const gq = encodeURIComponent(CONFLICT_QUERY);
  const artsP = settle(getJSON(fetchFn, `${GD}?query=${gq}&mode=artlist&format=json&maxrecords=100&timespan=24h&sort=datedesc`, 13000));
  const [alerts, quakes, kp, ...rest] = await Promise.all([
    settle(getJSON(fetchFn, "https://api-v3.mbta.com/alerts?" + mbq)),
    settle(getJSON(fetchFn, "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson")),
    settle(getJSON(fetchFn, "https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json")),
    ...PLACES.map((p) => settle(getJSON(fetchFn, `https://api.weather.gov/alerts/active?point=${p.lat.toFixed(4)},${p.lon.toFixed(4)}`, 8000, { Accept: "application/geo+json" }))),
    ...PLACES.map((p) => settle(getJSON(fetchFn, `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${p.lat}&longitude=${p.lon}&current=us_aqi`)))
  ]);
  const nwsR = rest.slice(0, PLACES.length), aqR = rest.slice(PLACES.length);
  const errors = [];
  const pick = (r, f, name) => { if (r.ok) { try { return f(r.v); } catch (e) { errors.push(name + ": parse"); return null; } } errors.push(name + ": " + r.err); return null; };

  const nwsEvents = nwsR.some((r) => r.ok) ? [...new Set(nwsR.filter((r) => r.ok).flatMap((r) => (r.v.features || []).map((f) => (f.properties || {}).event).filter(Boolean)))] : null;
  if (!nwsR.some((r) => r.ok)) errors.push("nws: " + nwsR[0].err);
  const aqis = aqR.filter((r) => r.ok).map((r) => (r.v.current || {}).us_aqi).filter((v) => v != null);

  const arts = await artsP;
  await wait(gdeltPause);
  const tl = await settle(getJSON(fetchFn, `${GD}?query=${gq}&mode=timelinevol&format=json&timespan=7d`, 10000));

  const articles = pick(arts, filterArticles, "gdelt articles");
  const timeline = pick(tl, parseTimeline, "gdelt timeline");
  return {
    t,
    transit: pick(alerts, summarizeAlerts, "mbta"),
    nws: nwsEvents,
    aqi: aqis.length ? Math.max(...aqis) : null,
    quakes: pick(quakes, summarizeQuakes, "usgs"),
    kp: pick(kp, parseKp, "kp"),
    conflict: articles || timeline ? { articles: articles || [], count: articles ? articles.length : null, ratio: timeline ? timeline.ratio : null, timeline: timeline ? timeline.pts : [] } : null,
    errors
  };
}

// Economic numbers for the simulator, from the BLS public API (no key; about 25 requests a day, so fetched once a day).
export const ECON_SERIES = { unemp: "LASST250000000000003", cpi: "CUURA103SA0", rent: "CUURA103SEHA" };
// FRED's public CSV download needs no key: the effective federal funds rate (monthly) and the 30-year mortgage average (weekly)
export const FRED = "https://fred.stlouisfed.org/graph/fredgraph.csv?id=";
export const FRED_SERIES = { rate: "FEDFUNDS", mort: "MORTGAGE30US" };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export function parseFredCSV(text, weekly = false) {
  const rows = String(text || "").trim().split(/\r?\n/).slice(1).map((l) => l.split(",")).filter((r) => r.length >= 2 && /^\d{4}-\d{2}-\d{2}$/.test(r[0]) && isFinite(parseFloat(r[1])));
  if (!rows.length) return null;
  const [d, v] = rows[rows.length - 1], [y, m, day] = d.split("-").map(Number);
  return { date: d, value: parseFloat(v), label: weekly ? "week of " + MONTHS[m - 1] + " " + day + ", " + y : MONTHS[m - 1] + " " + y };
}
async function getText(fetchFn, url, ms = 8000) {
  const r = await fetchFn(url, { signal: AbortSignal.timeout(ms), headers: { "User-Agent": "corridor-pulse (personal dashboard)" } });
  if (!r.ok) throw new Error("HTTP " + r.status + " " + url.split("?")[0]);
  return r.text();
}
export const BLS = "https://api.bls.gov/publicAPI/v1/timeseries/data/";
export function parseBLS(j, yoy = false) {
  const s = (((j || {}).Results || {}).series || [])[0];
  const d = ((s && s.data) || []).filter((x) => /^M(0[1-9]|1[0-2])$/.test(x.period) && x.value !== "-" && isFinite(parseFloat(x.value)));
  if (!d.length) return null;
  const last = d[0], v = parseFloat(last.value);
  const out = { year: +last.year, month: +last.period.slice(1), label: last.periodName + " " + last.year, value: v };
  if (yoy) { const prev = d.find((x) => +x.year === +last.year - 1 && x.period === last.period); out.change = prev ? (v / parseFloat(prev.value) - 1) * 100 : null; }
  return out;
}
export async function collectEcon(fetchFn) {
  const [u, c, rt, fr, mo] = await Promise.all([settle(getJSON(fetchFn, BLS + ECON_SERIES.unemp)), settle(getJSON(fetchFn, BLS + ECON_SERIES.cpi)), settle(getJSON(fetchFn, BLS + ECON_SERIES.rent)),
    settle(getText(fetchFn, FRED + FRED_SERIES.rate)), settle(getText(fetchFn, FRED + FRED_SERIES.mort))]);
  return { t: new Date().toISOString(), unemp: u.ok ? parseBLS(u.v) : null, cpi: c.ok ? parseBLS(c.v, true) : null, rent: rt.ok ? parseBLS(rt.v, true) : null,
    rate: fr.ok ? parseFredCSV(fr.v) : null, mort: mo.ok ? parseFredCSV(mo.v, true) : null, errors: [u, c, rt, fr, mo].filter((r) => !r.ok).map((r) => r.err) };
}

// One compact row per hour for trend charts.
export function historyRow(s) {
  const last = s.conflict && s.conflict.timeline.length ? s.conflict.timeline[s.conflict.timeline.length - 1].v : null;
  return {
    t: s.t,
    ta: s.transit ? s.transit.today : null,
    nws: s.nws ? s.nws.length : null,
    aqi: s.aqi,
    qc: s.quakes ? s.quakes.count : null,
    qm: s.quakes ? s.quakes.max : null,
    kp: s.kp,
    cc: s.conflict ? s.conflict.count : null,
    cv: last
  };
}
export function appendHistory(hist, row) {
  const out = (Array.isArray(hist) ? hist : []).filter((r) => r && r.t && r.t.slice(0, 13) !== row.t.slice(0, 13));
  out.push(row);
  return out.slice(-HISTORY_HOURS);
}
