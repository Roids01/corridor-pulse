// Every 30 minutes: is every collector still running on schedule? A collector that has stopped (a deploy that
// broke it, a function timing out before it logs) sends one alert, and another when it's back.
import { getStore } from "@netlify/blobs";
import { EXPECT, staleCollectors } from "../lib/health.mjs";
import { sendAlerts } from "../lib/notify.mjs";

export default async () => {
  const store = getStore("pulse"), keys = Object.keys(EXPECT);
  const H = await Promise.all(keys.map((k) => store.get("health-" + k, { type: "json" }).catch(() => null)));
  const last = {}; keys.forEach((k, i) => { const r = H[i] && H[i].runs; if (r && r.length) last[k] = r[r.length - 1].t; });
  const { state, alerts, back } = staleCollectors(last, (await store.get("watchdog", { type: "json" })) || {});
  await store.setJSON("watchdog", state);
  const t = new Date().toISOString();
  const ev = alerts.map((a) => ({ id: "watchdog:" + a.key + ":" + t, t, kind: "status", sev: "crit", title: "Collector stopped: " + a.key, detail: a.last ? "Last ran " + a.last : "No runs on record", link: "/status.html" }))
    .concat(back.map((k) => ({ id: "watchdog-ok:" + k + ":" + t, t, kind: "status", sev: "warn", title: "Collector running again: " + k, detail: "", link: "/status.html" })));
  if (ev.length) await sendAlerts(fetch, ev, { ...process.env, NTFY_LEVEL: "warn" });
  console.log("watchdog", Object.keys(last).length, "collectors checked;", alerts.length, "stopped;", back.length, "back");
};

export const config = { schedule: "8,38 * * * *" };
