// Serves /api/status: when each collector last ran and which sources failed, for the status page.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";

const KEYS = ["latest", "econ", "shipping", "ais-status", "local", "world", "civic", "brief", "digest", "home", "harbor", "acled"];

export default async (req) => {
  const store = getStore("pulse");
  const v = await Promise.all(KEYS.map((k) => store.get(k, { type: "json" })));
  const pick = (x) => (x ? { t: x.t || null, errors: x.errors || (x.error ? [x.error] : []) } : null);
  const out = {}; KEYS.forEach((k, i) => { out[k] = pick(v[i]); });
  return json(req, { now: new Date().toISOString(), collectors: out }, 30);
};

export const config = { path: "/api/status" };
