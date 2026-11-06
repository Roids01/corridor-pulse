// Country profiles: World Bank indicators for every country (free, no key), refreshed weekly, matched to the
// names the live risk score uses. Each indicator keeps the most recent year with data, so years differ by country.
import { getJSON } from "./core.mjs";
import { canonical } from "./risk.mjs";

export const WB = "https://api.worldbank.org/v2/";
// key, World Bank code, label, unit, which way is "better" (for the colors), group
export const INDICATORS = [
  ["pop", "SP.POP.TOTL", "Population", "people", null, "People"],
  ["urban", "SP.URB.TOTL.IN.ZS", "Living in cities", "%", null, "People"],
  ["life", "SP.DYN.LE00.IN", "Life expectancy", "years", 1, "People"],
  ["poverty", "SI.POV.DDAY", "Extreme poverty ($2.15 a day)", "%", -1, "People"],
  ["internet", "IT.NET.USER.ZS", "Using the internet", "%", 1, "People"],
  ["gdp", "NY.GDP.MKTP.CD", "Economy (GDP)", "$", null, "Economy"],
  ["gdppc", "NY.GDP.PCAP.CD", "GDP per person", "$", 1, "Economy"],
  ["growth", "NY.GDP.MKTP.KD.ZG", "Economic growth", "%", 1, "Economy"],
  ["infl", "FP.CPI.TOTL.ZG", "Inflation", "%", -1, "Economy"],
  ["unemp", "SL.UEM.TOTL.ZS", "Unemployment", "%", -1, "Economy"],
  ["debt", "GC.DOD.TOTL.GD.ZS", "Government debt", "% of GDP", -1, "Economy"],
  ["fuelx", "TX.VAL.FUEL.ZS.UN", "Fuel share of exports", "%", null, "Economy"],
  ["mil", "MS.MIL.XPND.GD.ZS", "Military spending", "% of GDP", null, "Security"],
  ["troops", "MS.MIL.TOTL.P1", "Armed forces", "people", null, "Security"],
  ["battle", "VC.BTL.DETH", "Battle-related deaths", "a year", -1, "Security"],
  ["homicide", "VC.IHR.PSRC.P5", "Homicides", "per 100,000", -1, "Security"],
  ["refugees", "SM.POP.REFG.OR", "Refugees from here", "people", -1, "Displacement"],
  ["hosted", "SM.POP.REFG", "Refugees hosted here", "people", null, "Displacement"],
  ["idp", "VC.IDP.NWCV", "Newly displaced by conflict", "a year", -1, "Displacement"]
];
// a few indicators kept year by year for small charts
export const HISTORY = ["gdppc", "pop", "mil", "battle"];

// World Bank spellings to everyday ones (then the risk score's canonical names apply)
const WB_NAMES = {
  "Congo, Dem. Rep.": "DR Congo", "Congo, Rep.": "Congo", "Russian Federation": "Russia", "Iran, Islamic Rep.": "Iran", "Egypt, Arab Rep.": "Egypt", "Yemen, Rep.": "Yemen",
  "Venezuela, RB": "Venezuela", "Korea, Rep.": "South Korea", "Korea, Dem. People's Rep.": "North Korea", "Syrian Arab Republic": "Syria", "Turkiye": "Turkey", "Viet Nam": "Vietnam",
  "Lao PDR": "Laos", "West Bank and Gaza": "Palestinian territories", "Gambia, The": "Gambia", "Bahamas, The": "Bahamas", "Micronesia, Fed. Sts.": "Micronesia", "Kyrgyz Republic": "Kyrgyzstan",
  "Slovak Republic": "Slovakia", "Hong Kong SAR, China": "Hong Kong", "Macao SAR, China": "Macao", "Cote d'Ivoire": "Côte d'Ivoire", "Czechia": "Czechia", "St. Lucia": "Saint Lucia",
  "St. Kitts and Nevis": "Saint Kitts and Nevis", "St. Vincent and the Grenadines": "Saint Vincent and the Grenadines", "Brunei Darussalam": "Brunei", "Cabo Verde": "Cape Verde",
  "Somalia, Fed. Rep.": "Somalia", "Sao Tome and Principe": "São Tomé and Príncipe", "Curacao": "Curaçao", "Virgin Islands (U.S.)": "U.S. Virgin Islands", "Turks and Caicos Islands": "Turks and Caicos"
};
export const displayName = (wb) => WB_NAMES[wb] || wb;
// The risk score treats Israel and the Palestinian territories as one place; the profile keeps both, matched to it.
export const riskKey = (name) => (name === "Israel" || name === "Palestinian territories" ? "Israel and Palestine" : canonical(name));

