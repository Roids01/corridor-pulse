// Serves the latest snapshot and recent history to the page at /api/pulse.
import { getStore } from "@netlify/blobs";

// athousandhouseholds.com reads these numbers for its live box
const GAME_ORIGINS = /^https:\/\/(www\.)?athousandhouseholds\.(com|org)$/;
const cors = (req) => { const o = req.headers.get("origin") || ""; return GAME_ORIGINS.test(o) ? { "Access-Control-Allow-Origin": o, Vary: "Origin" } : {}; };

export default async (req) => {
  const store = getStore("pulse");
  const days = Math.min(31, Math.max(1, parseInt(new URL(req.url).searchParams.get("days") || "7", 10) || 7));
  const [latest, history, econ] = await Promise.all([store.get("latest", { type: "json" }), store.get("history", { type: "json" }), store.get("econ", { type: "json" })]);
  const cutoff = Date.now() - days * 864e5;
  const body = { latest: latest || null, econ: econ || null, history: (history || []).filter((r) => Date.parse(r.t) >= cutoff) };
  return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300", ...cors(req) } });
};

export const config = { path: "/api/pulse" };
