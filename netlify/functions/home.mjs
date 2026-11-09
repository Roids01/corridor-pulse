// Serves /api/home: commute, grid, garden and winter watch for the home page.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";

export default async (req) => {
  const h = await getStore("pulse").get("home", { type: "json" });
  if (!h) return json(req, { t: null }, 300);
  const { archive, seen, stops, ...out } = h;
  return json(req, out, 300);
};

export const config = { path: "/api/home" };
