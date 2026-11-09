// Every 20 minutes: the door-to-door commute against a usual day, the New England grid, the garden, and the
// winter watch (snow emergencies, parking bans, street work). Optional: EIA_API_KEY for grid demand.
import { getStore } from "@netlify/blobs";
import { recordHealth } from "../lib/health.mjs";
import { collectHome, appendCommute, reliability } from "../lib/home.mjs";
import { diffHome } from "../lib/changes.mjs";
import { recordChanges } from "../lib/notify.mjs";

export default async () => {
  const store = getStore("pulse");
  const [prev, hist] = await Promise.all([store.get("home", { type: "json" }), store.get("commute-hist", { type: "json" })]);
  const { snap, row } = await collectHome(fetch, prev, process.env, Date.now(), hist || []);
  snap.reliability = { work: reliability(hist, "w"), home: reliability(hist, "h"), days: 28 };
  await store.setJSON("home", snap);
  await recordHealth(store, "home", snap.t, snap.errors);
  if (row && (row.w != null || row.h != null)) await store.setJSON("commute-hist", appendCommute(hist, row));
  await recordChanges(store, "changes-home", diffHome(prev, snap));
  console.log("home", snap.t, "errors:", snap.errors.join(" | ") || "none");
};

export const config = { schedule: "*/20 * * * *" };
