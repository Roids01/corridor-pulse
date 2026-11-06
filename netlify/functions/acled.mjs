// Serves /api/acled to your own screens only: it needs ?k=<VIEW_TOKEN> (or an X-View-Token header).
// ACLED's terms don't allow republishing its data publicly.
import { getStore } from "@netlify/blobs";
import { checkToken } from "../lib/ingest.mjs";

export default async (req) => {
  const tok = process.env.VIEW_TOKEN;
  const k = new URL(req.url).searchParams.get("k") || req.headers.get("x-view-token") || "";
  const fake = { headers: new Headers({ authorization: "Bearer " + k }) };
  if (!checkToken(fake, tok)) return new Response(JSON.stringify({ error: "private" }), { status: 401, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  const a = await getStore("pulse").get("acled", { type: "json" });
  return new Response(JSON.stringify(a || { t: null, enabled: !!(process.env.ACLED_EMAIL && process.env.ACLED_PASSWORD) }), { headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" } });
};

export const config = { path: "/api/acled" };
