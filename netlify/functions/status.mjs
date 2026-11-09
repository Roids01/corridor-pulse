// Serves /api/status: when each collector last ran and which sources failed, for the status page.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";
import { recent } from "../lib/health.mjs";

const KEYS = ["latest", "econ", "shipping", "ais-status", "local", "world", "civic", "brief", "digest", "home", "harbor", "acled", "countries", "env", "housing"];

export default async (req) => {
  const store = getStore("pulse");
  const v = await Promise.all(KEYS.map((k) => store.get(k, { type: "json" })));
  const pick = (x) => (x ? { t: x.t || null, errors: x.errors || (x.error ? [x.error] : []) } : null);
  const out = {}; KEYS.forEach((k, i) => { out[k] = pick(v[i]); });
  // 24 hours of runs per collector: when, and which sources failed
  const H = await Promise.all(KEYS.map((k) => store.get("health-" + k, { type: "json" }).catch(() => null)));
  const health = {}; KEYS.forEach((k, i) => { if (H[i]) health[k] = { runs: recent(H[i]).map((r) => [r.t, r.e]), down: H[i].down || {} }; });
  return json(req, { now: new Date().toISOString(), collectors: out, health }, 120);
};

export const config = { path: "/api/status" };
