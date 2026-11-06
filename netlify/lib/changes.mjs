// "What changed": compares each new snapshot with the last one and records the differences people care about.
// Each collector keeps its own list (no two functions write the same blob); /api/changes merges them.

const KEEP_DAYS = 7, KEEP_MAX = 150;
export const STORMY = /coastal flood|storm surge|hurricane|tropical storm|blizzard|winter storm|high wind|nor.?easter/i;
const SEVERE_WX = /warning/i;
const CP_NAME = { hormuz: "Strait of Hormuz", malacca: "Strait of Malacca", bab: "Bab el-Mandeb", suez: "Suez Canal", cape: "Cape of Good Hope", panama: "Panama Canal", taiwan: "Taiwan Strait", turkish: "Turkish Straits", danish: "Danish Straits", gibraltar: "Strait of Gibraltar", dover: "Dover Strait" };
const ST_TXT = { normal: "back to normal", reduced: "below normal", disrupted: "down sharply", surge: "surging" };

const ev = (t, kind, sev, title, detail = "", extra = {}) => ({ id: kind + ":" + title, t, kind, sev, title, detail, ...extra });

// Corridor Pulse hourly snapshot (netlify/lib/core.mjs collect)
export function diffPulse(prev, next) {
  if (!prev || !next) return [];
  const t = next.t, out = [];
  if (Array.isArray(next.nws) && Array.isArray(prev.nws)) {
    for (const e of next.nws) if (!prev.nws.includes(e)) {
      const sim = STORMY.test(e) ? (/flood|surge/i.test(e) ? "flood" : "storm") : null;
      out.push(ev(t, "weather", SEVERE_WX.test(e) ? "crit" : "warn", e + " for Chelsea or Boston", "National Weather Service", sim ? { sim } : {}));
    }
    for (const e of prev.nws) if (!next.nws.includes(e)) out.push(ev(t, "weather", "ok", e + " ended", "National Weather Service"));
  }
  if (next.transit && prev.transit) {
    if (next.transit.severe && !prev.transit.severe) out.push(ev(t, "transit", "crit", "MBTA suspension or shuttle on corridor routes", "Check the commute boards", { link: "/#p-transit" }));
    if (!next.transit.severe && prev.transit.severe) out.push(ev(t, "transit", "ok", "MBTA corridor routes running again", ""));
  }
  if (next.aqi != null && prev.aqi != null) {
    if (next.aqi > 100 && prev.aqi <= 100) out.push(ev(t, "air", "warn", "Air quality unhealthy for sensitive groups (AQI " + next.aqi + ")", "Open-Meteo"));
    if (next.aqi <= 100 && prev.aqi > 100) out.push(ev(t, "air", "ok", "Air quality back to moderate or good (AQI " + next.aqi + ")", ""));
  }
  if (next.quakes && prev.quakes && next.quakes.max >= 6 && (prev.quakes.max == null || next.quakes.max > prev.quakes.max)) out.push(ev(t, "quake", next.quakes.max >= 7 ? "crit" : "warn", "Magnitude " + next.quakes.max.toFixed(1) + " earthquake", "USGS, last 24 hours"));
  if (next.kp != null && prev.kp != null && next.kp >= 5 && prev.kp < 5) out.push(ev(t, "space", "warn", "Geomagnetic storm (Kp " + next.kp.toFixed(1) + ")", "Auroras possible; GPS and radio may glitch"));
  const r1 = next.conflict && next.conflict.ratio, r0 = prev.conflict && prev.conflict.ratio;
  if (r1 != null && r0 != null && r1 >= 1.5 && r0 < 1.5) out.push(ev(t, "conflict", "warn", "Conflict reporting surging (" + r1.toFixed(1) + "× the weekly average)", "GDELT headlines, unverified"));
  return out;
}

