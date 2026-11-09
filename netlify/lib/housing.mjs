// Rents: Zillow's Observed Rent Index (ZORI, typical asking rent, smoothed and seasonally adjusted) for Chelsea's ZIP
// code and its neighbors, plus metro Boston. Public monthly CSVs; refreshed weekly, only the rows needed are kept.
export const ZORI_ZIP = "https://files.zillowstatic.com/research/public_csvs/zori/Zip_zori_uc_sfrcondomfr_sm_month.csv";
export const ZORI_METRO = "https://files.zillowstatic.com/research/public_csvs/zori/Metro_zori_uc_sfrcondomfr_sm_month.csv";
export const ZIPS = { "02150": "Chelsea", "02151": "Revere", "02149": "Everett", "02128": "East Boston", "02129": "Charlestown", "02120": "Mission Hill", "02115": "Fenway–Longwood" };
const splitCSV = (line) => { const out = []; let cur = "", q = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else if (c === '"') q = true; else if (c === ",") { out.push(cur); cur = ""; } else cur += c; } out.push(cur); return out; };
// keep the rows whose RegionName is wanted; return { name: [[YYYY-MM, rent], ...] } for the last `months`
export function parseZori(csv, want, months = 60) {
  const lines = String(csv || "").split(/\r?\n/); if (lines.length < 2) return {};
  const H = splitCSV(lines[0]), iName = H.indexOf("RegionName"), dateCols = H.map((h, i) => [h, i]).filter(([h]) => /^\d{4}-\d{2}-\d{2}$/.test(h)).slice(-months), out = {};
  for (let k = 1; k < lines.length; k++) {
    const l = lines[k]; if (!l) continue;
    const name = l.startsWith('"') ? splitCSV(l)[iName] : l.split(",")[iName]; // cheap check first
    if (!want.has(String(name).replace(/^"|"$/g, ""))) continue;
    const c = splitCSV(l), key = c[iName], s = dateCols.map(([h, i]) => [h.slice(0, 7), c[i] === "" ? null : Math.round(+c[i])]).filter((p) => p[1]);
    if (s.length) out[key] = s;
  }
  return out;
}
export function rentSummary(series) {
  if (!series || series.length < 2) return null;
  const last = series[series.length - 1], yr = series.find((p) => p[0] === String(+last[0].slice(0, 4) - 1) + last[0].slice(4)) || series[Math.max(0, series.length - 13)], five = series[0];
  return { month: last[0], rent: last[1], yoy: Math.round((1000 * (last[1] - yr[1])) / yr[1]) / 10, since: five[0], change: Math.round((1000 * (last[1] - five[1])) / five[1]) / 10 };
}
export async function collectHousing(fetchFn, prev = null, now = Date.now()) {
  const errors = [], get = async (u) => { const r = await fetchFn(u, { signal: AbortSignal.timeout(25000) }); if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); };
  let zips = (prev && prev.zips) || {}, metro = (prev && prev.metro) || null;
  try { const z = parseZori(await get(ZORI_ZIP), new Set(Object.keys(ZIPS))); if (Object.keys(z).length) zips = z; } catch (e) { errors.push("zillow zip: " + e.message); }
  try { const m = parseZori(await get(ZORI_METRO), new Set(["Boston, MA"])); if (m["Boston, MA"]) metro = m["Boston, MA"]; } catch (e) { errors.push("zillow metro: " + e.message); }
  return { t: new Date(now).toISOString(), zips, metro, names: ZIPS, summary: Object.fromEntries(Object.entries(zips).map(([k, s]) => [k, rentSummary(s)])), metroSummary: rentSummary(metro), errors };
}
