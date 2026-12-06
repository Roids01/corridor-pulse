// Daily caps for public endpoints (/api/ask, /api/class, /api/push), kept in one small blob per endpoint.
// A visitor is a hash of their address with the day, so nothing identifying is stored and it changes every day.
import { createHash } from "node:crypto";
import { allow } from "./ask.mjs";

export const today = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
export function visitor(req, day) {
  const ip = req.headers.get("x-nf-client-connection-ip") || req.headers.get("x-forwarded-for") || "?";
  return createHash("sha256").update(day + ip).digest("hex").slice(0, 16);
}
// Count one use against today's cap. Returns true when it was allowed (and saved), false when the cap is reached.
export async function takeSlot(store, key, req, perWho, perDay, now = Date.now()) {
  const day = today(now), lim = allow(await store.get(key, { type: "json" }), day, visitor(req, day), perWho, perDay);
  if (lim.ok) await store.setJSON(key, lim.doc);
  return lim.ok;
}
