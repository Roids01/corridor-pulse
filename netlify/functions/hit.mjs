// /api/hit (POST {p, e}): one anonymous count. GET /api/hit returns the last 30 days, summed.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";
import { addHit, summarize } from "../lib/usage.mjs";

export default async (req) => {
  const store = getStore("pulse");
  if (req.method === "GET") return json(req, { t: new Date().toISOString(), days: 30, pages: summarize(await store.get("usage", { type: "json" })) }, 600);
  if (req.method !== "POST") return new Response("", { status: 405 });
  let b = null; try { const t = await req.text(); if (t.length > 2000) return new Response("", { status: 413 }); b = JSON.parse(t); } catch (e) { return new Response("", { status: 400 }); }
  if (/bot|crawl|spider|headless/i.test(req.headers.get("user-agent") || "")) return new Response("", { status: 204 });
  // one beacon carries the view and the panels seen (older pages sent one event per beacon)
  const evs = (Array.isArray(b && b.e) ? b.e : [b && b.e]).slice(0, 41).map(String), day = new Date().toISOString().slice(0, 10), page = String((b && b.p) || "");
  let doc = await store.get("usage", { type: "json" }), changed = false;
  for (const e of evs) { const n = addHit(doc, page, e, day); if (n) { doc = n; changed = true; } }
  if (changed) await store.setJSON("usage", doc);
  return new Response("", { status: 204 });
};

export const config = { path: "/api/hit" };
