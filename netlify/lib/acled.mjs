// ACLED (Armed Conflict Location & Event Data): verified, coded conflict events. Needs a free ACLED account
// (ACLED_EMAIL and ACLED_PASSWORD in Netlify). ACLED's terms limit public redistribution, so /api/acled only
// answers with the private VIEW_TOKEN, and the pages show it only in a browser that has opened ?view=<token>.
import { getJSON } from "./core.mjs";
export const ACLED_TOKEN = "https://acleddata.com/oauth/token";
export const ACLED_READ = "https://acleddata.com/api/acled/read";
const FIELDS = "event_id_cnty|event_date|event_type|sub_event_type|actor1|country|admin1|location|latitude|longitude|fatalities|notes";
export async function acledToken(fetchFn, email, password) {
  const r = await fetchFn(ACLED_TOKEN, { method: "POST", signal: AbortSignal.timeout(15000), headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ username: email, password, grant_type: "password", client_id: "acled", scope: "authenticated" }).toString() });
  if (!r.ok) throw new Error("acled token HTTP " + r.status);
  const j = JSON.parse(await r.text()); if (!j.access_token) throw new Error("acled: no token"); return j.access_token;
}
export function acledUrl(now = Date.now(), days = 30) {
  const d = (ms) => new Date(ms).toISOString().slice(0, 10);
  return ACLED_READ + "?" + new URLSearchParams({ _format: "json", event_date: d(now - days * 864e5) + "|" + d(now), event_date_where: "BETWEEN", fields: FIELDS, limit: "5000" });
}
export function parseAcled(j) {
  const ev = (((j || {}).data) || []).map((e) => ({ id: e.event_id_cnty, d: e.event_date, type: e.event_type, sub: e.sub_event_type, actor: String(e.actor1 || "").slice(0, 60), country: e.country, admin1: e.admin1, place: e.location, lat: +e.latitude, lon: +e.longitude, dead: +e.fatalities || 0, notes: String(e.notes || "").slice(0, 240) }))
    .filter((e) => isFinite(e.lat) && isFinite(e.lon));
  if (!ev.length) return null;
  const by = {}; for (const e of ev) { const c = (by[e.country] = by[e.country] || { country: e.country, n: 0, dead: 0, types: {} }); c.n++; c.dead += e.dead; c.types[e.type] = (c.types[e.type] || 0) + 1; }
  const countries = Object.values(by).map((c) => ({ ...c, top: Object.entries(c.types).sort((a, b) => b[1] - a[1])[0][0] })).sort((a, b) => b.dead - a.dead || b.n - a.n).slice(0, 25);
  const latest = ev.reduce((m, e) => (e.d > m ? e.d : m), "");
  // keep the deadliest and most recent events for the map
  const pts = ev.slice().sort((a, b) => b.dead - a.dead || (a.d < b.d ? 1 : -1)).slice(0, 1500);
  return { n: ev.length, dead: ev.reduce((s, e) => s + e.dead, 0), latest, countries, events: pts };
}
// ACLED explains refusals in the body ("Your account is restricted to ... the Data Export Tool"); keep that text
export function acledMessage(txt) {
  try { const j = JSON.parse(txt); const m = j.message || j.error || (j.messages && j.messages[0]) || (j.data && j.data.message); return m ? String(typeof m === "string" ? m : m.message || JSON.stringify(m)).replace(/\s+/g, " ").slice(0, 220) : ""; }
  catch (e) { return String(txt || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160); }
}
export async function collectAcled(fetchFn, env, now = Date.now()) {
  const tok = await acledToken(fetchFn, env.ACLED_EMAIL, env.ACLED_PASSWORD);
  const r = await fetchFn(acledUrl(now), { signal: AbortSignal.timeout(60000), headers: { Accept: "application/json", Authorization: "Bearer " + tok, "User-Agent": "corridor-pulse (personal dashboard)" } });
  const txt = await r.text();
  if (!r.ok) throw new Error("HTTP " + r.status + (acledMessage(txt) ? ": " + acledMessage(txt) : ""));
  const j = JSON.parse(txt);
  if (j && j.status && j.status !== 200) throw new Error("acled status " + j.status);
  return parseAcled(j);
}
