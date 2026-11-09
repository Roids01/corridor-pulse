// /api/neighborhood: EPA-regulated facilities in Chelsea and rents (Zillow ZORI) for Chelsea and its neighbors.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";

export default async (req) => {
  const s = getStore("pulse"), [env, housing] = await Promise.all([s.get("env", { type: "json" }), s.get("housing", { type: "json" })]);
  return json(req, { env: env || null, housing: housing || null }, 3600);
};

export const config = { path: "/api/neighborhood" };
