// Runs every hour on Netlify (at :47, away from the main collector's GDELT calls).
// Chokepoint traffic (IMF PortWatch), energy prices (FRED), incidents (NGA, GDELT) and storms (NOAA NHC, NASA EONET).
import { getStore } from "@netlify/blobs";
import { collectShipping } from "../lib/shipping.mjs";
import { diffShipping } from "../lib/changes.mjs";
import { recordChanges } from "../lib/notify.mjs";

export default async () => {
  const store = getStore("pulse");
  const prev = await store.get("shipping", { type: "json" });
  const snap = await collectShipping(fetch, prev);
  await store.setJSON("shipping", snap);
  const ch = diffShipping(prev, snap);
  await recordChanges(store, "changes-shipping", ch);
  console.log("shipping", snap.t, "errors:", snap.errors.join(" | ") || "none");
};

export const config = { schedule: "47 * * * *" };
