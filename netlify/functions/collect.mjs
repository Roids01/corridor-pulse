// Runs every hour on Netlify. Saves the latest snapshot and a rolling 31-day history.
import { getStore } from "@netlify/blobs";
import { collect, historyRow, appendHistory } from "../lib/core.mjs";

export default async () => {
  const store = getStore("pulse");
  const snap = await collect(fetch, { mbtaKey: process.env.MBTA_API_KEY || "" });
  await store.setJSON("latest", snap);
  const hist = (await store.get("history", { type: "json" })) || [];
  await store.setJSON("history", appendHistory(hist, historyRow(snap)));
  console.log("collected", snap.t, "errors:", snap.errors.join(" | ") || "none");
};

export const config = { schedule: "17 * * * *" };
