// Serves the shipping snapshot, the latest AIS sample and the chokepoint notes at /api/shipping.
import { getStore } from "@netlify/blobs";
import { cors, cdnCache } from "../lib/cors.mjs";
import { CHOKEPOINTS, PRICES, RISK_AS_OF, BASELINE } from "../lib/shipping.mjs";


const META = {
  riskAsOf: RISK_AS_OF, baseline: BASELINE,
  chokepoints: CHOKEPOINTS.map(({ id, name, at, box, risk, riskNote, facts }) => ({ id, name, at, box, risk, riskNote, facts })),
  prices: PRICES.map(({ id, name, unit, dp }) => ({ id, name, unit, dp }))
};

export default async (req) => {
  const store = getStore("pulse");
  const [shipping, ais, aisHistory, aisStatus] = await Promise.all(["shipping", "ais", "ais-history", "ais-status"].map((k) => store.get(k, { type: "json" })));
  const body = { meta: META, shipping: shipping || null, ais: ais || null, aisHistory: aisHistory || [], aisStatus: aisStatus || null };
  return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300", ...cors(req), ...cdnCache(300) } });
};

export const config = { path: "/api/shipping" };
