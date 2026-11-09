// Home: the door-to-door commute against a usual day, the New England power grid, the garden (frost, soil,
// growing degree days), and the winter watch (snow emergencies, parking bans, street work and closures).
// Pure parsers plus one collect function, so it can be tested outside Netlify.
import { getJSON } from "./core.mjs";
import { htmlToText } from "./civic.mjs";
import { ckanRows } from "./ckan.mjs";
export { CKAN } from "./ckan.mjs";

const settle = async (p) => { try { return { ok: true, v: await p }; } catch (e) { return { ok: false, err: String(e.message || e) }; } };
async function getText(fetchFn, url, ms = 15000) {
  const r = await fetchFn(url, { signal: AbortSignal.timeout(ms), headers: { "User-Agent": "corridor-pulse (personal dashboard)", Accept: "text/html,application/xhtml+xml" } });
  if (!r.ok) throw new Error("HTTP " + r.status + " " + url.split("?")[0]);
  return r.text();
}
const median = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// Boston wall-clock parts without a time-zone library.
const NYF = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour12: false, weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
export function nyParts(ms) {
  const p = Object.fromEntries(NYF.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  const hour = +p.hour % 24;
  return { day: `${p.year}-${p.month}-${p.day}`, wd: p.weekday, weekend: p.weekday === "Sat" || p.weekday === "Sun", min: hour * 60 + +p.minute };
}

// ---------- Commute: Chelsea (Bellingham Square) to Brigham Circle and back ----------
// Route 111 to Haymarket, then the Green Line E. Times come from live MBTA predictions: "if you left now".
export const MBTA = "https://api-v3.mbta.com";
export const COMMUTE = {
  walkMin: 5,       // to the first stop
  transferMin: 4,   // Haymarket bus stop to the Green Line platform
  // each stop: a name to look for, and where it is, for when the MBTA names it differently
  work: [{ route: "111", dir: 1, from: /bellingham/i, fromAt: [42.3917, -71.0333], to: /haymarket/i, toAt: [42.3631, -71.0583] }, { route: "Green-E", dir: 0, from: /haymarket/i, fromAt: [42.3631, -71.0583], to: /brigham/i, toAt: [42.3343, -71.1043] }],
  home: [{ route: "Green-E", dir: 1, from: /brigham/i, fromAt: [42.3343, -71.1043], to: /haymarket/i, toAt: [42.3631, -71.0583] }, { route: "111", dir: 0, from: /haymarket/i, fromAt: [42.3631, -71.0583], to: /bellingham/i, toAt: [42.3917, -71.0333] }]
};
const mbq = (path, q, key) => MBTA + path + "?" + new URLSearchParams({ ...q, ...(key ? { api_key: key } : {}) });
// a stop by name if one matches, otherwise the stop on the route nearest the place (within 700 m)
export function pickStopFrom(list, re, at) {
  const byName = list.find((s) => re.test(s.name)); if (byName) return byName.id;
  if (!at) return null;
  let best = null, bd = Infinity;
  for (const s of list) { if (!isFinite(s.lat) || !isFinite(s.lon)) continue; const dy = (s.lat - at[0]) * 111000, dx = (s.lon - at[1]) * 111000 * Math.cos(at[0] * Math.PI / 180), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = s; } }
  return best && bd <= 700 ? best.id : null;
}
export function pickStop(j, re) { const s = ((j && j.data) || []).find((x) => re.test((x.attributes || {}).name || "")); return s ? s.id : null; }
// predictions at one stop: trip id -> time (departure for the boarding stop, arrival for the alighting stop)
export function predTimes(j, kind) {
  const out = new Map();
  for (const p of (j && j.data) || []) {
    const a = p.attributes || {}, trip = ((p.relationships || {}).trip || {}).data;
    const t = Date.parse(kind === "dep" ? a.departure_time || a.arrival_time : a.arrival_time || a.departure_time);
    if (trip && isFinite(t)) out.set(trip.id, t);
  }
  return out;
}
// First trip leaving at or after `after` that also has a time at the far stop.
export function catchLeg(dep, arr, after) {
  let best = null;
  for (const [trip, t] of dep) { const a = arr.get(trip); if (t >= after && a && a > t && (!best || t < best.dep)) best = { trip, dep: t, arr: a }; }
  return best;
}
export function planTrip(legs, now, cfg = COMMUTE) {
  let t = now + cfg.walkMin * 6e4; const used = [];
  for (let i = 0; i < legs.length; i++) {
    const L = catchLeg(legs[i].dep, legs[i].arr, t);
    if (!L) return null;
    used.push({ route: legs[i].route, dep: L.dep, arr: L.arr });
    t = L.arr + (i < legs.length - 1 ? cfg.transferMin * 6e4 : 0);
  }
  return { min: Math.round((t - now) / 6e4), legs: used };
}
// The usual trip at this time of day: the median of past samples on the same kind of day (weekday or weekend)
// within half an hour of now, not counting today. Needs at least three samples.
export function usualFor(hist, key, now) {
  const p = nyParts(now); const vals = [];
  for (const r of hist || []) {
    if (r[key] == null) continue; const q = nyParts(Date.parse(r.t));
    if (q.day === p.day || q.weekend !== p.weekend) continue;
    if (Math.abs(q.min - p.min) <= 30) vals.push(r[key]);
  }
  return vals.length >= 3 ? Math.round(median(vals)) : null;
}
export function appendCommute(hist, row, days = 28) {
  const cut = Date.parse(row.t) - days * 864e5;
  return [...(hist || []).filter((r) => Date.parse(r.t) >= cut), row];
}
// How dependable the trip is, by hour of a weekday: the typical time, a bad day (the 90th percentile), and how often
// the trip ran within 5 minutes of typical, over the last four weeks of samples.
export function reliability(hist, key) {
  const by = Array.from({ length: 24 }, () => []);
  for (const r of hist || []) { if (r[key] == null) continue; const q = nyParts(Date.parse(r.t)); if (!q.weekend) by[Math.floor(q.min / 60)].push(r[key]); }
  const pct = (a, p) => { const v = a.slice().sort((x, y) => x - y); return v[Math.min(v.length - 1, Math.floor(p * v.length))]; };
  return by.map((a, h) => { if (a.length < 4) return null; const med = Math.round(median(a)); return { h, n: a.length, typical: med, bad: Math.round(pct(a, 0.9)), onTime: Math.round((100 * a.filter((x) => x <= med + 5).length) / a.length) }; }).filter(Boolean);
}
// A day's shape: the typical trip for each hour of the day (weekday or weekend like today), for the small chart.
export function usualCurve(hist, key, now) {
  const p = nyParts(now); const by = Array.from({ length: 24 }, () => []);
  for (const r of hist || []) { if (r[key] == null) continue; const q = nyParts(Date.parse(r.t)); if (q.weekend === p.weekend && q.day !== p.day) by[Math.floor(q.min / 60)].push(r[key]); }
  return by.map((a) => (a.length >= 2 ? Math.round(median(a)) : null));
}
export async function fetchCommute(fetchFn, stops, key, now = Date.now()) {
  const S = {}; for (const [k, v] of Object.entries(stops || {})) if (Array.isArray(v) && v.length && v[0].lat != null) S[k] = v; // older caches had no locations
  const need = [...new Set([...COMMUTE.work, ...COMMUTE.home].map((l) => l.route + ":" + l.dir))].filter((k) => !S[k]);
  for (const k of need) { const [route, dir] = k.split(":"); S[k] = await getJSON(fetchFn, mbq("/stops", { "filter[route]": route, "filter[direction_id]": dir, "fields[stop]": "name,latitude,longitude" }, key), 10000).then((j) => (j.data || []).map((x) => ({ id: x.id, name: (x.attributes || {}).name || "", lat: +(x.attributes || {}).latitude, lon: +(x.attributes || {}).longitude }))); }
  const idOf = (route, dir, re, at) => pickStopFrom(S[route + ":" + dir] || [], re, at);
  const out = {};
  for (const way of ["work", "home"]) {
    const legs = [];
    for (const L of COMMUTE[way]) {
      const from = idOf(L.route, L.dir, L.from, L.fromAt), to = idOf(L.route, L.dir, L.to, L.toAt);
      if (!from || !to) throw new Error(`MBTA stops not found for ${L.route} (${(S[L.route + ":" + L.dir] || []).length} stops listed)`);
      const q = (stop) => getJSON(fetchFn, mbq("/predictions", { "filter[route]": L.route, "filter[direction_id]": String(L.dir), "filter[stop]": stop, "fields[prediction]": "arrival_time,departure_time" }, key), 10000);
      const [a, b] = await Promise.all([q(from), q(to)]);
      legs.push({ route: L.route, dep: predTimes(a, "dep"), arr: predTimes(b, "arr") });
    }
    out[way] = planTrip(legs, now);
  }
  return { stops: S, trips: out };
}

