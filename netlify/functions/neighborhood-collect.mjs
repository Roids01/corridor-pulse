// EPA facility compliance in Chelsea and Zillow rents for Chelsea and its neighbors. Checks daily but only refreshes
// once a week (or sooner if the last run failed or there's nothing yet), so a new deploy fills in the next morning.
import { getStore } from "@netlify/blobs";
import { collectEnv } from "../lib/env.mjs";
import { collectHousing } from "../lib/housing.mjs";
import { recordHealth } from "../lib/health.mjs";

export default async () => {
  const store = getStore("pulse");
  const [pe, ph] = await Promise.all([store.get("env", { type: "json" }), store.get("housing", { type: "json" })]);
  const age = (x) => (x && x.t ? Date.now() - Date.parse(x.t) : Infinity), ok = (x) => x && !(x.errors || []).length;
  if (age(pe) < 6.5 * 864e5 && age(ph) < 6.5 * 864e5 && ok(pe) && ok(ph)) return;
  const [env, housing] = await Promise.all([collectEnv(fetch, pe), collectHousing(fetch, ph)]);
  await Promise.all([store.setJSON("env", env), store.setJSON("housing", housing)]);
  await recordHealth(store, "neighborhood", new Date().toISOString(), [...env.errors, ...housing.errors], fetch, { immediate: true });
  console.log("neighborhood:", env.count, "facilities;", Object.keys(housing.zips || {}).length, "zips; errors:", [...env.errors, ...housing.errors].join(" | ") || "none");
};

export const config = { schedule: "41 10 * * *" };
