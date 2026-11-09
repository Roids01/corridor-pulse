// /api/export?d=countries|risk|riskhist|changes|meetings|mentions&fmt=csv|json : tidy downloads with their source.
import { getStore } from "@netlify/blobs";
import { cors, cdnCache } from "../lib/cors.mjs";
import { DATASETS, DICTIONARY, rowsFor, toCSV } from "../lib/export.mjs";
import { mergeChanges } from "../lib/changes.mjs";

export default async (req) => {
  const u = new URL(req.url), d = u.searchParams.get("d") || "", fmt = u.searchParams.get("fmt") === "json" ? "json" : "csv";
  if (!DATASETS[d]) return new Response(JSON.stringify({ datasets: DATASETS, doi: process.env.ZENODO_CONCEPT_DOI || null }), { headers: { "Content-Type": "application/json", ...cors(req) } });
  if (u.searchParams.get("fmt") === "dict") return new Response(JSON.stringify({ dataset: d, ...DATASETS[d], columns: DICTIONARY[d] }), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600", ...cors(req) } });
  if (u.searchParams.get("fmt") === "dictcsv") return new Response(toCSV(DICTIONARY[d], ["name", "type", "unit", "description"]), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="corridor-pulse-${d}-dictionary.csv"`, ...cors(req) } });
  const s = getStore("pulse"), get = (k) => s.get(k, { type: "json" });
  const B = {};
  if (d === "countries") [B.countries, B.world] = await Promise.all([get("countries"), get("world")]);
  if (d === "risk") B.world = await get("world");
  if (d === "riskhist") B.riskhist = await get("risk-daily");
  if (d === "changes") B.changes = mergeChanges(...(await Promise.all(["changes-pulse", "changes-shipping", "changes-local", "changes-world", "changes-civic", "changes-home", "changes-harbor"].map(get))));
  if (d === "meetings" || d === "mentions") B.civic = await get("civic");
  if (d === "votes") { const { loadCivic, councilOf } = await import("../lib/civicload.mjs"); const c = await loadCivic(s); B.votes = c ? councilOf(c).rows : []; }
  if (d === "risk" && !B.world) B.world = { risk: [] };
  const rows = rowsFor(d, B) || [], day = new Date().toISOString().slice(0, 10), name = `corridor-pulse-${d}-${day}`;
  const head = { "Cache-Control": "public, max-age=600", ...cors(req), ...cdnCache(600) };
  if (fmt === "json") return new Response(JSON.stringify({ dataset: d, ...DATASETS[d], retrieved: new Date().toISOString(), site: "https://roidswarroom.netlify.app/data.html", columns: DICTIONARY[d], rows }), { headers: { ...head, "Content-Type": "application/json", "Content-Disposition": `inline; filename="${name}.json"` } });
  return new Response(toCSV(rows), { headers: { ...head, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}.csv"` } });
};

export const config = { path: "/api/export" };
