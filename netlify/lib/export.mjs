// Tidy tables for download (/api/export): one row per observation, plain column names, CSV or JSON.
// Each dataset says where it comes from and how it is licensed, so a download can be cited on its own.
import { INDICATORS } from "./countries.mjs";
export const DATASETS = {
  countries: { title: "Country indicators and live risk", source: "World Bank Open Data (CC BY 4.0); live risk score from GDELT, U.S. State Department, IODA and GDACS", freq: "World Bank weekly; risk hourly" },
  risk: { title: "Country risk score, current, with components", source: "Corridor Pulse composite of GDELT 2.0 events, U.S. State Department advisories, IODA outages and GDACS alerts", freq: "hourly" },
  riskhist: { title: "Country risk score, daily maximum, last 120 days", source: "Corridor Pulse composite (see risk)", freq: "daily" },
  changes: { title: "What changed: notable events from every collector, last week", source: "NWS, MBTA, NOAA, USGS, GDACS, NGA, EIA, City of Chelsea and others, as labeled", freq: "every 10 to 60 minutes" },
  meetings: { title: "Upcoming Chelsea public meetings", source: "City of Chelsea website (chelseama.gov)", freq: "every 3 hours" },
  mentions: { title: "Watched words on Chelsea city pages", source: "City of Chelsea website (chelseama.gov)", freq: "every 3 hours" },
  votes: { title: "Chelsea City Council roll-call votes, one row per member per vote", source: "City of Chelsea council minutes, read by Claude (an AI model); check each against the minutes", freq: "as minutes are posted" }
};
// Text taken from headlines, agendas and minutes could start with = + - or @, which a spreadsheet would run as a
// formula. Such text gets a leading apostrophe; real numbers (a risk change of -2) are left as numbers.
const plain = (s) => (/^[=+\-@\t\r]/.test(s) && !/^[+-]?\d+(\.\d+)?$/.test(s) ? "'" + s : s);
const cell = (v) => { if (v == null) return ""; const s = typeof v === "number" ? String(v) : plain(Array.isArray(v) ? v.join("; ") : String(v)); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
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
  if (d === "votes") return B.votes || [];
  return null;
}

// Data dictionary: every column of every download, with its type, unit and meaning.
const col = (name, type, unit, description) => ({ name, type, unit, description });
const RISK_COLS = [col("country", "string", "", "Country name as used by the risk score (sources' names matched with an alias list)"), col("score", "integer", "points (0–100)", "Composite risk score: conflict + advisory + outage + disaster, capped at 100"), col("change_24h", "integer", "points", "Change in score since about 24 hours earlier")];
export const DICTIONARY = {
  countries: [col("iso3", "string", "", "ISO 3166-1 alpha-3 code (World Bank)"), col("iso2", "string", "", "ISO 3166-1 alpha-2 code"), col("country", "string", "", "Country name in everyday spelling"), col("region", "string", "", "World Bank region"), col("income_group", "string", "", "World Bank income group"), col("capital", "string", "", "Capital city (World Bank)"),
    col("risk_score", "integer", "points (0–100)", "Corridor Pulse risk score at download time; 0 when no signal"), col("risk_change_24h", "integer", "points", "Change in risk score over about 24 hours"), col("advisory_level", "integer", "1–4", "U.S. State Department travel advisory level"),
    ...INDICATORS.flatMap(([k, code, label, unit]) => [col(k, "number", unit, label + " (World Bank " + code + "), the country's latest year with data"), col(k + "_year", "integer", "year", "Year of the " + label.toLowerCase() + " value")])],
  risk: [...RISK_COLS, col("conflict_points", "integer", "points (0–40)", "min(40, 40 × √(articles ÷ 600))"), col("advisory_points", "integer", "points (0–25)", "Level 4 = 25, 3 = 12, 2 = 3"), col("outage_points", "integer", "points (0–15)", "IODA score ≥ 10,000 = 15, ≥ 1,000 = 8, > 0 = 3"), col("disaster_points", "integer", "points (0–20)", "GDACS red = 20, orange = 10"),
    col("conflict_articles_24h", "integer", "articles", "Articles about assaults, fights and mass violence located in the country, last 24 h (GDELT 2.0 events, CAMEO root codes 18–20)"), col("advisory_level", "integer", "1–4", "U.S. State Department travel advisory level"), col("outage_score", "number", "IODA score", "Largest IODA internet outage score in the last 24 h"), col("disaster_alert", "string", "red | orange", "Worst current GDACS alert touching the country"), col("signals", "string", "list separated by ; ", "Signals clearly elevated: conflict (100+ articles), advisory (level 3+), outage (1,000+), disaster (any alert)"), col("as_of", "datetime", "ISO 8601 UTC", "When the score was computed")],
  riskhist: [col("date", "date", "YYYY-MM-DD (UTC)", "Day"), col("country", "string", "", "Country name as used by the risk score"), col("score", "integer", "points (0–100)", "Highest risk score recorded that day")],
  changes: [col("time", "datetime", "ISO 8601 UTC", "When the change was detected"), col("kind", "string", "", "Category: weather, transit, tide, river, snow, city, shipping, energy, conflict, disaster, advisory, quake, markets and others"), col("severity", "string", "info | ok | warn | crit", "How serious"), col("title", "string", "", "What changed, in a sentence"), col("detail", "string", "", "Detail or source"), col("link", "string", "URL or site path", "Where to read more")],
  meetings: [col("start", "datetime", "ISO 8601 UTC", "Meeting start; midnight Boston time when no time was posted"), col("time_given", "boolean", "", "Whether the city posted a start time"), col("title", "string", "", "Meeting as named on the city page"), col("source", "string", "URL", "City page it was read from")],
  votes: [col("date", "date", "YYYY-MM-DD", "Meeting date"), col("item", "string", "", "What was voted on, in a few plain words"), col("topic", "string", "housing | budget and taxes | transportation and parking | public safety | schools and youth | environment and parks | development and zoning | city services | appointments and licenses | other", "Topic assigned by Claude when reading the minutes"), col("result", "string", "passed | failed | referred | tabled | other", "Outcome"), col("member", "string", "", "Councillor"), col("seat", "string", "district number or at-large", "Councillor's seat"), col("vote", "string", "yes | no | absent | abstain", "How the member was recorded"), col("with_majority", "boolean", "", "Whether a yes or no vote matched the majority; blank when absent or abstaining"), col("moved_by", "string", "", "Who moved the item, as written in the minutes"), col("minutes", "string", "URL", "The minutes PDF")],
  mentions: [col("first_seen", "datetime", "ISO 8601 UTC", "When the line was first seen on the page"), col("words", "string", "list separated by ; ", "Watched words found in the line"), col("page", "string", "", "City page name"), col("text", "string", "", "The line, or an excerpt around the match"), col("source", "string", "URL", "City page address")]
};