// Chokepoint Watch snapshot (netlify/lib/shipping.mjs collectShipping)
export function diffShipping(prev, next) {
  if (!prev || !next) return [];
  const t = next.t, out = [];
  for (const id in next.traffic || {}) {
    const a = (prev.traffic || {})[id], b = next.traffic[id];
    if (a && b && a.status !== b.status) out.push(ev(t, "shipping", b.status === "disrupted" ? "crit" : b.status === "normal" ? "ok" : "warn", (CP_NAME[id] || id) + ": traffic " + ST_TXT[b.status], b.last7 + " ships a day" + (b.vsBase != null ? ", " + Math.round((b.vsBase - 1) * 100) + "% vs. 2023" : ""), { ...(b.status === "disrupted" && (id === "bab" || id === "suez") ? { sim: "redsea" } : b.status === "disrupted" && id === "hormuz" ? { sim: "warrisk" } : {}), link: "/shipping.html" }));
  }
  const b1 = next.prices && next.prices.brent, b0 = prev.prices && prev.prices.brent;
  if (b1 && b0 && b1.ch30 != null && b0.ch30 != null) {
    if (b1.ch30 >= 10 && b0.ch30 < 10) out.push(ev(t, "energy", "warn", "Oil up " + Math.round(b1.ch30) + "% in a month (Brent $" + b1.value.toFixed(0) + ")", "Heating oil and fuel prices follow within weeks", { link: "/shipping.html#p-prices", sim: "energy:" + Math.min(2, b1.ch30 / 100).toFixed(2) }));
    if (b1.ch30 <= -10 && b0.ch30 > -10) out.push(ev(t, "energy", "ok", "Oil down " + Math.round(-b1.ch30) + "% in a month (Brent $" + b1.value.toFixed(0) + ")", "", { link: "/shipping.html#p-prices" }));
  }
  const seen = new Set((prev.asam || []).map((a) => a.ref));
  for (const a of (next.asam || []).slice(0, 10)) if (a.ref && !seen.has(a.ref)) out.push(ev(t, "sea", "warn", "Incident at sea: " + (a.kind || "report") + (a.victim ? ", " + a.victim : ""), a.lat.toFixed(1) + "°, " + a.lon.toFixed(1) + "° · NGA", { link: "/shipping.html#p-incidents" }));
  const names = new Set((prev.storms || []).map((s) => s.name));
  for (const s of next.storms || []) if (!names.has(s.name)) out.push(ev(t, "storm", (s.wind || 0) >= 64 ? "warn" : "info", s.name + " is active", (s.wind ? s.wind + " kt · " : "") + s.src, { link: "/shipping.html#p-weather" }));
  const g1 = next.gatun, g0 = prev.gatun;
  if (g1 && g0 && g1.status !== g0.status) out.push(ev(t, "water", g1.status === "low" ? "crit" : g1.status === "normal" ? "ok" : "warn", "Panama Canal water " + (g1.status === "low" ? "is low" : g1.status === "watch" ? "near the low mark" : "back to normal") + " (Gatun " + g1.ft.toFixed(1) + " ft)", "Panama Canal Authority", { link: "/shipping.html#p-weather" }));
  return out;
}

