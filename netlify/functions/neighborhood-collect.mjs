// Weekly (Mondays): EPA facility compliance in Chelsea and Zillow rents for Chelsea and its neighbors.
import { getStore } from "@netlify/blobs";
import { collectEnv } from "../lib/env.mjs";
import { collectHousing } from "../lib/housing.mjs";
import { recordHealth } from "../lib/health.mjs";

export default async () => {
  const store = getStore("pulse");
  const [pe, ph] = await Promise.all([store.get("env", { type: "json" }), store.get("housing", { type: "json" })]);
  const [env, housing] = await Promise.all([collectEnv(fetch, pe), collectHousing(fetch, ph)]);
  await Promise.all([store.setJSON("env", env), store.setJSON("housing", housing)]);
  await recordHealth(store, "neighborhood", new Date().toISOString(), [...env.errors, ...housing.errors]);
  console.log("neighborhood:", env.count, "facilities;", Object.keys(housing.zips || {}).length, "zips; errors:", [...env.errors, ...housing.errors].join(" | ") || "none");
};

export const config = { schedule: "41 10 * * 1" };
