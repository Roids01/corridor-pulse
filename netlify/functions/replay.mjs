// Serves /api/replay: the list of days with map frames, or ?day=YYYY-MM-DD for that day's hourly frames.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";

export default async (req) => {
  const store = getStore("pulse"), day = new URL(req.url).searchParams.get("day");
  if (day) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return new Response("day=YYYY-MM-DD", { status: 400 });
    const frames = (await store.get("replay-" + day, { type: "json" })) || [];
    return json(req, { day, frames }, 300);
  }
  const { blobs } = await store.list({ prefix: "replay-" });
  return json(req, { days: (blobs || []).map((b) => b.key.slice(7)).sort() }, 300);
};

export const config = { path: "/api/replay" };
