// Git scraping: the "archive" GitHub Action runs this every hour and commits the result to the `data` branch,
// so the repo keeps a permanent, diffable record. Usage: node tools/archive.mjs <folder> [site]
//   hourly/YYYY-MM.jsonl   one compact line per hour: corridor, world, sea lanes
//   advisories.json        every country's travel advisory level (git history shows each change)
//   risk.json              today's country risk scores
//   pages/*.txt            the text of Chelsea's key pages (git history shows every edit the city makes)
import { mkdirSync, writeFileSync, appendFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { htmlToText, PAGES } from "../netlify/lib/civic.mjs";

const dir = process.argv[2] || "archive", SITE = (process.argv[3] || process.env.SITE_URL || "https://roidswarroom.netlify.app").replace(/\/+$/, "");
const get = async (path) => { try { const r = await fetch(SITE + path, { signal: AbortSignal.timeout(20000) }); return r.ok ? await r.json() : null; } catch (e) { return null; } };
const t = new Date().toISOString();
const [pulse, world, ship, local, civic] = await Promise.all(["/api/pulse?days=1", "/api/world", "/api/shipping", "/api/local", "/api/civic"].map(get));
const W = world && world.world, S = ship && ship.shipping, L = local && local.local, P = pulse && pulse.latest;
const row = {
  t,
  corridor: P ? { nws: P.nws, transit: P.transit, aqi: P.aqi, kp: P.kp, quakes: P.quakes } : null,
  local: L ? { tide: L.tide ? { ft: L.tide.ft, flood: L.tide.flood } : null, bikes: L.bikes ? L.bikes.byArea : null, planes: L.planes ? { air: L.planes.airborne, ground: L.planes.ground } : null } : null,
  world: W ? { risk: (W.risk || []).slice(0, 15).map((c) => [c.country, c.score]), hotspots: (W.hotspots || []).slice(0, 15).map((h) => [h.name, h.n]), disasters: (W.disasters || []).filter((d) => d.level !== "green").map((d) => [d.level, d.kind, d.country]), outages: (W.outages || []).slice(0, 10).map((o) => [o.name, Math.round(o.score)]), mil: W.mil ? W.mil.byTheater : null, markets: Object.fromEntries(Object.entries(W.markets || {}).filter(([, v]) => v).map(([k, v]) => [k, v.value])) } : null,
  sea: S ? { traffic: Object.fromEntries(Object.entries(S.traffic || {}).filter(([, v]) => v).map(([k, v]) => [k, [v.status, v.last7]])), brent: S.prices && S.prices.brent ? S.prices.brent.value : null, heat: S.prices && S.prices.heat ? S.prices.heat.value : null, gatun: S.gatun ? S.gatun.ft : null } : null
};
mkdirSync(join(dir, "hourly"), { recursive: true });
appendFileSync(join(dir, "hourly", t.slice(0, 7) + ".jsonl"), JSON.stringify(row) + "\n");
if (W && W.advisories) writeFileSync(join(dir, "advisories.json"), JSON.stringify(W.advisories.map((a) => ({ country: a.country, level: a.level })).sort((a, b) => a.country.localeCompare(b.country)), null, 1) + "\n");
if (W && W.risk) writeFileSync(join(dir, "risk.json"), JSON.stringify(W.risk.map((c) => ({ country: c.country, score: c.score, signals: c.signals })), null, 1) + "\n");
if (civic && civic.civic) writeFileSync(join(dir, "meetings.json"), JSON.stringify(civic.civic.meetings || [], null, 1) + "\n");
// Chelsea's pages straight from the city (once every run; unchanged text makes no diff)
mkdirSync(join(dir, "pages"), { recursive: true });
for (const p of PAGES) {
  try { const r = await fetch(p.url, { signal: AbortSignal.timeout(20000), headers: { "User-Agent": "corridor-pulse archive (personal civic dashboard)" } }); if (r.ok) writeFileSync(join(dir, "pages", p.id + ".txt"), "# " + p.name + "\n# " + p.url + "\n\n" + htmlToText(await r.text()) + "\n"); } catch (e) {}
}
if (!existsSync(join(dir, "README.md"))) writeFileSync(join(dir, "README.md"), "# Corridor Pulse archive\n\nWritten every hour by the `archive` GitHub Action (`tools/archive.mjs` on `main`). Use the commit history to see what changed and when: travel advisories in `advisories.json`, Chelsea's pages in `pages/`, and one line per hour in `hourly/`.\n");
console.log("archived", t, Object.entries(row).filter(([, v]) => v).map(([k]) => k).join(", "));
