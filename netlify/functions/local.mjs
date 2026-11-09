// Serves the live local snapshot at /api/local.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";

export default async (req) => json(req, { local: (await getStore("pulse").get("local", { type: "json" })) || null }, 300);

export const config = { path: "/api/local" };
