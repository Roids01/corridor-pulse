// The morning brief: a short, plain summary of the last day, written by Claude from the data the
// collectors already saved. Needs ANTHROPIC_API_KEY in Netlify; BRIEF_MODEL overrides the model.
import { thinkingFor, stopProblem, replyText } from "./claude.mjs";
export const DEFAULT_MODEL = "claude-haiku-5-5";

const fmtT = (t) => new Date(t).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", minute: "2-digit" });

// Boil the saved snapshots down to the facts the brief may use. Nothing else reaches the model.
export function briefFacts({ latest, econ, shipping, local, world, civic, changes }, now = Date.now()) {
  const L = [];
  const day = (changes || []).filter((e) => now - Date.parse(e.t) < 26 * 36e5);
  if (day.length) { L.push("CHANGES IN THE LAST 24 HOURS (newest first):"); for (const e of day.slice(0, 25)) L.push(`- [${e.kind}/${e.sev}] ${e.title}${e.detail ? " (" + e.detail + ")" : ""} at ${fmtT(e.t)}`); }
  else L.push("CHANGES IN THE LAST 24 HOURS: none recorded.");
  if (latest) {
    L.push("CHELSEA AND BOSTON NOW:");
    if (latest.nws) L.push("- Weather alerts: " + (latest.nws.length ? latest.nws.join(", ") : "none"));
    if (latest.transit) L.push(`- MBTA corridor alerts today: ${latest.transit.today}${latest.transit.severe ? " (includes a suspension or shuttle)" : ""}`);
    if (latest.aqi != null) L.push("- Worst air quality index on the corridor: " + latest.aqi);
  }
  if (local && local.tide && local.tide.ft != null) L.push(`- Boston Harbor tide ${local.tide.ft.toFixed(1)} ft ${local.tide.trend || ""}${local.tide.flood ? ", " + local.tide.flood + " flooding" : ""}${local.tide.nextHigh ? `; next high ${local.tide.nextHigh.ft.toFixed(1)} ft at ${fmtT(local.tide.nextHigh.t)}${local.tide.nextHighFlood ? " (" + local.tide.nextHighFlood + " flood stage)" : ""}` : ""}`);
  if (econ && econ.unemp) L.push(`- Massachusetts unemployment ${econ.unemp.value}% (${econ.unemp.label})`);
  if (civic && civic.meetings && civic.meetings.length) L.push("- Upcoming Chelsea meetings: " + civic.meetings.slice(0, 4).map((m) => m.title + " " + fmtT(m.t)).join("; "));
  if (world) {
    L.push("THE WORLD:");
    if (world.risk && world.risk.length) L.push("- Highest country risk scores (0-100, our composite of conflict reporting, travel advisory, internet outage and disaster alerts): " + world.risk.slice(0, 6).map((c) => `${c.country} ${c.score}${c.d24 ? " (" + (c.d24 > 0 ? "+" : "") + c.d24 + " in 24h)" : ""}`).join(", "));
    if (world.hotspots && world.hotspots.length) L.push("- Places most named in conflict reporting (24h, news volume): " + world.hotspots.slice(0, 6).map((h) => h.name.split(",")[0] + " " + h.n).join(", "));
    const dz = (world.disasters || []).filter((d) => d.level !== "green");
    if (dz.length) L.push("- Disaster alerts: " + dz.slice(0, 5).map((d) => `${d.level} ${d.kind}${d.country ? " in " + d.country : ""}`).join("; "));
    const big = (world.outages || []).filter((o) => o.score >= 1e4);
    if (big.length) L.push("- Major internet outages: " + big.slice(0, 4).map((o) => o.name).join(", "));
    const mk = world.markets || {}; const m = (k, n, dp = 1) => (mk[k] ? `${n} ${mk[k].value.toFixed(dp)}${mk[k].ch1 != null ? " (" + (mk[k].ch1 >= 0 ? "+" : "") + mk[k].ch1.toFixed(1) + "% day)" : ""}` : null);
    const mks = [m("spx", "S&P 500", 0), m("vix", "VIX"), m("ust10", "10-year yield", 2)].filter(Boolean);
    if (mks.length) L.push("- Markets: " + mks.join(", "));
  }
  if (shipping) {
    const down = Object.entries(shipping.traffic || {}).filter(([, v]) => v && v.status !== "normal").map(([k, v]) => `${k} ${v.status}`);
    L.push("SEA LANES:");
    L.push("- Chokepoints not normal: " + (down.length ? down.join(", ") : "none"));
    const b = shipping.prices && shipping.prices.brent; if (b) L.push(`- Brent crude $${b.value.toFixed(2)} (${b.ch30 != null ? (b.ch30 >= 0 ? "+" : "") + b.ch30.toFixed(1) + "% in 30 days" : ""})`);
    const h = shipping.prices && shipping.prices.heat; if (h) L.push(`- NY Harbor heating oil $${h.value.toFixed(2)}/gal`);
  }
  return L.join("\n");
}