// Live local snapshot (netlify/lib/local.mjs collectLocal)
export function diffLocal(prev, next) {
  if (!prev || !next) return [];
  const t = next.t, out = [];
  const a = prev.tide, b = next.tide;
  if (a && b) {
    if (b.flood && b.flood !== a.flood) out.push(ev(t, "tide", b.flood === "minor" ? "warn" : "crit", "Boston Harbor at " + b.ft.toFixed(1) + " ft: " + b.flood + " coastal flooding", "NOAA tide gauge", { sim: "flood", link: "/#p-local" }));
    const h = b.nextHigh;
    if (h && b.nextHighFlood && (!a.nextHigh || a.nextHigh.t !== h.t || !a.nextHighFlood)) out.push(ev(t, "tide", "warn", "High tide of " + h.ft.toFixed(1) + " ft expected " + new Date(h.t).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", minute: "2-digit" }), "That reaches " + b.nextHighFlood + " flood stage", { sim: "flood", link: "/#p-local" }));
  }
  const r0 = new Map((prev.rivers || []).map((r) => [r.id, r])), up = [];
  for (const r of next.rivers || []) { const o = r0.get(r.id); if (o && o.stage != null && r.stage != null && r.stage - o.stage >= 1) up.push(r); }
  if (up.length) out.push(ev(t, "river", "warn", "Rivers rising: " + up.slice(0, 2).map((r) => r.name.replace(/ AT .*$/i, "")).join(", "), "USGS gauges, up a foot or more since the last reading", { link: "/#p-local" }));
  return out;
}

export function appendChanges(list, events, now = Date.now()) {
  const cut = now - KEEP_DAYS * 864e5;
  const old = (Array.isArray(list) ? list : []).filter((e) => Date.parse(e.t) >= cut);
  return [...events, ...old].slice(0, KEEP_MAX);
}
export function mergeChanges(...lists) {
  return lists.flat().filter(Boolean).sort((a, b) => Date.parse(b.t) - Date.parse(a.t)).slice(0, 80);
}

// Global Watch snapshot (netlify/lib/world.mjs collectWorld)
export function diffWorld(prev, next) {
  if (!prev || !next) return [];
  const t = next.t, out = [];
  const seen = new Map(((prev.disasters) || []).map((d) => [d.id, d.level]));
  for (const d of next.disasters || []) {
    if (d.level === "green") continue;
    const was = seen.get(d.id);
    if (was === d.level || (was === "red" && d.level === "orange")) continue;
    out.push(ev(t, "disaster", d.level === "red" ? "crit" : "warn", (d.level === "red" ? "Red" : "Orange") + " alert: " + d.kind.toLowerCase() + (d.country ? " in " + d.country : d.name ? ", " + d.name : ""), (d.sev || "GDACS"), { link: "/shipping.html#p-disasters" }));
  }
  const lv = new Map(((prev.advisories) || []).map((a) => [a.country, a.level]));
  if ((prev.advisories || []).length) for (const a of next.advisories || []) {
    const was = lv.get(a.country);
    if (was != null && a.level !== was && (a.level >= 3 || was >= 3)) out.push(ev(t, "advisory", a.level > was ? (a.level === 4 ? "crit" : "warn") : "ok", a.country + ": travel advisory " + (a.level > was ? "raised" : "lowered") + " to Level " + a.level, "U.S. State Department", { link: "/shipping.html#p-advisories" }));
  }
  const o0 = new Set((prev.outages || []).filter((o) => o.score >= 1e4).map((o) => o.code));
  const big = (next.outages || []).filter((o) => o.score >= 1e4 && !o0.has(o.code));
  if (big.length) out.push(ev(t, "internet", "warn", "Internet outage: " + big.slice(0, 3).map((o) => o.name).join(", "), "IODA, Georgia Tech", { link: "/shipping.html#p-outages" }));
  // convergence: three or more signals elevated in one country at once
  const conv0 = new Set((prev.risk || []).filter((c) => (c.signals || []).length >= 3).map((c) => c.country));
  for (const c of next.risk || []) if ((c.signals || []).length >= 3 && !conv0.has(c.country)) out.push(ev(t, "convergence", "crit", c.country + ": " + c.signals.length + " warning signs at once", "Elevated " + c.signals.join(", ") + " · risk score " + c.score, { link: "/shipping.html#p-risk" }));
  const v1 = next.markets && next.markets.vix, v0 = prev.markets && prev.markets.vix;
  if (v1 && v0 && v1.value >= 30 && v0.value < 30) out.push(ev(t, "markets", "warn", "Market fear gauge above 30 (VIX " + v1.value.toFixed(1) + ")", "CBOE via FRED", { link: "/shipping.html#p-markets" }));
  return out;
}

// Chelsea civic snapshot (netlify/lib/civic.mjs collectCivic)
export function diffCivic(prev, next) {
  if (!prev || !next) return [];
  const t = next.t, out = [];
  for (const p of next.changed || []) out.push(ev(t, "city", p.id === "council" || p.id === "calendar" ? "warn" : "info", "Chelsea updated its " + p.name + " page", "Something on chelseama.gov changed since the last check", { link: p.url }));
  const had = new Set((prev.meetings || []).map((m) => m.t + m.title));
  const soon = (next.meetings || []).filter((m) => !had.has(m.t + m.title) && m.t - Date.parse(t) < 14 * 864e5);
  if (prev.mSeen) {
    const fresh = (next.mentions || []).filter((m) => !(m.key in prev.mSeen));
    for (const m of fresh.slice(0, 3)) out.push(ev(t, "city", "info", "Chelsea's " + m.page + " page mentions " + m.kw.map((k) => "“" + k + "”").join(", "), m.text, { link: m.source }));
  }
  for (const m of soon.slice(0, 3)) out.push(ev(t, "city", "info", "New on the calendar: " + m.title, new Date(m.t).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", month: "short", day: "numeric", hour: m.timed ? "numeric" : undefined, minute: m.timed ? "2-digit" : undefined }), { link: "/civic.html#coming-up" }));
  return out;
}

// Home snapshot (netlify/lib/home.mjs collectHome): frost, snow emergencies, oil on the grid, a long commute
export function diffHome(prev, next) {
  if (!prev || !next) return [];
  const t = next.t, out = [];
  const g0 = prev.garden || {}, g1 = next.garden || {};
  const mo = +new Date(Date.parse(t)).toISOString().slice(5, 7);
  if (mo >= 4 && mo <= 11 && /frost|freeze/.test(g1.tonightLevel || "") && g1.tonightLevel !== "frost possible" && !/frost|freeze/.test(g0.tonightLevel || "")) out.push(ev(t, "garden", "warn", (g1.tonightLevel === "hard freeze" ? "Hard freeze" : "Frost") + " tonight (" + g1.tonight + "°F)", "Cover or bring in tender plants", { link: "/#p-garden" }));
  const w0 = (prev.winter && prev.winter.places) || {}, w1 = (next.winter && next.winter.places) || {};
  for (const id of Object.keys(w1)) {
    const a = w0[id], b = w1[id]; if (!a || !b) continue;
    if (b.active && !a.active) out.push(ev(t, "snow", "crit", "Snow emergency or parking ban in " + b.name, (b.snow[0] || {}).text || "", { link: "/#p-winter" }));
    if (!b.active && a.active) out.push(ev(t, "snow", "ok", b.name + " parking ban lifted", (b.snow[0] || {}).text || ""));
  }
  const o0 = prev.grid && prev.grid.oilPct, o1 = next.grid && next.grid.oilPct;
  if (o1 != null && o0 != null && o1 >= 5 && o0 < 5) out.push(ev(t, "grid", "warn", "New England is burning oil for power (" + o1 + "% of generation)", "Usually a cold snap with gas pipelines full; heating costs follow", { link: "/#p-grid", sim: "coldsnap" }));
  const c0 = prev.commute || {}, c1 = next.commute || {};
  for (const [k, u, nm] of [["work", "usualWork", "to Brigham Circle"], ["home", "usualHome", "home to Chelsea"]]) {
    const late = (c) => c && c[k] && c[u] != null && c[k].min >= c[u] + 15;
    if (late(c1) && !late(c0)) out.push(ev(t, "transit", "warn", "Trip " + nm + " running long: " + c1[k].min + " min vs. " + c1[u] + " usual", "Route 111 and the Green Line E, if you left now", { link: "/#p-commute" }));
  }
  return out;
}
