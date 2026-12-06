// /api/ingest: lets your Raspberry Pi post live ship positions it streams around the clock.
// Set INGEST_TOKEN in Netlify to a long random string (at least 16 characters) and the same value on the Pi.
import { getStore } from "@netlify/blobs";
import { checkToken, cleanAis } from "../lib/ingest.mjs";
import { appendAisHistory } from "../lib/shipping.mjs";
import { updateHarbor } from "../lib/harbor.mjs";

export default async (req) => {
  if (req.method !== "POST") return new Response("POST only", { status: 405 });
  if (!checkToken(req, process.env.INGEST_TOKEN)) return new Response("Not allowed", { status: 401 });
  const raw = await req.text(); if (raw.length > 256 * 1024) return new Response("Too large (256 KB at most)", { status: 413 });
  let body = null; try { body = JSON.parse(raw); } catch (e) {}
  const a = cleanAis(body);
  if (!a) return new Response("Expected {kind:'ais', ships:[...], boxes:{...}}", { status: 400 });
  const store = getStore("pulse"), t = new Date().toISOString();
  const hist = (await store.get("ais-history", { type: "json" })) || [];
  const lastT = hist.length ? Date.parse(hist[hist.length - 1].t) : 0;
  await Promise.all([
    store.setJSON("ais", { t, ships: a.ships, boxes: a.boxes, error: null, source: "pi" }),
    store.setJSON("ais-status", { t, error: null, source: "pi" }),
    // the 7-day chart keeps one row every 15 minutes
    Date.now() - lastT > 14 * 6e4 ? store.setJSON("ais-history", appendAisHistory(hist, t, a.boxes)) : Promise.resolve(),
    updateHarbor(store, a.ships)
  ]);
  return new Response(JSON.stringify({ ok: true, ships: a.ships.length }), { headers: { "Content-Type": "application/json" } });
};

export const config = { path: "/api/ingest" };
