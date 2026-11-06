// /api/hit (POST {p, e}): one anonymous count. GET /api/hit returns the last 30 days, summed.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";
import { addHit, summarize } from "../lib/usage.mjs";

export default async (req) => {
  const store = getStore("pulse");
  if (req.method === "GET") return json(req, { t: new Date().toISOString(), days: 30, pages: summarize(await store.get("usage", { type: "json" })) }, 600);
  if (req.method !== "POST") return new Response("", { status: 405 });
  let b = null; try { const t = await req.text(); if (t.length > 300) return new Response("", { status: 413 }); b = JSON.parse(t); } catch (e) { return new Response("", { status: 400 }); }
  if (/bot|crawl|spider|headless/i.test(req.headers.get("user-agent") || "")) return new Response("", { status: 204 });
  const next = addHit(await store.get("usage", { type: "json" }), String(b && b.p || ""), String(b && b.e || ""), new Date().toISOString().slice(0, 10));
  if (next) await store.setJSON("usage", next);
  return new Response("", { status: 204 });
};

export const config = { path: "/api/hit" };