export const SYSTEM = "You write the morning brief for Corridor Pulse, a personal dashboard for a resident of Chelsea, Massachusetts. " +
  "Use only the facts given. Do not add events, numbers, causes or predictions that are not in them, and do not take sides on political questions. " +
  "Write plain, calm American English for a busy reader: no hype, no headings, no bullet points, no markdown. " +
  "Three short paragraphs, 120 to 170 words in all: first what matters in Chelsea and Boston today, then the world, then markets and the sea lanes. " +
  "Lead with anything critical. If a section has nothing notable, say so in one short sentence. Conflict reporting counts are news volume, not confirmed events; say 'reporting' rather than claiming events happened.";

export function briefRequest(facts, model = DEFAULT_MODEL) {
  return { model, max_tokens: 650, ...thinkingFor(model), system: SYSTEM, messages: [{ role: "user", content: "Today's facts:\n\n" + facts + "\n\nWrite the brief." }] };
}
// The brief's text, or null when the reply can't be used (a refusal or a reply cut off at max_tokens counts as unusable).
export function parseBriefResponse(j) {
  if (stopProblem(j)) return null;
  const text = replyText(j);
  return text ? text.replace(/^#+\s.*\n/gm, "").replace(/\*\*/g, "").trim() : null;
}
export async function writeBrief(fetchFn, facts, env = process.env) {
  if (!env.ANTHROPIC_API_KEY) return { error: "no ANTHROPIC_API_KEY" };
  const body = briefRequest(facts, env.BRIEF_MODEL || DEFAULT_MODEL);
  const r = await fetchFn("https://api.anthropic.com/v1/messages", { method: "POST", signal: AbortSignal.timeout(25000), headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" }, body: JSON.stringify(body) });
  const txt = await r.text();
  if (!r.ok) return { error: "HTTP " + r.status + " " + txt.slice(0, 160) };
  const j = JSON.parse(txt), text = parseBriefResponse(j);
  return text ? { text, model: body.model } : { error: stopProblem(j) || "empty reply" };
}

// ---------- The weekly digest (Sundays) ----------
const KIND_NAME = { weather: "weather alerts", transit: "MBTA disruptions", air: "air quality", quake: "big earthquakes", space: "geomagnetic storms", conflict: "conflict reporting", shipping: "chokepoint changes", energy: "oil moves", sea: "incidents at sea", storm: "tropical storms", water: "Panama water", tide: "flood tides", river: "rising rivers", disaster: "disaster alerts", advisory: "travel advisory changes", internet: "internet outages", markets: "market stress", convergence: "convergences", city: "Chelsea city updates" };
export function weekFacts({ changes, daily, world, shipping }, now = Date.now()) {
  const wk = (changes || []).filter((e) => now - Date.parse(e.t) < 7 * 864e5);
  const L = ["THE LAST SEVEN DAYS: " + wk.length + " notable changes."];
  const by = {}; for (const e of wk) by[e.kind] = (by[e.kind] || 0) + 1;
  if (wk.length) L.push("- By kind: " + Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${KIND_NAME[k] || k} ${n}`).join(", "));
  for (const e of wk.filter((e) => e.sev === "crit").slice(0, 12)) L.push(`- [critical] ${e.title}${e.detail ? " (" + e.detail + ")" : ""}`);
  for (const e of wk.filter((e) => e.sev === "warn").slice(0, 12)) L.push(`- ${e.title}`);
  const d = (daily || []).slice(-8);
  const first = d[0], last = d[d.length - 1];
  const delta = (k, nm, dp = 1) => (first && last && first[k] != null && last[k] != null ? `${nm} ${first[k].toFixed(dp)} to ${last[k].toFixed(dp)}` : null);
  const moves = [delta("brent", "Brent $", 0), delta("vix", "VIX"), delta("risk", "top country risk", 0)].filter(Boolean);
  if (moves.length) L.push("- Over the week: " + moves.join("; "));
  if (world && world.risk) L.push("- Highest risk now: " + world.risk.slice(0, 5).map((c) => `${c.country} ${c.score}`).join(", "));
  if (shipping && shipping.traffic) { const off = Object.entries(shipping.traffic).filter(([, v]) => v && v.status !== "normal").map(([k, v]) => k + " " + v.status); L.push("- Chokepoints not normal: " + (off.length ? off.join(", ") : "none")); }
  return L.join("\n");
}
export const SYSTEM_WEEK = SYSTEM.replace("the morning brief", "the weekly digest").replace("Three short paragraphs, 120 to 170 words in all: first what matters in Chelsea and Boston today, then the world, then markets and the sea lanes.", "Three short paragraphs, 150 to 220 words in all: what happened in Chelsea and Boston this week, then the world, then markets and the sea lanes, noting what changed over the week.");
// Without an AI key, a plain digest built from the counts and the critical items.
export function computedDigest(facts) {
  const lines = facts.split("\n");
  const head = lines[0].replace("THE LAST SEVEN DAYS: ", "This week: ").replace(/\.$/, "");
  const kinds = (lines.find((l) => l.startsWith("- By kind: ")) || "").replace("- By kind: ", "");
  const crit = lines.filter((l) => l.startsWith("- [critical] ")).map((l) => l.replace("- [critical] ", "")).slice(0, 5);
  const moves = (lines.find((l) => l.startsWith("- Over the week: ")) || "").replace("- Over the week: ", "");
  return [head + (kinds ? " (" + kinds + ")." : "."), crit.length ? "Most serious: " + crit.join("; ") + "." : "Nothing critical was recorded.", moves ? "Over the week: " + moves + "." : ""].filter(Boolean).join("\n\n");
}
export async function writeDigest(fetchFn, facts, env = process.env) {
  if (!env.ANTHROPIC_API_KEY) return { text: computedDigest(facts), model: null };
  const body = { ...briefRequest(facts, env.BRIEF_MODEL || DEFAULT_MODEL), system: SYSTEM_WEEK, max_tokens: 900 };
  body.messages = [{ role: "user", content: "This week's facts:\n\n" + facts + "\n\nWrite the digest." }];
  try {
    const r = await fetchFn("https://api.anthropic.com/v1/messages", { method: "POST", signal: AbortSignal.timeout(25000), headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" }, body: JSON.stringify(body) });
    const txt = await r.text(), j = r.ok ? JSON.parse(txt) : null, text = j ? parseBriefResponse(j) : null;
    return text ? { text, model: body.model } : { text: computedDigest(facts), model: null, error: r.ok ? stopProblem(j) || "empty reply" : "HTTP " + r.status };
  } catch (e) { return { text: computedDigest(facts), model: null, error: String(e.message || e) }; }
}
