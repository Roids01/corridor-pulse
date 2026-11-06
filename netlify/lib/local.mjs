// Live local data for the corridor: Boston Harbor tide, Bluebikes, planes around Logan, river gauges, Boston 311.
// Pure parsers plus one collect function, so it can be tested outside Netlify.
import { getJSON } from "./core.mjs";

export const ANCHORS = [
  { id: "chelsea", name: "Chelsea", lat: 42.3918, lon: -71.0328 },
  { id: "maverick", name: "Maverick", lat: 42.3691, lon: -71.0395 },
  { id: "downtown", name: "Downtown", lat: 42.3555, lon: -71.0605 },
  { id: "lma", name: "Brigham Circle / LMA", lat: 42.3343, lon: -71.1043 }
];
const R = 6371e3, rad = (d) => (d * Math.PI) / 180;
export const meters = (a, b) => { const dp = rad(b.lat - a.lat), dl = rad(b.lon - a.lon); const x = Math.sin(dp / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dl / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
const ymd = (ms) => iso(ms).replace(/-/g, "");

// ---------- Boston Harbor tide (NOAA CO-OPS station 8443970) ----------
export const TIDE_STATION = "8443970";
// National Weather Service coastal flood stages for the Boston gauge, feet above mean lower low water (approximate).
export const FLOOD_FT = { minor: 12.5, moderate: 14.0, major: 15.0 };
const CO = "https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?application=corridor-pulse&station=" + TIDE_STATION + "&datum=MLLW&units=english&time_zone=gmt&format=json";
const coTime = (s) => Date.parse(String(s).replace(" ", "T") + ":00Z");
export function floodLevel(ft) { return ft == null ? null : ft >= FLOOD_FT.major ? "major" : ft >= FLOOD_FT.moderate ? "moderate" : ft >= FLOOD_FT.minor ? "minor" : null; }
export function parseTide(obs, pred, now = Date.now()) {
  const pts = ((obs && obs.data) || []).map((d) => [coTime(d.t), parseFloat(d.v)]).filter((p) => isFinite(p[0]) && isFinite(p[1]));
  const hl = ((pred && pred.predictions) || []).map((p) => ({ t: coTime(p.t), ft: parseFloat(p.v), type: p.type === "H" ? "high" : "low" })).filter((p) => isFinite(p.t) && isFinite(p.ft));
  if (!pts.length && !hl.length) return null;
  const last = pts[pts.length - 1] || null;
  const next = hl.filter((p) => p.t > now).slice(0, 4);
  const nextHigh = next.find((p) => p.type === "high") || null;
  const trend = pts.length > 10 ? (last[1] > pts[pts.length - 11][1] ? "rising" : "falling") : null;
  return {
    t: last ? new Date(last[0]).toISOString() : null, ft: last ? Math.round(last[1] * 100) / 100 : null, trend,
    flood: floodLevel(last && last[1]), next, nextHigh, nextHighFlood: floodLevel(nextHigh && nextHigh.ft), stages: FLOOD_FT,
    pts: pts.filter((_, i) => i % 3 === 0).map((p) => [p[0], Math.round(p[1] * 100) / 100])
  };
}

// ---------- Bluebikes (GBFS) ----------
export const GBFS = "https://gbfs.bluebikes.com/gbfs/en/";
export function parseBikes(info, status, radius = 900) {
  const st = new Map((((status || {}).data || {}).stations || []).map((s) => [String(s.station_id), s]));
  const out = [];
  for (const s of ((info || {}).data || {}).stations || []) {
    const p = { lat: +s.lat, lon: +s.lon }; if (!isFinite(p.lat) || !isFinite(p.lon)) continue;
    const near = ANCHORS.map((a) => ({ a, d: meters(a, p) })).sort((x, y) => x.d - y.d)[0];
    if (!near || near.d > radius) continue;
    const x = st.get(String(s.station_id)) || {};
    out.push({ id: String(s.station_id), name: s.name, lat: p.lat, lon: p.lon, near: near.a.id, m: Math.round(near.d), bikes: +x.num_bikes_available || 0, ebikes: +x.num_ebikes_available || 0, docks: +x.num_docks_available || 0, cap: +s.capacity || null, open: x.is_renting !== 0 && x.is_renting !== false });
  }
  out.sort((a, b) => a.m - b.m);
  const byArea = {};
  for (const a of ANCHORS) { const ss = out.filter((s) => s.near === a.id); byArea[a.id] = { stations: ss.length, bikes: ss.reduce((n, s) => n + s.bikes, 0), docks: ss.reduce((n, s) => n + s.docks, 0), empty: ss.filter((s) => s.bikes === 0).length }; }
  return out.length ? { stations: out.slice(0, 60), byArea } : null;
}

// ---------- Planes around Logan (OpenSky Network) ----------
export const OPENSKY = "https://opensky-network.org/api/states/all?lamin=42.15&lomin=-71.35&lamax=42.6&lomax=-70.6";
export const OPENSKY_TOKEN = "https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token";
export function parsePlanes(j) {
  const s = ((j && j.states) || []).map((v) => ({ id: v[0], cs: String(v[1] || "").trim(), lon: v[5], lat: v[6], alt: v[7] != null ? Math.round(v[7] * 3.281) : null, ground: !!v[8], kt: v[9] != null ? Math.round(v[9] * 1.944) : null, hdg: v[10] != null ? Math.round(v[10]) : null }))
    .filter((p) => typeof p.lat === "number" && typeof p.lon === "number" && isFinite(p.lat) && isFinite(p.lon));
  return { t: j && j.time ? new Date(j.time * 1000).toISOString() : null, planes: s.slice(0, 120), airborne: s.filter((p) => !p.ground).length, ground: s.filter((p) => p.ground).length };
}

// adsb.lol (open community network) as a fallback: aircraft within 25 nautical miles of Logan
export const ADSB_LOGAN = "https://api.adsb.lol/v2/point/42.3656/-71.0096/25";
export function parseAdsbPlanes(j) {
  const s = ((j && (j.ac || j.aircraft)) || []).map((a) => ({ id: String(a.hex || "").replace(/^~/, ""), cs: String(a.flight || "").trim(), lon: +a.lon, lat: +a.lat, alt: a.alt_baro === "ground" ? 0 : a.alt_baro != null ? Math.round(+a.alt_baro) : null, ground: a.alt_baro === "ground", kt: a.gs != null ? Math.round(+a.gs) : null, hdg: a.track != null ? Math.round(+a.track) : null }))
    .filter((p) => p.id && isFinite(p.lat) && isFinite(p.lon));
  return { t: j && j.now ? new Date(+j.now).toISOString() : null, planes: s.slice(0, 120), airborne: s.filter((p) => !p.ground).length, ground: s.filter((p) => p.ground).length, src: "adsb.lol" };
}

// ---------- River and creek gauges (USGS) ----------
export const USGS = "https://waterservices.usgs.gov/nwis/iv/?format=json&bBox=-71.25,42.30,-70.95,42.47&parameterCd=00065,00060&siteStatus=active";
export function parseGauges(j) {
  const sites = new Map();
  for (const ts of ((j && j.value) || {}).timeSeries || []) {
    const si = ts.sourceInfo || {}, code = ((si.siteCode || [])[0] || {}).value; if (!code) continue;
    const g = (si.geoLocation || {}).geogLocation || {};
    const site = sites.get(code) || { id: code, name: String(si.siteName || code).replace(/\s+/g, " "), lat: +g.latitude, lon: +g.longitude };
    const pc = ((ts.variable || {}).variableCode || [])[0]; const vals = (((ts.values || [])[0] || {}).value || []);
    const last = vals[vals.length - 1]; if (!pc || !last) { sites.set(code, site); continue; }
    const v = parseFloat(last.value); if (!isFinite(v) || v < -999) { sites.set(code, site); continue; }
    if (pc.value === "00065") { site.stage = v; site.stageAt = last.dateTime; }
    if (pc.value === "00060") { site.flow = v; site.flowAt = last.dateTime; }
    sites.set(code, site);
  }
  const out = [...sites.values()].filter((s) => s.stage != null || s.flow != null);
  return out.length ? out : null;
}

// ---------- Boston 311 (City of Boston, current-year layer) ----------
export const B311 = "https://services1.arcgis.com/UWYHeuuJISiGmgXx/ArcGIS/rest/services/311_Customer_Service_Requests_current/FeatureServer/0/query";
export const CORRIDOR_HOODS = ["East Boston", "Downtown", "Back Bay", "Fenway", "Mission Hill", "Beacon Hill", "Chinatown"];
const hoodWhere = "(" + CORRIDOR_HOODS.map((h) => `Neighborhood LIKE '%${h}%'`).join(" OR ") + ")";
const stat = (field) => ({ outStatistics: JSON.stringify([{ statisticType: "count", onStatisticField: "RowID", outStatisticFieldName: "n" }]), groupByFieldsForStatistics: field });
export function parseCounts(j, field) {
  return ((j && j.features) || []).map((f) => f.attributes || {}).filter((a) => a[field]).map((a) => ({ k: String(a[field]), n: +a.n || 0 })).sort((a, b) => b.n - a.n);
}
export function parse311Recent(j) {
  return ((j && j.features) || []).map((f) => f.attributes || {}).map((a) => ({ t: +a.CreatedDate || Date.parse(a.CreatedDate), type: a.SRType || "", hood: a.Neighborhood || "", addr: String(a.Address || "").slice(0, 80), status: a.SRStatus || "", lat: parseFloat(a.Latitude), lon: parseFloat(a.Longitude) }))
    .filter((r) => isFinite(r.t));
}
async function q311(fetchFn, params) {
  const j = await getJSON(fetchFn, B311 + "?" + new URLSearchParams({ f: "json", returnGeometry: "false", ...params }), 15000);
  if (j.error) throw new Error("Boston 311: " + (j.error.message || "error")); return j;
}
export async function fetch311(fetchFn, now = Date.now()) {
  const since = new Date(now - 7 * 864e5).toISOString().slice(0, 19).replace("T", " ");
  const w7 = `CreatedDate >= TIMESTAMP '${since}'`;
  const [hoods, types, recent] = await Promise.all([
    q311(fetchFn, { where: w7, ...stat("Neighborhood") }),
    q311(fetchFn, { where: w7 + " AND " + hoodWhere, ...stat("SRType"), orderByFields: "n DESC" }),
    q311(fetchFn, { where: hoodWhere, outFields: "CreatedDate,SRType,Neighborhood,Address,SRStatus,Latitude,Longitude", orderByFields: "CreatedDate DESC", resultRecordCount: "30" })
  ]);
  const byHood = parseCounts(hoods, "Neighborhood");
  return { byHood, corridor: byHood.filter((h) => CORRIDOR_HOODS.some((c) => h.k.includes(c))), types: parseCounts(types, "SRType").slice(0, 10), recent: parse311Recent(recent) };
}

// ---------- Neighborhood air sensors (PurpleAir, free key) ----------
// Outdoor sensors from Chelsea and East Boston to the Longwood Medical Area. Readings are the sensors' own
// 10-minute PM2.5 averages turned into the EPA's air quality index; they aren't humidity-corrected, so they run a little high.
export const PURPLE = "https://api.purpleair.com/v1/sensors?fields=name,latitude,longitude,pm2.5_10minute,last_seen&location_type=0&max_age=3600&nwlng=-71.14&nwlat=42.42&selng=-70.98&selat=42.32";
const BP = [[0, 9, 0, 50], [9.1, 35.4, 51, 100], [35.5, 55.4, 101, 150], [55.5, 125.4, 151, 200], [125.5, 225.4, 201, 300], [225.5, 500, 301, 500]];
export function pmToAqi(pm) {
  if (pm == null || !isFinite(pm) || pm < 0) return null;
  const c = Math.floor(pm * 10) / 10;
  const b = BP.find(([lo, hi]) => c >= lo && c <= hi) || BP[BP.length - 1];
  return Math.round(((b[3] - b[2]) / (b[1] - b[0])) * (Math.min(c, b[1]) - b[0]) + b[2]);
}
export function parsePurple(j) {
  const f = (j && j.fields) || [], ix = (k) => f.indexOf(k);
  const iN = ix("name"), iLa = ix("latitude"), iLo = ix("longitude"), iPm = ix("pm2.5_10minute");
  const out = ((j && j.data) || []).filter((r) => r[iLa] != null && r[iLo] != null).map((r) => ({ name: String(r[iN] || "Sensor").slice(0, 40), lat: +r[iLa], lon: +r[iLo], pm: r[iPm] != null ? Math.round(+r[iPm] * 10) / 10 : null }))
    .filter((x) => isFinite(x.lat) && isFinite(x.lon) && x.pm != null && x.pm < 500).map((x) => ({ ...x, aqi: pmToAqi(x.pm) }));
  if (!out.length) return null;
  const a = out.map((x) => x.aqi).sort((p, q) => p - q);
  return { sensors: out.slice(0, 80), n: out.length, median: a[Math.floor(a.length / 2)], max: a[a.length - 1], worst: out.slice().sort((p, q) => q.aqi - p.aqi)[0].name };
}

const settle = async (p) => { try { return { ok: true, v: await p }; } catch (e) { return { ok: false, err: String(e.message || e) }; } };
async function openskyToken(fetchFn, id, secret) {
  const r = await fetchFn(OPENSKY_TOKEN, { method: "POST", signal: AbortSignal.timeout(8000), headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret }).toString() });
  if (!r.ok) throw new Error("OpenSky token HTTP " + r.status);
  return JSON.parse(await r.text()).access_token;
}

