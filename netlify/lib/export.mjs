// Tidy tables for download (/api/export): one row per observation, plain column names, CSV or JSON.
// Each dataset says where it comes from and how it is licensed, so a download can be cited on its own.
export const DATASETS = {
  countries: { title: "Country indicators and live risk", source: "World Bank Open Data (CC BY 4.0); live risk score from GDELT, U.S. State Department, IODA and GDACS", freq: "World Bank weekly; risk hourly" },
  risk: { title: "Country risk score, current, with components", source: "Corridor Pulse composite of GDELT 2.0 events, U.S. State Department advisories, IODA outages and GDACS alerts", freq: "hourly" },
  riskhist: { title: "Country risk score, daily maximum, last 120 days", source: "Corridor Pulse composite (see risk)", freq: "daily" },
  changes: { title: "What changed: notable events from every collector, last week", source: "NWS, MBTA, NOAA, USGS, GDACS, NGA, EIA, City of Chelsea and others, as labeled", freq: "every 10 to 60 minutes" },
  meetings: { title: "Upcoming Chelsea public meetings", source: "City of Chelsea website (chelseama.gov)", freq: "every 3 hours" },
  mentions: { title: "Watched words on Chelsea city pages", source: "City of Chelsea website (chelseama.gov)", freq: "every 3 hours" }
};
const cell = (v) => { if (v == null) return ""; const s = Array.isArray(v) ? v.join("; ") : String(v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export function toCSV(rows, cols) {
  cols = cols || [...new Set(rows.flatMap((r) => Object.keys(r)))];
  return "﻿" + [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n") + "\r\n";
}
export function rowsFor(d, B) {
  if (d === "countries") {
    const C = B.countries || {}, R = new Map(((B.world && B.world.risk) || []).map((r) => [r.country, r]));
    return (C.countries || []).map((c) => { const r = R.get(c.risk) || {}, o = { iso3: c.iso3, iso2: c.iso2, country: c.name, region: c.region, income_group: c.income, capital: c.capital, risk_score: r.score ?? 0, risk_change_24h: r.d24 ?? "", advisory_level: r.level ?? "" };
      for (const i of C.indicators || []) { const v = (c.v || {})[i.k]; o[i.k] = v ? v[0] : ""; o[i.k + "_year"] = v ? v[1] : ""; }
      return o; });
  }
  if (d === "risk") return ((B.world && B.world.risk) || []).map((r) => ({ country: r.country, score: r.score, change_24h: r.d24 ?? "", conflict_points: r.conflict, advisory_points: r.advisory, outage_points: r.outage, disaster_points: r.disaster, conflict_articles_24h: r.articles, advisory_level: r.level ?? "", outage_score: r.outageScore, disaster_alert: r.alert || "", signals: r.signals || [], as_of: B.world.t }));
  if (d === "riskhist") { const out = []; for (const [day, m] of Object.entries((B.riskhist && B.riskhist.d) || {}).sort()) for (const [country, score] of Object.entries(m)) out.push({ date: day, country, score }); return out; }
  if (d === "changes") return (B.changes || []).map((e) => ({ time: e.t, kind: e.kind, severity: e.sev, title: e.title, detail: e.detail || "", link: e.link || "" }));
  if (d === "meetings") return ((B.civic && B.civic.meetings) || []).map((m) => ({ start: new Date(m.t).toISOString(), time_given: !!m.timed, title: m.title, source: m.source }));
  if (d === "mentions") return ((B.civic && B.civic.mentions) || []).map((m) => ({ first_seen: m.first, words: m.kw, page: m.page, text: m.text, source: m.source }));
  return null;
}
