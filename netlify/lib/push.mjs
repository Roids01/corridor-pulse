// Phone alerts for anyone, through the browser's own push service (Web Push): no app, no Telegram, no account.
// Each subscriber picks topics in Settings and may add streets, words and countries; a subscription is stored by
// a hash of its push address and deleted as soon as the push service says it's gone.
// Needs VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY in Netlify (make them once: npx web-push generate-vapid-keys).
import { createHash } from "node:crypto";

export const TOPICS = {
  safety: "Snow emergencies, weather warnings, flood tides",
  transit: "MBTA suspensions and big delays on corridor routes",
  city: "New Chelsea meetings and agendas",
  mine: "Your streets and words on city pages",
  countries: "Countries you watch: warnings and big moves",
  garden: "Frost and freeze nights",
  follow: "Items you follow at City Hall"
};
// "Follow an item": a phrase matches a line when most of its meaningful words are in it (so "rent stabilization
// home-rule petition" still matches "the council voted on the rent stabilization petition").
const STOP = new Set("a an and the of for to on in at by with from about this that order resolution item city chelsea council councillor vote voted motion petition approve approved accept".split(" "));
export const words = (t) => [...new Set(String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/(\w)-(\w)/g, "$1$2").replace(/[^a-z0-9 ]+/g, " ").split(" ").filter((w) => w.length >= 3 && !STOP.has(w)))];
export function followMatch(phrase, text) { const P = words(phrase); if (!P.length) return false; const T = new Set(words(text)); const hit = P.filter((w) => T.has(w) || [...T].some((x) => x.length > 4 && w.length > 4 && (x.startsWith(w.slice(0, 5)) || w.startsWith(x.slice(0, 5))))).length; return hit >= Math.max(1, Math.ceil(P.length * 0.6)); }
// new summaries (agenda, minutes) mentioning what someone follows
export function followEvents(doc, kind, sum, s, t) {
  if (!(s.topics || []).includes("follow") || !(s.follows || []).length || !sum) return [];
  const lines = [...(sum.en || []), ...((sum.votes || []).map((v) => v.item + " (" + v.result + ")"))], out = [];
  for (const f of s.follows) { const hit = lines.find((l) => followMatch(f, l)); if (hit) out.push({ id: "follow:" + doc.url + ":" + f, t, kind: "city", sev: "info", title: (s.lang === "es" ? "Novedad sobre “" : "Update on “") + f.slice(0, 60) + "”", detail: (kind === "minutes" ? (s.lang === "es" ? "Acta: " : "Minutes: ") : (s.lang === "es" ? "Agenda: " : "Agenda: ")) + hit.slice(0, 200), link: "/civic.html#follow-card" }); }
  return out.slice(0, 2);
}
export const subKey = (endpoint) => "s-" + createHash("sha256").update(String(endpoint)).digest("hex").slice(0, 32);
const RANK = { info: 0, ok: 0, warn: 1, crit: 2 };
const WORLD = new Set(["conflict", "advisory", "convergence", "disaster", "internet", "quake"]);

