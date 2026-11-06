// Once a day it checks; once a week it refreshes: World Bank indicators for every country (economy, people,
// security, displacement), for the Countries page and the country briefings. No key needed.
import { getStore } from "@netlify/blobs";
import { recordHealth } from "../lib/health.mjs";
import { collectCountries } from "../lib/countries.mjs";

export default async () => {
  const store = getStore("pulse");
  const prev = await store.get("countries", { type: "json" });
  if (prev && prev.t && Date.now() - Date.parse(prev.t) < 6.5 * 864e5 && !(prev.errors || []).length) { console.log("countries: fresh"); return; }
  const snap = await collectCountries(fetch, prev);
  if (snap.countries && snap.countries.length) await store.setJSON("countries", snap);
  await recordHealth(store, "countries", new Date().toISOString(), snap.errors || []);
  console.log("countries", snap.t, (snap.countries || []).length, "errors:", (snap.errors || []).join(" | ") || "none");
};

export const config = { schedule: "23 4 * * *" };
