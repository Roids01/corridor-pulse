// A Telegram bot for Corridor Pulse. Ask it "brief", "commute", "tide", "ships", "grid", "snow", "garden",
// "world", "changes" or "weather"; it also forwards the serious alerts that go to ntfy.
// Setup: TELEGRAM_BOT_TOKEN (from @BotFather), TELEGRAM_SECRET (any long random string),
// TELEGRAM_CHAT_ID (the bot tells you yours the first time you message it).
const fmtT = (t) => new Date(t).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", hour: "numeric", minute: "2-digit" });
const clock = (t) => new Date(t).toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" });
export const COMMANDS = ["brief", "commute", "tide", "weather", "ships", "grid", "snow", "garden", "world", "changes", "help"];
const ALIASES = { t: "commute", mbta: "commute", blue: "commute", train: "commute", bus: "commute", harbor: "ships", lng: "ships", power: "grid", frost: "garden", risk: "world", news: "changes", wx: "weather", start: "help" };
export function commandOf(text) {
  const w = String(text || "").trim().toLowerCase().replace(/^\//, "").split(/[\s@]+/)[0];
  if (COMMANDS.includes(w)) return w;
  if (ALIASES[w]) return ALIASES[w];
  const s = String(text || "").toLowerCase();
  if (/blue line|green line|\bthe t\b|111|commute|late/.test(s)) return "commute";
  if (/tide|flood/.test(s)) return "tide";
  return "help";
}
export function answer(cmd, D) {
  const { brief, home, local, latest, harbor, world, changes } = D;
  switch (cmd) {
    case "brief": return brief && brief.text ? "Morning brief (" + fmtT(brief.t) + ")\n\n" + brief.text : "No brief yet today.";
    case "commute": {
      const c = home && home.commute; const L = [];
      if (c && c.work) L.push(`To Brigham Circle if you left now: ${c.work.min} min${c.usualWork ? ` (usual ${c.usualWork})` : ""}, arriving ${clock(c.work.legs[c.work.legs.length - 1].arr)}.`);
      if (c && c.home) L.push(`Home to Chelsea: ${c.home.min} min${c.usualHome ? ` (usual ${c.usualHome})` : ""}.`);
      if (latest && latest.transit) L.push(latest.transit.severe ? "There is a suspension or shuttle on a corridor route." : `${latest.transit.today} MBTA alerts on corridor routes today.`);
      return L.length ? L.join("\n") : "No commute data yet.";
    }
    case "tide": { const t = local && local.tide; if (!t) return "No tide data yet."; return `Boston Harbor ${t.ft.toFixed(1)} ft, ${t.trend || "steady"}${t.flood ? ` — ${t.flood} flooding` : ""}.` + (t.nextHigh ? `\nNext high ${t.nextHigh.ft.toFixed(1)} ft at ${fmtT(t.nextHigh.t)}${t.nextHighFlood ? ` (${t.nextHighFlood} flood stage)` : ""}.` : ""); }
    case "weather": { const g = home && home.garden; const n = g && g.now; if (!n) return "No weather yet."; const a = (latest && latest.nws) || []; return `Chelsea ${n.f}°F, ${n.sky}${n.feels != null && n.feels !== n.f ? `, feels ${n.feels}°` : ""}, wind ${n.wind} mph.` + (g.days && g.days[1] ? `\nTomorrow ${g.days[1].hi}°/${g.days[1].lo}°.` : "") + (a.length ? "\nAlerts: " + a.join(", ") : ""); }
    case "ships": { if (!harbor || !harbor.ships) return "No harbor data yet."; const top = harbor.ships.slice(0, 8).map((s) => `• ${s.n || "MMSI " + s.m} — ${s.kind}, ${s.zone === "mystic" ? "Mystic River" : s.zone === "creek" ? "Chelsea Creek" : s.zone === "conley" ? "Conley" : s.zone === "inner" ? "inner harbor" : "outer harbor"}${s.d ? ", to " + s.d : ""}`); return `${harbor.n} ships in Boston Harbor (${harbor.tankers} tankers).\n` + top.join("\n"); }
    case "grid": { const g = home && home.grid; if (!g) return "No grid data yet."; return `New England is generating ${g.total.toLocaleString()} MW: ` + g.mix.slice(0, 4).map((m) => `${m.k} ${Math.round(m.pct)}%`).join(", ") + `. Clean share ${g.cleanPct}%.` + (g.oilPct >= 1 ? ` Oil ${g.oilPct}%.` : ""); }
    case "snow": { const w = home && home.winter; if (!w) return "No winter data yet."; const P = Object.values(w.places || {}).filter(Boolean); const L = P.map((p) => `${p.name}: ${p.active ? "parking ban / snow emergency in effect" : "no parking ban"}` + (p.snow[0] ? ` — ${p.snow[0].text}` : "")); if ((w.alerts || []).length) L.push("NWS: " + w.alerts.map((a) => a.event).join(", ")); return L.join("\n") || "Nothing reported."; }
    case "garden": { const g = home && home.garden; if (!g) return "No garden data yet."; return `Tonight's low ${g.tonight}°F${g.tonightLevel ? ` — ${g.tonightLevel}` : ""}. Soil ${g.soil}°F.` + (g.nextFrost ? `\nNext frost in the forecast: ${g.nextFrost.d} (${g.nextFrost.lo}°).` : "\nNo frost in the 7-day forecast.") + (g.season ? `\nGrowing degree days since ${g.season.since}: ${g.season.gdd}.` : ""); }
    case "world": { if (!world) return "No world data yet."; return "Highest country risk: " + (world.risk || []).slice(0, 6).map((c) => `${c.country} ${c.score}`).join(", ") + "." + ((world.hotspots || [])[0] ? `\nMost reported: ${world.hotspots[0].name}.` : ""); }
    case "changes": { const c = (changes || []).slice(0, 6); return c.length ? c.map((e) => `• ${e.title}${e.detail ? " — " + e.detail : ""} (${fmtT(e.t)})`).join("\n") : "Nothing new."; }
    default: return "Ask me: brief, commute, tide, weather, ships, grid, snow, garden, world or changes.";
  }
}
export async function sendTelegram(fetchFn, env, chatId, text) {
  if (!env.TELEGRAM_BOT_TOKEN || !chatId) return false;
  const r = await fetchFn(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: "POST", signal: AbortSignal.timeout(8000), headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: chatId, text: String(text).slice(0, 4000), disable_web_page_preview: true }) });
  return r.ok;
}
