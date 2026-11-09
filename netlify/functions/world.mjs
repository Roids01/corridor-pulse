// Serves the Global Watch snapshot at /api/world.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";
import { MARKETS, THEATERS } from "../lib/world.mjs";

const META = { markets: MARKETS.map(({ id, name, dp, unit }) => ({ id, name, dp, unit })), theaters: THEATERS.map(({ id, name }) => ({ id, name })) };

export default async (req) => {
  const w = await getStore("pulse").get("world", { type: "json" });
  if (w) { delete w.riskHist; delete w.hotAcc; } // internal
  return json(req, { meta: META, world: w || null }, 300);
};

export const config = { path: "/api/world" };
