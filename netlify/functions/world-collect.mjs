// Every 15 minutes: conflict hotspots, disasters, internet outages and military aircraft;
// every 3 hours: travel advisories, markets and CISA's exploited-vulnerabilities list.
import { getStore } from "@netlify/blobs";
import { collectWorld } from "../lib/world.mjs";
import { diffWorld } from "../lib/changes.mjs";
import { recordChanges } from "../lib/notify.mjs";

export default async () => {
  const store = getStore("pulse");
  const prev = await store.get("world", { type: "json" });
  const snap = await collectWorld(fetch, prev);
  await store.setJSON("world", snap);
  const ch = diffWorld(prev, snap);
  await recordChanges(store, "changes-world", ch);
  console.log("world", snap.t, "errors:", snap.errors.join(" | ") || "none");
};

export const config = { schedule: "5,20,35,50 * * * *" };
