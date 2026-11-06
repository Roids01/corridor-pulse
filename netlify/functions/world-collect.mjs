// Every 15 minutes: conflict hotspots, disasters, internet outages and military aircraft;
// every 3 hours: travel advisories, markets and CISA's exploited-vulnerabilities list.
import { getStore } from "@netlify/blobs";
import { recordHealth } from "../lib/health.mjs";
import { collectWorld } from "../lib/world.mjs";
import { diffWorld } from "../lib/changes.mjs";
import { recordChanges } from "../lib/notify.mjs";
import { saveFrame } from "../lib/replay.mjs";
import { riskDaily } from "../lib/risk.mjs";
import { collectAcled } from "../lib/acled.mjs";

export default async () => {
  const store = getStore("pulse");
  const prev = await store.get("world", { type: "json" });
  const snap = await collectWorld(fetch, prev);
  await store.setJSON("world", snap);
  await recordHealth(store, "world", snap.t, snap.errors);
  const ch = diffWorld(prev, snap);
  await recordChanges(store, "changes-world", ch);
  // each country's score day by day, for the Countries page
  try { await store.setJSON("risk-daily", riskDaily(await store.get("risk-daily", { type: "json" }), snap.t, snap.risk || [])); } catch (e) { console.log("risk-daily:", e.message); }
  // map replay: one frame an hour
  try { const [ais, shipping] = await Promise.all([store.get("ais", { type: "json" }), store.get("shipping", { type: "json" })]); await saveFrame(store, { world: snap, ais, shipping }); } catch (e) { console.log("replay:", e.message); }
  // ACLED, every 6 hours, only with an account
  if (process.env.ACLED_EMAIL && process.env.ACLED_PASSWORD) {
    const old = await store.get("acled", { type: "json" });
    if (!old || Date.now() - Date.parse(old.t) > 6 * 36e5) {
      try { const a = await collectAcled(fetch, process.env); await store.setJSON("acled", { t: new Date().toISOString(), ...(a || {}), error: a ? null : "empty" }); await recordHealth(store, "acled", new Date().toISOString(), a ? [] : ["acled: empty"]); }
      catch (e) { await store.setJSON("acled", { ...(old || {}), t: old ? old.t : new Date().toISOString(), tried: new Date().toISOString(), error: String(e.message || e) }); await recordHealth(store, "acled", new Date().toISOString(), ["acled: " + String(e.message || e)]); console.log("acled:", e.message); }
    }
  }
  console.log("world", snap.t, "errors:", snap.errors.join(" | ") || "none");
};

export const config = { schedule: "5,20,35,50 * * * *" };
