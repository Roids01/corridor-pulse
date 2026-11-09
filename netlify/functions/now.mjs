import { cdnCache } from "../lib/cors.mjs";
// Serves /api/now: a small summary of Chelsea right now (weather, season, daylight, tide, the T, snow, prices)
// for games and other tools. Public data, so any site may read it.
import { getStore } from "@netlify/blobs";
import { buildNow } from "../lib/now.mjs";

export default async (req) => {
  const head = { "Content-Type": "application/json", "Cache-Control": "public, max-age=120", "Access-Control-Allow-Origin": "*", ...cdnCache(120) };
  if (req.method === "OPTIONS") return new Response(null, { headers: { ...head, "Access-Control-Allow-Methods": "GET" } });
  const store = getStore("pulse");
  const [home, local, latest, shipping, harbor] = await Promise.all(["home", "local", "latest", "shipping", "harbor"].map((k) => store.get(k, { type: "json" })));
  return new Response(JSON.stringify(buildNow({ home, local, latest, shipping, harbor })), { headers: head });
};

export const config = { path: "/api/now" };
