// Every 10 minutes: Boston Harbor tide, Bluebikes near the corridor, planes around Logan, river gauges, Boston 311.
// Optional: OPENSKY_CLIENT_ID and OPENSKY_CLIENT_SECRET (a free OpenSky API client) for more reliable plane data.
import { getStore } from "@netlify/blobs";
import { collectLocal } from "../lib/local.mjs";
import { diffLocal, appendChanges } from "../lib/changes.mjs";

export default async () => {
  const store = getStore("pulse");
  const prev = await store.get("local", { type: "json" });
  const snap = await collectLocal(fetch, prev, process.env);
  await store.setJSON("local", snap);
  const ch = diffLocal(prev, snap);
  if (ch.length) await store.setJSON("changes-local", appendChanges(await store.get("changes-local", { type: "json" }), ch));
  console.log("local", snap.t, "errors:", snap.errors.join(" | ") || "none");
};

export const config = { schedule: "*/10 * * * *" };
