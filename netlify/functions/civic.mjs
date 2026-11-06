// Serves Chelsea civic data at /api/civic.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";

export default async (req) => json(req, { civic: (await getStore("pulse").get("civic", { type: "json" })) || null }, 300);

export const config = { path: "/api/civic" };
