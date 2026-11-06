// Serves the latest morning brief and weekly digest at /api/brief.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";

export default async (req) => {
  const store = getStore("pulse");
  const [brief, digest] = await Promise.all([store.get("brief", { type: "json" }), store.get("digest", { type: "json" })]);
  return json(req, { brief: brief || null, digest: digest || null }, 300);
};

export const config = { path: "/api/brief" };
