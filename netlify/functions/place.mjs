// /api/place?lat=42.39&lon=-71.03 : ward, precinct and FEMA flood zone at a point (cached a day at the edge).
import { json } from "../lib/cors.mjs";
import { wardQuery, floodQuery, parseWard, parseFlood } from "../lib/place.mjs";

export default async (req) => {
  // rounded to about a meter, so nearby taps share one cached answer
  const u = new URL(req.url), lat = +(+u.searchParams.get("lat")).toFixed(5), lon = +(+u.searchParams.get("lon")).toFixed(5);
  if (!(lat > 42.2 && lat < 42.5 && lon > -71.2 && lon < -70.9)) return json(req, { error: "Pick a point in or near Chelsea." }, 3600);
  const get = (url) => fetch(url, { signal: AbortSignal.timeout(9000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  const [w, f] = await Promise.all([get(wardQuery(lat, lon)), get(floodQuery(lat, lon))]);
  // a full answer is kept a day; if either map service didn't answer, only a minute, so one bad moment isn't served all day
  return json(req, { lat, lon, ward: parseWard(w), flood: f ? parseFlood(f) : { zone: null, risk: "unknown" } }, w && f ? 86400 : 60);
};

export const config = { path: "/api/place" };