export function parseCountryList(j) {
  const rows = (Array.isArray(j) ? j[1] : null) || [];
  return rows.filter((c) => c.region && c.region.value && c.region.value !== "Aggregates" && c.iso2Code)
    .map((c) => ({ iso3: c.id, iso2: c.iso2Code, wb: c.name, name: displayName(c.name), region: c.region.value.trim(), income: (c.incomeLevel || {}).value || "", capital: c.capitalCity || "", lat: +c.latitude || null, lon: +c.longitude || null }));
}
// latest value per country: { ISO3: [value, year] }
export function parseLatest(j) {
  const out = {};
  for (const r of (Array.isArray(j) ? j[1] : null) || []) { if (r.value == null || !r.countryiso3code) continue; const y = +r.date; const o = out[r.countryiso3code]; if (!o || y > o[1]) out[r.countryiso3code] = [r.value, y]; }
  return out;
}
// year by year: { ISO3: [[year, value], ...] } oldest first
export function parseSeries(j) {
  const out = {};
  for (const r of (Array.isArray(j) ? j[1] : null) || []) { if (r.value == null || !r.countryiso3code) continue; (out[r.countryiso3code] = out[r.countryiso3code] || []).push([+r.date, +r.value]); }
  for (const k in out) out[k].sort((a, b) => a[0] - b[0]);
  return out;
}
// where each country stands on each indicator: 1 = highest value
export function addRanks(list) {
  for (const [k] of INDICATORS) {
    const have = list.filter((c) => c.v[k] != null).sort((a, b) => b.v[k][0] - a.v[k][0]);
    have.forEach((c, i) => { (c.rank = c.rank || {})[k] = [i + 1, have.length]; });
  }
  return list;
}
export async function collectCountries(fetchFn, prev = null, now = Date.now()) {
  const errors = [];
  const settle = async (p) => { try { return { ok: true, v: await p }; } catch (e) { return { ok: false, err: String(e.message || e) }; } };
  const listR = await settle(getJSON(fetchFn, WB + "country?format=json&per_page=400", 20000));
  if (!listR.ok) return { ...(prev || {}), errors: ["world bank countries: " + listR.err] };
  const list = parseCountryList(listR.v);
  const y1 = new Date(now).getUTCFullYear();
  const ind = await Promise.all(INDICATORS.map(([, code]) => settle(getJSON(fetchFn, `${WB}country/all/indicator/${code}?format=json&per_page=20000&date=${y1 - 8}:${y1}`, 25000))));
  const his = await Promise.all(HISTORY.map((k) => settle(getJSON(fetchFn, `${WB}country/all/indicator/${INDICATORS.find((x) => x[0] === k)[1]}?format=json&per_page=20000&date=${y1 - 25}:${y1}`, 25000))));
  const P = {}; for (const c of (prev && prev.countries) || []) P[c.iso3] = c;
  const latest = {};
  INDICATORS.forEach(([k], i) => { if (ind[i].ok) latest[k] = parseLatest(ind[i].v); else errors.push("world bank " + k + ": " + ind[i].err); });
  const hist = {};
  HISTORY.forEach((k, i) => { if (his[i].ok) hist[k] = parseSeries(his[i].v); });
  const countries = list.map((c) => {
    const v = {}, h = {}, old = P[c.iso3] || {};
    for (const [k] of INDICATORS) { const x = latest[k] ? latest[k][c.iso3] : (old.v || {})[k]; if (x) v[k] = [Math.round(x[0] * 1000) / 1000, x[1]]; }
    for (const k of HISTORY) { const s = hist[k] ? hist[k][c.iso3] : (old.h || {})[k]; if (s && s.length > 1) h[k] = s.map(([y, x]) => [y, Math.round(x * 100) / 100]); }
    return { ...c, risk: riskKey(c.name), v, h };
  });
  addRanks(countries);
  return { t: new Date(now).toISOString(), indicators: INDICATORS.map(([k, code, label, unit, good, group]) => ({ k, code, label, unit, good, group })), countries, errors };
}
