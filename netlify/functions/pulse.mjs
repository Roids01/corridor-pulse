// Serves the latest snapshot and recent history to the page at /api/pulse.
import { getStore } from "@netlify/blobs";
import { cors, cdnCache } from "../lib/cors.mjs";


export default async (req) => {
  const store = getStore("pulse");
  const days = Math.min(31, Math.max(1, parseInt(new URL(req.url).searchParams.get("days") || "7", 10) || 7));
  const [latest, history, econ, daily] = await Promise.all([store.get("latest", { type: "json" }), store.get("history", { type: "json" }), store.get("econ", { type: "json" }), store.get("daily", { type: "json" })]);
  const cutoff = Date.now() - days * 864e5;
  const body = { latest: latest || null, econ: econ || null, history: (history || []).filter((r) => Date.parse(r.t) >= cutoff), daily: (daily || []).slice(-400) };
  return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300", ...cors(req), ...cdnCache(300) } });
};

export const config = { path: "/api/pulse" };