// ---------- New England power grid (ISO New England) ----------
export const ISONE = "https://www.iso-ne.com/ws/wsclient";
const FUEL = { NaturalGas: "gas", Nuclear: "nuclear", Hydro: "hydro", Wind: "wind", Solar: "solar", Oil: "oil", Coal: "coal", Wood: "wood", Refuse: "refuse", LandfillGas: "landfill gas", Other: "other" };
export function isoneBody(now = Date.now()) {
  const p = nyParts(now); const [y, m, d] = p.day.split("-");
  return new URLSearchParams({ _nstmp_formDate: String(now), _nstmp_startDate: `${m}/${d}/${y}`, _nstmp_endDate: `${m}/${d}/${y}`, _nstmp_twodays: "false", _nstmp_showtwodays: "false", _nstmp_chartTitle: "Fuel Mix Graph", _nstmp_requestType: "genfuelmix", _nstmp_fuelType: "all", _nstmp_height: "250" }).toString();
}
export function parseFuelMix(j) {
  const rows = (Array.isArray(j) ? (j[0] || {}).data : (j || {}).data) || [];
  const pts = rows.map((r) => {
    const mix = {}; let total = 0;
    for (const [k, v] of Object.entries(r)) { const name = FUEL[k]; const mw = +v; if (!name || !isFinite(mw) || mw <= 0) continue; mix[name] = (mix[name] || 0) + mw; total += mw; }
    return { t: Date.parse(r.BeginDate), mix, total };
  }).filter((p) => isFinite(p.t) && p.total > 0).sort((a, b) => a.t - b.t);
  if (!pts.length) return null;
  const last = pts[pts.length - 1];
  const mix = Object.entries(last.mix).map(([k, mw]) => ({ k, mw: Math.round(mw), pct: Math.round((mw / last.total) * 1000) / 10 })).sort((a, b) => b.mw - a.mw);
  const clean = ["nuclear", "hydro", "wind", "solar"].reduce((s, k) => s + (last.mix[k] || 0), 0);
  return { t: new Date(last.t).toISOString(), total: Math.round(last.total), mix, cleanPct: Math.round((clean / last.total) * 100), oilPct: Math.round(((last.mix.oil || 0) / last.total) * 1000) / 10, series: pts.filter((_, i) => i % 3 === 0 || i === pts.length - 1).map((p) => [p.t, Math.round(p.total), Math.round(p.mix.gas || 0)]), src: "ISO New England" };
}
// Optional fallback and demand: EIA's hourly grid data (free key, EIA_API_KEY).
export const EIA = "https://api.eia.gov/v2/electricity/rto/";
export function parseEiaDemand(j) {
  const rows = (((j || {}).response || {}).data || []).map((r) => ({ t: r.period, v: +r.value })).filter((r) => isFinite(r.v)).sort((a, b) => (a.t < b.t ? -1 : 1));
  if (!rows.length) return null;
  const last = rows[rows.length - 1], dayAgo = rows.length > 24 ? rows[rows.length - 25] : null;
  return { mw: Math.round(last.v), at: last.t, vsYesterday: dayAgo ? Math.round(((last.v - dayAgo.v) / dayAgo.v) * 100) : null, peak24: Math.round(Math.max(...rows.slice(-24).map((r) => r.v))) };
}
async function fetchGrid(fetchFn, env, now) {
  const post = (cookie) => fetchFn(ISONE, { method: "POST", signal: AbortSignal.timeout(15000), headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", "X-Requested-With": "XMLHttpRequest", Accept: "application/json", "User-Agent": "Mozilla/5.0 (corridor-pulse personal dashboard)", ...(cookie ? { Cookie: cookie } : {}) }, body: isoneBody(now) });
  let r = await post();
  if (!r.ok) { // ISO New England sometimes wants the session cookie its own pages set first
    const home = await fetchFn("https://www.iso-ne.com/isoexpress/", { signal: AbortSignal.timeout(10000) });
    const ck = (home.headers.get("set-cookie") || "").split(/,(?=[^ ;]+=)/).map((c) => c.split(";")[0]).join("; ");
    r = await post(ck);
  }
  if (!r.ok) throw new Error("iso-ne HTTP " + r.status);
  return parseFuelMix(JSON.parse(await r.text()));
}

// ---------- Garden (Open-Meteo, free) ----------
export const GARDEN = { lat: 42.3918, lon: -71.0328, seasonStart: "04-01", avgFirstFrost: "11-10", avgLastFrost: "04-10" };
export const OM = "https://api.open-meteo.com/v1/forecast";
export const OMA = "https://archive-api.open-meteo.com/v1/archive";
const omQ = { latitude: GARDEN.lat, longitude: GARDEN.lon, temperature_unit: "fahrenheit", wind_speed_unit: "mph", precipitation_unit: "inch", timezone: "America/New_York" };
export const omForecastUrl = () => OM + "?" + new URLSearchParams({ ...omQ, current: "temperature_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation,is_day,relative_humidity_2m", hourly: "temperature_2m,soil_temperature_6cm,soil_moisture_3_to_9cm", daily: "temperature_2m_min,temperature_2m_max,precipitation_sum,snowfall_sum,sunrise,sunset", forecast_days: "7" });
export const omArchiveUrl = (now) => { const p = nyParts(now); const y = p.day.slice(0, 4); const start = `${y}-${GARDEN.seasonStart}`; const end = new Date(now - 2 * 864e5).toISOString().slice(0, 10); return end > start ? OMA + "?" + new URLSearchParams({ ...omQ, start_date: start, end_date: end, daily: "temperature_2m_max,temperature_2m_min,precipitation_sum" }) : null; };
export const frostLevel = (f) => (f == null ? null : f <= 28 ? "hard freeze" : f <= 32 ? "frost" : f <= 36 ? "frost possible" : null);
// Growing degree days, base 50°F with the usual 86°F cap.
export const gdd = (hi, lo) => Math.max(0, (Math.min(hi, 86) + Math.max(Math.min(lo, 86), 50)) / 2 - 50);
const WMO = { 0: "Clear", 1: "Mostly clear", 2: "Partly cloudy", 3: "Cloudy", 45: "Fog", 48: "Fog", 51: "Drizzle", 53: "Drizzle", 55: "Drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain", 66: "Freezing rain", 67: "Freezing rain", 71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains", 80: "Showers", 81: "Showers", 82: "Heavy showers", 85: "Snow showers", 86: "Snow showers", 95: "Thunderstorm", 96: "Thunderstorm", 99: "Thunderstorm" };
export const wmoText = (c) => WMO[c] || "—";
export function parseGarden(fc, arch, now = Date.now()) {
  if (!fc || !fc.hourly || !fc.daily) return null;
  const H = fc.hourly, D = fc.daily;
  const off = fc.utc_offset_seconds != null ? fc.utc_offset_seconds : -18000; // times come back in Boston local time
  const ht = (H.time || []).map((t) => Date.parse(t + ":00Z") - off * 1000);
  const idx = ht.map((t, i) => [t, i]).filter(([t]) => t >= now - 36e5 && t <= now + 18 * 36e5).map(([, i]) => i);
  const temps = idx.map((i) => H.temperature_2m[i]).filter((v) => v != null);
  const tonight = temps.length ? Math.round(Math.min(...temps)) : null;
  const soilNow = idx.length ? H.soil_temperature_6cm[idx[0]] : null;
  const days = (D.time || []).map((d, i) => ({ d, lo: D.temperature_2m_min[i], hi: D.temperature_2m_max[i], rain: D.precipitation_sum ? D.precipitation_sum[i] : null, snow: D.snowfall_sum ? D.snowfall_sum[i] : null }));
  const nextFrost = days.slice(1).find((x) => x.lo != null && x.lo <= 32) || null;
  let season = null;
  if (arch && arch.daily && arch.daily.time) {
    const A = arch.daily; let g = 0, rain = 0;
    A.time.forEach((_, i) => { if (A.temperature_2m_max[i] != null && A.temperature_2m_min[i] != null) g += gdd(A.temperature_2m_max[i], A.temperature_2m_min[i]); rain += A.precipitation_sum[i] || 0; });
    season = { since: A.time[0], gdd: Math.round(g), rain: Math.round(rain * 10) / 10 };
  }
  const c = fc.current || {};
  return {
    tonight, tonightLevel: frostLevel(tonight), soil: soilNow != null ? Math.round(soilNow) : null,
    nextFrost: nextFrost ? { d: nextFrost.d, lo: Math.round(nextFrost.lo) } : null,
    days: days.map((x) => ({ d: x.d, lo: x.lo != null ? Math.round(x.lo) : null, hi: x.hi != null ? Math.round(x.hi) : null, rain: x.rain, snow: x.snow })),
    sunrise: D.sunrise ? D.sunrise[0] : null, sunset: D.sunset ? D.sunset[0] : null, season,
    now: c.temperature_2m != null ? { f: Math.round(c.temperature_2m), feels: c.apparent_temperature != null ? Math.round(c.apparent_temperature) : null, sky: wmoText(c.weather_code), code: c.weather_code, wind: c.wind_speed_10m != null ? Math.round(c.wind_speed_10m) : null, rain: c.precipitation || 0, day: c.is_day === 1, rh: c.relative_humidity_2m ?? null } : null
  };
}

// ---------- Winter watch: snow emergencies, parking bans, street work ----------
// The cities don't publish these as data, so we read their pages: Chelsea's news list and Boston's home page
// (which carries a banner during a snow emergency). A line is kept for four days after we first see it.
export const SNOW_PAGES = [
  { id: "chelsea", name: "Chelsea", url: "https://www.chelseama.gov/news.php" },
  { id: "boston", name: "Boston", url: "https://www.boston.gov/" }
];
const SNOW = /snow emergency|parking ban|winter parking|snow removal|plow/i;
const LIFT = /\b(lift(ed)?|end(s|ed)?|rescind(ed)?|over|resume[sd]?)\b/i;
const CLOSURE = /road closures?|street closures?|closed to (traffic|vehicles)|detours?|water main|paving|road work|roadwork|lane closures?|bridge (closure|work)|traffic advisory/i;
export function scanNotices(text, prevSeen = {}, now = Date.now(), keepDays = 4) {
  const seen = {}, snow = [], street = [];
  const lines = String(text || "").split("\n").map((l) => l.trim()).filter((l) => l.length >= 12 && l.length <= 220);
  for (const l of lines) {
    const isSnow = SNOW.test(l), isSt = CLOSURE.test(l);
    if (!isSnow && !isSt) continue;
    const k = l.toLowerCase().slice(0, 120);
    const first = prevSeen[k] || now; seen[k] = first;
    if (now - first > keepDays * 864e5) continue;
    if (isSnow) snow.push({ text: l, first: new Date(first).toISOString(), lifted: LIFT.test(l) });
    else street.push({ text: l, first: new Date(first).toISOString() });
  }
  // newest notice decides: a "lifted" line on top means the ban is over
  const top = snow[0] || null;
  return { seen, snow: snow.slice(0, 6), street: street.slice(0, 8), active: !!(top && !top.lifted) };
}
export const WINTER_WX = /winter|snow|blizzard|ice|freez|sleet|wind chill|cold|frost/i;
export function parseWinterAlerts(j) {
  return (((j || {}).features) || []).map((f) => f.properties || {}).filter((p) => WINTER_WX.test(p.event || "")).map((p) => ({ event: p.event, ends: p.ends || p.expires || null, headline: String(p.headline || "").slice(0, 200) }));
}
// Boston street work and closures near the corridor, from data.boston.gov (CKAN). The dataset's columns
// have changed over the years, so fields are found by name.
export const STREETS = /huntington|tremont|brigham|francis|longwood|fenwood|mission|parker hill|heath|south huntington|columbus|ruggles|louis prang|avenue louis pasteur|brookline ave|park dr|fenway|boylston|congress|cambridge st|new chardon|haymarket|north washington|sudbury|chelsea st|meridian|bennington|maverick/i;
export function pickField(row, ...res) { for (const re of res) { const k = Object.keys(row).find((x) => re.test(x)); if (k && row[k] != null && row[k] !== "") return row[k]; } return null; }
export function parseWorkZones(rows) {
  return (rows || []).map((r) => {
    const where = String(pickField(r, /^(street|location|address|street_name|work_?location)$/i, /street|location|address/i) || "");
    const what = String(pickField(r, /^(description|work_?type|type|work_?description|reason)$/i, /desc|type|work/i) || "");
    const from = pickField(r, /^(start_?date|begin|start)$/i, /start|begin|from/i), to = pickField(r, /^(end_?date|expires?|end)$/i, /end|expir|to_date/i);
    return { where: where.slice(0, 90), what: what.slice(0, 90), from: from ? String(from).slice(0, 10) : null, to: to ? String(to).slice(0, 10) : null };
  }).filter((z) => z.where && STREETS.test(z.where));
}


export async function collectHome(fetchFn, prev = null, env = {}, now = Date.now(), hist = []) {
  const P = prev || {}, errors = [];
  const age = (t) => (t ? now - Date.parse(t) : Infinity);
  const needArch = age(P.archAt) > 12 * 36e5, needSnow = age(P.snowAt) > 30 * 6e4, needWork = age(P.workAt) > 6 * 36e5, needDemand = !!env.EIA_API_KEY && age(P.demandAt) > 60 * 6e4;
  const [com, grid, fc, arch, wx, demand] = await Promise.all([
    settle(fetchCommute(fetchFn, P.stops, env.MBTA_API_KEY || "", now)),
    settle(fetchGrid(fetchFn, env, now)),
    settle(getJSON(fetchFn, omForecastUrl(), 12000)),
    needArch && omArchiveUrl(now) ? settle(getJSON(fetchFn, omArchiveUrl(now), 20000)) : Promise.resolve({ ok: true, v: null }),
    needSnow ? settle(getJSON(fetchFn, "https://api.weather.gov/alerts/active?point=42.3918,-71.0328", 10000, { Accept: "application/geo+json" })) : Promise.resolve({ ok: true, v: null }),
    needDemand ? settle(getJSON(fetchFn, EIA + "region-data/data/?" + new URLSearchParams({ api_key: env.EIA_API_KEY, frequency: "hourly", "data[0]": "value", "facets[respondent][]": "ISNE", "facets[type][]": "D", "sort[0][column]": "period", "sort[0][direction]": "desc", length: "50" }), 15000)) : Promise.resolve({ ok: true, v: null })
  ]);
  // commute
  let commute = P.commute || null, stops = P.stops || null, row = null;
  if (com.ok) {
    stops = com.v.stops; const tr = com.v.trips;
    row = { t: new Date(now).toISOString(), w: tr.work ? tr.work.min : null, h: tr.home ? tr.home.min : null };
    const H = [...hist, row];
    commute = { t: row.t, work: tr.work, home: tr.home, usualWork: usualFor(hist, "w", now), usualHome: usualFor(hist, "h", now), curveWork: usualCurve(H, "w", now), curveHome: usualCurve(H, "h", now), samples: hist.length };
  } else errors.push("mbta commute: " + com.err);
  // grid
  let gridOut = P.grid || null;
  if (grid.ok && grid.v) gridOut = grid.v; else errors.push("iso-ne: " + (grid.err || "empty"));
  let dem = P.demand || null, demandAt = P.demandAt || null;
  if (needDemand) { if (demand.ok && demand.v) { dem = parseEiaDemand(demand.v); demandAt = new Date(now).toISOString(); } else if (!demand.ok) errors.push("eia: " + demand.err); }
  // garden
  let archive = P.archive || null, archAt = P.archAt || null;
  if (needArch) { if (arch.ok && arch.v) { archive = arch.v; archAt = new Date(now).toISOString(); } else if (!arch.ok) errors.push("open-meteo archive: " + arch.err); }
  let garden = P.garden || null;
  if (fc.ok) garden = parseGarden(fc.v, archive, now); else errors.push("open-meteo: " + fc.err);
  // winter watch
  let winter = P.winter || null, snowAt = P.snowAt || null, seen = P.seen || {};
  if (needSnow) {
    const pages = await Promise.all(SNOW_PAGES.map((p) => settle(getText(fetchFn, p.url))));
    const out = { places: {}, alerts: wx.ok && wx.v ? parseWinterAlerts(wx.v) : (winter && winter.alerts) || [] };
    if (!wx.ok) errors.push("nws winter: " + wx.err);
    const nextSeen = {};
    SNOW_PAGES.forEach((p, i) => {
      const r = pages[i];
      if (!r.ok) { errors.push(p.name.toLowerCase() + " notices: " + r.err); out.places[p.id] = (winter && winter.places && winter.places[p.id]) || null; Object.assign(nextSeen, Object.fromEntries(Object.entries(seen).filter(([k]) => k.startsWith(p.id + "|")))); return; }
      const sub = Object.fromEntries(Object.entries(seen).filter(([k]) => k.startsWith(p.id + "|")).map(([k, v]) => [k.slice(p.id.length + 1), v]));
      const s = scanNotices(htmlToText(r.v), sub, now);
      for (const [k, v] of Object.entries(s.seen)) nextSeen[p.id + "|" + k] = v;
      out.places[p.id] = { name: p.name, url: p.url, active: s.active, snow: s.snow, street: s.street };
    });
    winter = { ...out, work: (winter && winter.work) || [] }; seen = nextSeen; snowAt = new Date(now).toISOString();
  }
  let workAt = P.workAt || null;
  if (needWork) {
    const w = await settle(ckanRows(fetchFn, ["public-works-active-work-zones", "public-works-active-work-zones1"]));
    if (w.ok) { winter = { ...(winter || { places: {}, alerts: [] }), work: parseWorkZones(w.v).slice(0, 25) }; workAt = new Date(now).toISOString(); } else errors.push("boston work zones: " + w.err);
  }
  return { snap: { t: new Date(now).toISOString(), commute, stops, grid: gridOut, demand: dem, demandAt, garden, archive, archAt, winter, snowAt, seen, workAt, errors }, row };
}
