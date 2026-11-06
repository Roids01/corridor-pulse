// Runs every hour on Netlify. Saves the latest snapshot and a rolling 31-day history.
import { getStore } from "@netlify/blobs";
import { recordHealth } from "../lib/health.mjs";
import { collect, historyRow, appendHistory, collectEcon } from "../lib/core.mjs";
import { diffPulse } from "../lib/changes.mjs";
import { recordChanges } from "../lib/notify.mjs";
import { dailyRow, upsertDaily, todayKey } from "../lib/daily.mjs";

export default async () => {
  const store = getStore("pulse");
  const prev = await store.get("latest", { type: "json" });
  const snap = await collect(fetch, { mbtaKey: process.env.MBTA_API_KEY || "" });
  // GDELT is often slow: keep the last good headlines and trend rather than a blank panel
  if (prev && prev.conflict) {
    if (!snap.conflict) snap.conflict = { ...prev.conflict, stale: prev.conflict.stale || prev.t };
    else { if (snap.conflict.count == null && prev.conflict.articles) { snap.conflict.articles = prev.conflict.articles; snap.conflict.count = prev.conflict.count; } if (snap.conflict.ratio == null) { snap.conflict.ratio = prev.conflict.ratio; snap.conflict.timeline = prev.conflict.timeline; } }
  }
  await store.setJSON("latest", snap);
  await recordHealth(store, "latest", snap.t, snap.errors);
  const ch = diffPulse(prev, snap);
  await recordChanges(store, "changes-pulse", ch);
  const hist = appendHistory((await store.get("history", { type: "json" })) || [], historyRow(snap));
  await store.setJSON("history", hist);
  // today's rollup, with a few numbers from the other collectors, kept for years
  const [ship, world, daily] = await Promise.all(["shipping", "world", "daily"].map((k) => store.get(k, { type: "json" })));
  const extra = { brent: ship && ship.prices && ship.prices.brent ? ship.prices.brent.value : null, vix: world && world.markets && world.markets.vix ? world.markets.vix.value : null,
    hot: world && world.hotspots ? world.hotspots.reduce((a, h) => a + h.n, 0) : null, risk: world && world.risk && world.risk[0] ? world.risk[0].score : null,
    red: world && world.disasters ? world.disasters.filter((d) => d.level === "red").length : null };
  await store.setJSON("daily", upsertDaily(daily, dailyRow(todayKey(snap.t), hist, extra)));
  // economic numbers change monthly; fetch them once a day
  const econ = await store.get("econ", { type: "json" });
  if (!econ || Date.now() - Date.parse(econ.t) > 864e5) { const e = await collectEcon(fetch); if (e.unemp || e.cpi || !econ) await store.setJSON("econ", e); }
  console.log("collected", snap.t, "errors:", snap.errors.join(" | ") || "none");
};

export const config = { schedule: "17 * * * *" };
