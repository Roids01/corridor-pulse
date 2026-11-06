// Runs every hour on Netlify. Saves the latest snapshot and a rolling 31-day history.
import { getStore } from "@netlify/blobs";
import { collect, historyRow, appendHistory, collectEcon } from "../lib/core.mjs";
import { diffPulse, appendChanges } from "../lib/changes.mjs";

export default async () => {
  const store = getStore("pulse");
  const prev = await store.get("latest", { type: "json" });
  const snap = await collect(fetch, { mbtaKey: process.env.MBTA_API_KEY || "" });
  await store.setJSON("latest", snap);
  const ch = diffPulse(prev, snap);
  if (ch.length) await store.setJSON("changes-pulse", appendChanges(await store.get("changes-pulse", { type: "json" }), ch));
  const hist = (await store.get("history", { type: "json" })) || [];
  await store.setJSON("history", appendHistory(hist, historyRow(snap)));
  // economic numbers change monthly; fetch them once a day
  const econ = await store.get("econ", { type: "json" });
  if (!econ || Date.now() - Date.parse(econ.t) > 864e5) { const e = await collectEcon(fetch); if (e.unemp || e.cpi || !econ) await store.setJSON("econ", e); }
  console.log("collected", snap.t, "errors:", snap.errors.join(" | ") || "none");
};

export const config = { schedule: "17 * * * *" };
