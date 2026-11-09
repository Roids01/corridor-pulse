// /api/place?lat=42.39&lon=-71.03 : ward, precinct and FEMA flood zone at a point (cached a day at the edge).
import { json } from "../lib/cors.mjs";
import { wardQuery, floodQuery, parseWard, parseFlood } from "../lib/place.mjs";

export default async (req) => {
  const u = new URL(req.url), lat = +u.searchParams.get("lat"), lon = +u.searchParams.get("lon");
  if (!(lat > 42.2 && lat < 42.5 && lon > -71.2 && lon < -70.9)) return json(req, { error: "Pick a point in or near Chelsea." }, 3600);
  const get = (url) => fetch(url, { signal: AbortSignal.timeout(9000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const [w, f] = await Promise.all([get(wardQuery(lat, lon)), get(floodQuery(lat, lon))]);
  return json(req, { lat, lon, ward: parseWard(w), flood: f ? parseFlood(f) : { zone: null, risk: "unknown" } }, 86400);
};

export const config = { path: "/api/place" };
