// Every 15 minutes: conflict hotspots, disasters, internet outages and military aircraft;
// every 3 hours: travel advisories, markets and CISA's exploited-vulnerabilities list.
import { getStore } from "@netlify/blobs";
import { collectWorld } from "../lib/world.mjs";
import { diffWorld, appendChanges } from "../lib/changes.mjs";

export default async () => {
  const store = getStore("pulse");
  const prev = await store.get("world", { type: "json" });
  const snap = await collectWorld(fetch, prev);
  await store.setJSON("world", snap);
  const ch = diffWorld(prev, snap);
  if (ch.length) await store.setJSON("changes-world", appendChanges(await store.get("changes-world", { type: "json" }), ch));
  console.log("world", snap.t, "errors:", snap.errors.join(" | ") || "none");
};

export const config = { schedule: "5,20,35,50 * * * *" };
