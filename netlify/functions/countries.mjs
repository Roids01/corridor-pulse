// Serves /api/countries: every country's latest World Bank figures and ranks (no year-by-year series),
// or ?iso=SDN for one country with its series.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";

export default async (req) => {
  const c = await getStore("pulse").get("countries", { type: "json" });
  if (!c) return json(req, { t: null, countries: [], indicators: [] }, 300);
  const iso = (new URL(req.url).searchParams.get("iso") || "").toUpperCase();
  if (iso) { const one = (c.countries || []).find((x) => x.iso3 === iso || x.iso2 === iso); return one ? json(req, { t: c.t, indicators: c.indicators, country: one }, 3600) : new Response("not found", { status: 404 }); }
  return json(req, { t: c.t, indicators: c.indicators, countries: (c.countries || []).map(({ h, ...x }) => x) }, 3600);
};

export const config = { path: "/api/countries" };
