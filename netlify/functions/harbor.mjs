// Serves /api/harbor: named ships in Boston Harbor now, by part of the harbor.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";

export default async (req) => {
  const h = await getStore("pulse").get("harbor", { type: "json" });
  if (!h) return json(req, { t: null, ships: [] }, 300);
  const { seen, ...out } = h;
  return json(req, out, 300);
};

export const config = { path: "/api/harbor" };
