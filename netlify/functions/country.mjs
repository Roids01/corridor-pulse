// Serves /api/country?name=Sudan: the latest English-language headlines about a country (GDELT, 24 hours),
// for the country briefing on Global Watch. Cached for 30 minutes per country.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";
import { countryQuery, parseCountryNews } from "../lib/world.mjs";

export default async (req) => {
  const name = (new URL(req.url).searchParams.get("name") || "").trim();
  if (!/^[\p{L} .'’()-]{2,60}$/u.test(name)) return new Response("name=Country", { status: 400 });
  const store = getStore("pulse"), key = "country-" + name.toLowerCase().replace(/[^a-z]+/g, "-");
  const old = await store.get(key, { type: "json" });
  if (old && Date.now() - Date.parse(old.t) < 30 * 6e4) return json(req, old, 300);
  try {
    const r = await fetch(countryQuery(name), { signal: AbortSignal.timeout(12000), headers: { "User-Agent": "corridor-pulse (personal dashboard)" } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const out = { t: new Date().toISOString(), name, articles: parseCountryNews(JSON.parse(await r.text())) };
    await store.setJSON(key, out);
    return json(req, out, 300);
  } catch (e) { return json(req, old ? { ...old, stale: true } : { t: null, name, articles: [], error: String(e.message || e) }, 60); }
};

export const config = { path: "/api/country" };