export function cleanSub(b) {
  const s = b && b.sub;
  if (!s || typeof s.endpoint !== "string" || !/^https:\/\//.test(s.endpoint) || s.endpoint.length > 1000 || !s.keys || typeof s.keys.p256dh !== "string" || typeof s.keys.auth !== "string") return null;
  const list = (x, n, len = 60) => (Array.isArray(x) ? x : []).map((v) => String(v).trim().slice(0, len)).filter((v) => v.length >= 2).slice(0, n);
  return { sub: { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh.slice(0, 200), auth: s.keys.auth.slice(0, 100) } },
    topics: list(b.topics, 10, 20).filter((t) => TOPICS[t]), follows: list(b.follows, 20, 100), words: list(b.words, 20), streets: list(b.streets, 20), countries: list(b.countries, 30), lang: b.lang === "es" ? "es" : "en" };
}
// does this event go to this subscriber?
export function matches(e, s) {
  const T = new Set(s.topics || []), sev = RANK[e.sev] ?? 0;
  if (T.has("safety") && ["snow", "weather", "tide", "river", "storm"].includes(e.kind) && sev >= 1) return true;
  if (T.has("transit") && e.kind === "transit" && sev >= 1) return true;
  if (T.has("city") && e.kind === "city" && /^New on the calendar|agenda|^What happened/i.test(e.title)) return true;
  if (T.has("garden") && e.kind === "garden") return true;
  if (T.has("countries") && WORLD.has(e.kind) && (s.countries || []).some((c) => e.title.toLowerCase().includes(c.toLowerCase()))) return true;
  if (T.has("follow") && e.kind === "city" && (s.follows || []).some((f) => followMatch(f, e.title + " " + (e.detail || "")))) return true;
  if (T.has("mine") && e.kind === "city") { const txt = (e.title + " " + (e.detail || "")).toLowerCase(); if ([...(s.words || []), ...(s.streets || [])].some((w) => txt.includes(w.toLowerCase()))) return true; }
  return false;
}
// lines that are new on the city pages since the last check
export function newLines(prev, next) {
  const out = [];
  for (const [id, p] of Object.entries(next || {})) {
    const old = new Set(String(((prev || {})[id] || {}).text || "").split("\n"));
    if (!old.size || !(prev || {})[id]) continue; // first time we see a page: nothing is "new"
    for (const l of String(p.text || "").split("\n")) if (l.length >= 12 && l.length <= 600 && !old.has(l)) out.push({ page: p.name, url: p.url, line: l });
  }
  return out.slice(0, 200);
}
// your own words and streets in those new lines, as events for just you
export function wordEvents(lines, s, t) {
  if (!(s.topics || []).includes("mine")) return [];
  const ws = [...(s.words || []), ...(s.streets || [])].map((w) => [w, new RegExp("\\b" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+"), "i")]);
  const out = [];
  for (const L of lines) { const hit = ws.find(([, re]) => re.test(L.line)); if (hit) out.push({ id: "mine:" + L.line.slice(0, 60), t, kind: "city", sev: "info", title: (s.lang === "es" ? "“" + hit[0] + "” en la página " : "“" + hit[0] + "” on Chelsea's ") + L.page + (s.lang === "es" ? " de Chelsea" : " page"), detail: L.line.slice(0, 220), link: L.url }); }
  return out.slice(0, 3);
}
export const payload = (e, site) => JSON.stringify({ title: e.title.slice(0, 120), body: String(e.detail || "").slice(0, 240), url: e.link ? (/^https?:/.test(e.link) ? e.link : site + e.link) : site + "/", tag: String(e.id || e.title).slice(0, 64) });

// Send each subscriber what matches (at most three a run), and drop subscriptions the push service has retired.
export async function fanout(store, events, env = process.env, extra = null, site = "") {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY || (!events.length && !extra)) return { sent: 0 };
  const wp = (await import("web-push")).default;
  wp.setVapidDetails(env.VAPID_SUBJECT || site || "https://roidswarroom.netlify.app", env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
  const { blobs } = await store.list({ prefix: "s-" }); let sent = 0, gone = 0;
  const work = blobs.slice(0, 2000).map((b) => async () => {
    const s = await store.get(b.key, { type: "json" }); if (!s) return;
    const mine = events.filter((e) => matches(e, s)).concat(extra ? extra(s) : []).slice(0, 3);
    for (const e of mine) {
      try { await wp.sendNotification(s.sub, payload(e, site), { TTL: 6 * 3600, urgency: e.sev === "crit" ? "high" : "normal", timeout: 8000 }); sent++; }
      catch (err) { if (err.statusCode === 404 || err.statusCode === 410) { await store.delete(b.key); gone++; return; } }
    }
  });
  for (let i = 0; i < work.length; i += 20) await Promise.all(work.slice(i, i + 20).map((f) => f()));
  return { sent, gone, subs: blobs.length };
}
