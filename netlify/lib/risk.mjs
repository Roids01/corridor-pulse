// Country risk score: a 0–100 composite of four public signals we already collect.
//   conflict  up to 40  articles about fights, assaults and mass violence located in the country (GDELT events, 24 h)
//   advisory  up to 25  U.S. State Department travel advisory level
//   outage    up to 15  internet outage score (IODA, 24 h)
//   disaster  up to 20  the worst current GDACS alert touching the country
// It's a way to rank where attention should go, not a forecast or an official rating.

// Names differ between sources; map them to one spelling.
const ALIAS = {
  "burma": "Myanmar", "burma (myanmar)": "Myanmar", "democratic republic of the congo": "DR Congo", "dem. rep. congo": "DR Congo", "congo, democratic republic of the": "DR Congo", "congo (kinshasa)": "DR Congo",
  "republic of the congo": "Congo", "congo (brazzaville)": "Congo", "israel, the west bank and gaza": "Israel and Palestine", "israel": "Israel and Palestine", "gaza": "Israel and Palestine", "west bank": "Israel and Palestine", "palestine": "Israel and Palestine", "palestinian territories": "Israel and Palestine", "occupied palestinian territory": "Israel and Palestine",
  "united states of america": "United States", "usa": "United States", "russian federation": "Russia", "iran, islamic republic of": "Iran", "syrian arab republic": "Syria", "korea, north": "North Korea", "korea, south": "South Korea", "republic of korea": "South Korea",
  "cote d'ivoire": "Côte d'Ivoire", "côte d’ivoire": "Côte d'Ivoire", "ivory coast": "Côte d'Ivoire", "türkiye": "Turkey", "turkiye": "Turkey", "viet nam": "Vietnam", "lao people's democratic republic": "Laos", "venezuela, bolivarian republic of": "Venezuela", "bolivia, plurinational state of": "Bolivia", "tanzania, united republic of": "Tanzania", "central african rep.": "Central African Republic", "s. sudan": "South Sudan", "the gambia": "Gambia", "the bahamas": "Bahamas", "czech republic": "Czechia", "macedonia": "North Macedonia"
};
export function canonical(name) {
  const n = String(name || "").trim().replace(/\s+/g, " ");
  if (!n) return "";
  return ALIAS[n.toLowerCase()] || n;
}
// GDELT names places "City, Region, Country"; the country is the last part.
export const hotspotCountry = (name) => canonical(String(name || "").split(",").pop());

export function riskScores(w) {
  const C = new Map();
  const get = (name) => { const k = canonical(name); if (!k) return null; if (!C.has(k)) C.set(k, { country: k, conflict: 0, advisory: 0, outage: 0, disaster: 0, articles: 0, level: null, outageScore: 0, alert: null }); return C.get(k); };
  for (const h of (w && w.hotspots) || []) { const c = get(hotspotCountry(h.name)); if (c) c.articles += h.n; }
  for (const a of (w && w.advisories) || []) { const c = get(a.country); if (c) c.level = Math.max(c.level || 0, a.level); }
  for (const o of (w && w.outages) || []) { const c = get(o.name); if (c) c.outageScore = Math.max(c.outageScore, o.score); }
  for (const d of (w && w.disasters) || []) {
    if (d.level === "green") continue;
    for (const part of String(d.country || "").split(/,|;/)) { const c = get(part); if (c && (!c.alert || d.level === "red")) c.alert = d.level; }
  }
  const out = [];
  for (const c of C.values()) {
    c.conflict = Math.round(Math.min(40, 40 * Math.sqrt(c.articles / 600))); // GDELT event files count every article about each event, so the scale is ten times the old GEO counts
    c.advisory = c.level === 4 ? 25 : c.level === 3 ? 12 : c.level === 2 ? 3 : 0;
    c.outage = c.outageScore >= 1e4 ? 15 : c.outageScore >= 1e3 ? 8 : c.outageScore > 0 ? 3 : 0;
    c.disaster = c.alert === "red" ? 20 : c.alert === "orange" ? 10 : 0;
    c.score = Math.min(100, c.conflict + c.advisory + c.outage + c.disaster);
    // which signals are clearly elevated; three or more at once is a convergence
    c.signals = [c.articles >= 100 && "conflict", (c.level || 0) >= 3 && "advisory", c.outageScore >= 1e3 && "outage", !!c.alert && "disaster"].filter(Boolean);
    if (c.score > 0) out.push(c);
  }
  return out.sort((a, b) => b.score - a.score || a.country.localeCompare(b.country));
}

// Keep about a day of scores so each country gets a 24-hour change.
export function riskHistory(hist, t, scores, hours = 26) {
  const cut = Date.parse(t) - hours * 36e5;
  const row = { t, s: Object.fromEntries(scores.slice(0, 80).map((c) => [c.country, c.score])) };
  return [...(hist || []).filter((r) => Date.parse(r.t) >= cut), row];
}
export function withTrend(scores, hist, t) {
  const target = Date.parse(t) - 24 * 36e5;
  let base = null; for (const r of hist || []) { if (Date.parse(r.t) <= target + 2 * 36e5) base = r; }
  if (!base) base = (hist || [])[0] || null;
  return scores.map((c) => ({ ...c, d24: base && base.t !== t ? c.score - (base.s[c.country] || 0) : null }));
}

// A day-by-day record: each country's highest score that day, kept 120 days, for charts and 30-day changes.
export function riskDaily(doc, t, scores, days = 120) {
  const day = String(t).slice(0, 10), D = { ...((doc && doc.d) || {}) };
  const today = { ...(D[day] || {}) };
  for (const c of scores.slice(0, 120)) today[c.country] = Math.max(today[c.country] || 0, c.score);
  D[day] = today;
  const keep = Object.keys(D).sort().slice(-days);
  return { d: Object.fromEntries(keep.map((k) => [k, D[k]])) };
}
