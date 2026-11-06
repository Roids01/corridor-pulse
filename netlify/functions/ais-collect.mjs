// Every 15 minutes: listens to aisstream.io for about 18 seconds and saves the ships seen near
// each chokepoint and in Boston Harbor. Needs an AISSTREAM_API_KEY environment variable in Netlify.
import { getStore } from "@netlify/blobs";
import { recordHealth } from "../lib/health.mjs";
import WebSocket from "ws";
import { sampleAis, trimTypes, trimInfo, appendAisHistory } from "../lib/shipping.mjs";
import { updateHarbor } from "../lib/harbor.mjs";

export default async () => {
  const key = process.env.AISSTREAM_API_KEY;
  if (!key) { console.log("ais: no AISSTREAM_API_KEY set, skipping"); return; }
  const store = getStore("pulse");
  // when a Raspberry Pi is streaming ships (pi/ais-stream.mjs), let it do the work
  const st = await store.get("ais-status", { type: "json" });
  if (st && st.source === "pi" && Date.now() - Date.parse(st.t) < 5 * 6e4) { console.log("ais: the Pi is streaming, skipping the sample"); return; }
  const [types, hist, info] = await Promise.all([store.get("ais-types", { type: "json" }), store.get("ais-history", { type: "json" }), store.get("ais-info", { type: "json" })]);
  const r = await sampleAis(WebSocket, key, 18000, types || {}, info || {});
  const t = new Date().toISOString();
  if (r.error && !r.ships.length) { console.log("ais error:", r.error); await store.setJSON("ais-status", { t, error: r.error }); await recordHealth(store, "ais-status", t, ["aisstream: " + r.error]); return; }
  await Promise.all([
    store.setJSON("ais", { t, ships: r.ships, boxes: r.boxes, error: r.error || null }),
    store.setJSON("ais-types", trimTypes(r.types)),
    store.setJSON("ais-history", appendAisHistory(hist, t, r.boxes)),
    store.setJSON("ais-status", { t, error: r.error || null }),
    store.setJSON("ais-info", trimInfo(r.info)),
    updateHarbor(store, r.ships)
  ]);
  await recordHealth(store, "ais-status", t, r.error ? ["aisstream: " + r.error] : []);
  console.log("ais", t, r.ships.length, "ships", r.error || "");
};

export const config = { schedule: "*/15 * * * *" };
