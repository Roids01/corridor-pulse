// Every 20 minutes: Boston Harbor tide, Bluebikes near the corridor, planes around Logan, river gauges, Boston 311.
// Optional: OPENSKY_CLIENT_ID and OPENSKY_CLIENT_SECRET (a free OpenSky API client) for more reliable plane data.
import { getStore } from "@netlify/blobs";
import { recordHealth } from "../lib/health.mjs";
import { collectLocal } from "../lib/local.mjs";
import { diffLocal } from "../lib/changes.mjs";
import { recordChanges } from "../lib/notify.mjs";

export default async () => {
  const store = getStore("pulse");
  const prev = await store.get("local", { type: "json" });
  const snap = await collectLocal(fetch, prev, process.env);
  await store.setJSON("local", snap);
  await recordHealth(store, "local", snap.t, snap.errors);
  const ch = diffLocal(prev, snap);
  await recordChanges(store, "changes-local", ch);
  console.log("local", snap.t, "errors:", snap.errors.join(" | ") || "none");
};

export const config = { schedule: "7,27,47 * * * *" };