// `prev` keeps a source's last good value when it fails; 311 is fetched at most every 30 minutes.
export async function collectLocal(fetchFn, prev = null, env = {}, now = Date.now()) {
  const errors = [];
  const need311 = !prev || !prev.b311 || now - Date.parse(prev.b311At || 0) > 30 * 6e4;
  // PurpleAir charges points per call, so read the sensors every 30 minutes
  const needAir = !!env.PURPLEAIR_API_KEY && (!prev || !prev.airAt || now - Date.parse(prev.airAt) > 30 * 6e4);
  let skyHeaders = {};
  if (env.OPENSKY_CLIENT_ID && env.OPENSKY_CLIENT_SECRET) { const tk = await settle(openskyToken(fetchFn, env.OPENSKY_CLIENT_ID, env.OPENSKY_CLIENT_SECRET)); if (tk.ok && tk.v) skyHeaders = { Authorization: "Bearer " + tk.v }; else errors.push("opensky token: " + tk.err); }
  const [obs, pred, info, status, sky, gauges, b311, pa] = await Promise.all([
    settle(getJSON(fetchFn, CO + "&product=water_level&range=24", 10000)),
    settle(getJSON(fetchFn, CO + "&product=predictions&interval=hilo&begin_date=" + ymd(now - 864e5) + "&range=72", 10000)),
    settle(getJSON(fetchFn, GBFS + "station_information.json", 10000)),
    settle(getJSON(fetchFn, GBFS + "station_status.json", 10000)),
    settle(getJSON(fetchFn, OPENSKY, 15000, skyHeaders)),
    settle(getJSON(fetchFn, USGS, 12000)),
    need311 ? settle(fetch311(fetchFn, now)) : Promise.resolve({ ok: true, v: null }),
    needAir ? settle(getJSON(fetchFn, PURPLE, 12000, { "X-API-Key": env.PURPLEAIR_API_KEY })) : Promise.resolve({ ok: true, v: null })
  ]);
  const keep = (ok, f, name, old) => { try { const v = ok(); if (v != null) return v; } catch (e) { errors.push(name + ": " + (e.message || e)); } return old ?? null; };
  const tide = keep(() => { if (!obs.ok && !pred.ok) throw new Error(obs.err); return parseTide(obs.ok ? obs.v : null, pred.ok ? pred.v : null, now); }, null, "tide", prev && prev.tide);
  const bikes = keep(() => { if (!info.ok || !status.ok) throw new Error((info.err || status.err)); return parseBikes(info.v, status.v); }, null, "bluebikes", prev && prev.bikes);
  let planes = sky.ok ? (() => { try { return { ...parsePlanes(sky.v), src: "OpenSky" }; } catch (e) { return null; } })() : null;
  if (!planes) { const ad = await settle(getJSON(fetchFn, ADSB_LOGAN, 10000)); if (ad.ok) { try { planes = parseAdsbPlanes(ad.v); } catch (e) {} }
    if (!planes) { errors.push("opensky: " + (sky.err || "parse") + "; adsb.lol: " + (ad.ok ? "parse" : ad.err)); planes = (prev && prev.planes) || null; } }
  const rivers = keep(() => { if (!gauges.ok) throw new Error(gauges.err); return parseGauges(gauges.v); }, null, "usgs", prev && prev.rivers);
  let b = prev && prev.b311, bAt = prev && prev.b311At;
  if (need311) { if (b311.ok && b311.v) { b = b311.v; bAt = new Date(now).toISOString(); } else if (!b311.ok) errors.push("boston 311: " + b311.err); }
  let air = (prev && prev.air) || null, airAt = (prev && prev.airAt) || null;
  if (needAir) { if (pa.ok && pa.v) { const x = parsePurple(pa.v); if (x) { air = x; airAt = new Date(now).toISOString(); } else errors.push("purpleair: empty"); } else if (!pa.ok) errors.push("purpleair: " + pa.err); }
  return { t: new Date(now).toISOString(), tide, bikes, planes, rivers, b311: b || null, b311At: bAt || null, air, airAt, errors };
}
