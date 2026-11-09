// Phone alerts through ntfy (https://ntfy.sh, open source). Set NTFY_TOPIC in Netlify to a long, hard-to-guess
// name, install the ntfy app and subscribe to the same topic. NTFY_LEVEL: "crit" (default) or "warn" for more.
// NTFY_SERVER for a self-hosted server; NTFY_TOKEN if your server needs one.
import { appendChanges } from "./changes.mjs";

export const SITE = process.env.SITE_URL || process.env.URL || "https://roidswarroom.netlify.app";
const RANK = { info: 0, ok: 0, warn: 1, crit: 2 };
const TAGS = { weather: "cloud_with_rain", transit: "train", tide: "ocean", river: "ocean", shipping: "ship", energy: "oil_drum", sea: "anchor", storm: "cyclone", disaster: "rotating_light", advisory: "passport_control", internet: "satellite", markets: "chart_with_downwards_trend", convergence: "warning", quake: "earth_americas", conflict: "crossed_swords", city: "classical_building", brief: "newspaper", garden: "seedling", snow: "snowflake", grid: "zap", harbor: "ship" };

export function pickAlerts(events, level = "crit", max = 4) {
  const min = RANK[level] ?? 2;
  return (events || []).filter((e) => (RANK[e.sev] ?? 0) >= min).slice(0, max);
}
export function ntfyRequest(e, env = process.env) {
  const server = (env.NTFY_SERVER || "https://ntfy.sh").replace(/\/+$/, "");
  const headers = { Title: asciiHeader(e.title).slice(0, 120), Priority: e.sev === "crit" ? "high" : "default", Tags: TAGS[e.kind] || "bell" };
  const link = e.link ? (/^https?:/.test(e.link) ? e.link : SITE + e.link) : SITE + "/";
  headers.Click = link;
  if (e.sim) headers.Actions = "view, Try it in the simulator, " + SITE + "/simulator/#shock=" + encodeURIComponent(e.sim);
  if (env.NTFY_TOKEN) headers.Authorization = "Bearer " + env.NTFY_TOKEN;
  return { url: server + "/" + encodeURIComponent(env.NTFY_TOPIC), init: { method: "POST", headers, body: (e.detail || e.title).slice(0, 1000) } };
}
// HTTP headers must be plain ASCII; keep the gist of curly quotes and dashes.
const asciiHeader = (s) => String(s || "").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/×/g, "x").replace(/[^\x20-\x7E]/g, "");

export async function sendAlerts(fetchFn, events, env = process.env) {
  const tg = env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID;
  if (!env.NTFY_TOPIC && !tg) return 0;
  let n = 0;
  for (const e of pickAlerts(events, env.NTFY_LEVEL || "crit")) {
    if (env.NTFY_TOPIC) { const { url, init } = ntfyRequest(e, env); try { const r = await fetchFn(url, { ...init, signal: AbortSignal.timeout(8000) }); if (r.ok) n++; } catch (err) {} }
    // the same alerts to Telegram, when the bot is set up
    if (tg) { try { const r = await fetchFn(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: "POST", signal: AbortSignal.timeout(8000), headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: (e.sev === "crit" ? "🔴 " : "🟡 ") + e.title + (e.detail ? "\n" + e.detail : ""), disable_web_page_preview: true }) }); if (r.ok && !env.NTFY_TOPIC) n++; } catch (err) {} }
  }
  return n;
}

// Save new changes to a collector's list and send the serious ones to your phone.
export async function recordChanges(store, key, events, fetchFn = fetch) {
  if (!events || !events.length) return;
  await store.setJSON(key, appendChanges(await store.get(key, { type: "json" }), events));
  await sendAlerts(fetchFn, events);
  // and to everyone who turned on phone alerts in Settings, by their own topics
  if (process.env.VAPID_PUBLIC_KEY) { try { const [{ getStore }, { fanout }] = await Promise.all([import("@netlify/blobs"), import("./push.mjs")]); const r = await fanout(getStore("push"), events, process.env, null, SITE); if (r.sent || r.gone) console.log("push", key, r); } catch (e) { console.log("push:", e.message); } }
}
