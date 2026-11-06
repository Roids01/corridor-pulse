// Serves the shipping snapshot, the latest AIS sample and the chokepoint notes at /api/shipping.
import { getStore } from "@netlify/blobs";
import { CHOKEPOINTS, PRICES, RISK_AS_OF, BASELINE } from "../lib/shipping.mjs";

// athousandhouseholds.com reads energy prices and chokepoint status from here
const GAME_ORIGINS = /^https:\/\/(www\.)?athousandhouseholds\.(com|org)$/;
const cors = (req) => { const o = req.headers.get("origin") || ""; return GAME_ORIGINS.test(o) ? { "Access-Control-Allow-Origin": o, Vary: "Origin" } : {}; };

const META = {
  riskAsOf: RISK_AS_OF, baseline: BASELINE,
  chokepoints: CHOKEPOINTS.map(({ id, name, at, box, risk, riskNote, facts }) => ({ id, name, at, box, risk, riskNote, facts })),
  prices: PRICES.map(({ id, name, unit, dp }) => ({ id, name, unit, dp }))
};

export default async (req) => {
  const store = getStore("pulse");
  const [shipping, ais, aisHistory, aisStatus] = await Promise.all(["shipping", "ais", "ais-history", "ais-status"].map((k) => store.get(k, { type: "json" })));
  const body = { meta: META, shipping: shipping || null, ais: ais || null, aisHistory: aisHistory || [], aisStatus: aisStatus || null };
  return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=120", ...cors(req) } });
};

export const config = { path: "/api/shipping" };
