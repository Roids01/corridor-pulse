// The monthly snapshot (run by .github/workflows/snapshot.yml): download every table and its dictionary from the
// site, write datapackage.json and README.md into <dir>/snapshots/YYYY-MM/, and, when ZENODO_TOKEN is set,
// publish it on Zenodo as a new version of the same record, which gives each month its own DOI.
//   node tools/snapshot.mjs <dir> <site>
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { DATASETS, DICTIONARY, toCSV } from "../netlify/lib/export.mjs";
import { datapackage, readme, zenodoMeta } from "../netlify/lib/snapshot.mjs";

const [dir = "archive", site = "https://roidswarroom.netlify.app"] = process.argv.slice(2);
const now = new Date(), created = now.toISOString(), month = created.slice(0, 7), out = join(dir, "snapshots", month);
mkdirSync(out, { recursive: true });
const rows = {}, files = [];
for (const k of Object.keys(DATASETS)) {
  const r = await fetch(`${site}/api/export?d=${k}&fmt=csv`, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(k + ": HTTP " + r.status);
  const csv = await r.text(); writeFileSync(join(out, k + ".csv"), csv); rows[k] = Math.max(0, csv.trim().split(/\r?\n/).length - 1);
  writeFileSync(join(out, k + "-dictionary.csv"), toCSV(DICTIONARY[k], ["name", "type", "unit", "description"]));
  files.push(k + ".csv", k + "-dictionary.csv");
}
writeFileSync(join(out, "datapackage.json"), JSON.stringify(datapackage(month, created, site), null, 2)); files.push("datapackage.json");
writeFileSync(join(out, "README.md"), readme(month, created, site, rows)); files.push("README.md");
console.log("snapshot", month, rows);

const T = process.env.ZENODO_TOKEN;
if (!T) { console.log("no ZENODO_TOKEN: snapshot kept in the data branch only"); process.exit(0); }
const Z = process.env.ZENODO_SANDBOX ? "https://sandbox.zenodo.org/api" : "https://zenodo.org/api", H = { Authorization: "Bearer " + T };
const stateFile = join(dir, "snapshots", "zenodo.json"), state = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, "utf8")) : { versions: [] };
if (state.versions.some((v) => v.month === month)) { console.log("already published", month); process.exit(0); }
const z = async (method, path, body, json = true) => { const r = await fetch(path.startsWith("http") ? path : Z + path, { method, headers: { ...H, ...(json && body ? { "Content-Type": "application/json" } : {}) }, body: json && body ? JSON.stringify(body) : body }); const t = await r.text(); if (!r.ok) throw new Error(method + " " + path + ": " + r.status + " " + t.slice(0, 300)); return t ? JSON.parse(t) : {}; };
let dep;
if (state.latest) { // a new version of the same record: same concept DOI, its own version DOI
  const nv = await z("POST", `/deposit/depositions/${state.latest}/actions/newversion`);
  dep = await z("GET", nv.links.latest_draft);
  for (const f of dep.files || []) await z("DELETE", `/deposit/depositions/${dep.id}/files/${f.id}`);
} else dep = await z("POST", "/deposit/depositions", {});
for (const f of files) await z("PUT", `${dep.links.bucket}/${encodeURIComponent(f)}`, readFileSync(join(out, f)), false);
await z("PUT", `/deposit/depositions/${dep.id}`, zenodoMeta(month, created, site, process.env));
const pub = await z("POST", `/deposit/depositions/${dep.id}/actions/publish`);
state.latest = pub.id; state.concept_doi = pub.conceptdoi || state.concept_doi; state.versions.push({ month, doi: pub.doi, id: pub.id });
writeFileSync(stateFile, JSON.stringify(state, null, 2));
console.log("published", pub.doi, "concept", state.concept_doi);
