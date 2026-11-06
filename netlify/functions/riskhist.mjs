// Serves /api/riskhist: each country's daily risk score for up to 120 days ({ d: { "YYYY-MM-DD": { Country: score } } }).
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";

export default async (req) => json(req, (await getStore("pulse").get("risk-daily", { type: "json" })) || { d: {} }, 900);

export const config = { path: "/api/riskhist" };
