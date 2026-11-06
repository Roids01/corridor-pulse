// Serves the latest morning brief at /api/brief.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";

export default async (req) => json(req, { brief: (await getStore("pulse").get("brief", { type: "json" })) || null }, 300);

export const config = { path: "/api/brief" };
