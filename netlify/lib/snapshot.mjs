// Monthly snapshots for citing: every download as CSV, its data dictionary, a Frictionless Data Package
// (datapackage.json) and a README, ready to deposit on Zenodo for a permanent DOI.
import { DATASETS, DICTIONARY } from "./export.mjs";
const FT = { string: "string", number: "number", integer: "integer", boolean: "boolean", date: "date", datetime: "datetime" };
export function datapackage(month, created, site) {
  return {
    profile: "tabular-data-package", name: "corridor-pulse-" + month, title: "Corridor Pulse monthly snapshot, " + month, version: month.replace("-", "."), created, homepage: site + "/data.html",
    description: "Tidy tables from Corridor Pulse (public data on Chelsea, Boston and the world) as they stood on " + created.slice(0, 10) + ". Each table lists its original sources; cite them for any figure you use.",
    licenses: [{ name: "CC-BY-4.0", path: "https://creativecommons.org/licenses/by/4.0/", title: "Creative Commons Attribution 4.0 (compilation); see each source's own terms" }],
    sources: [{ title: "World Bank Open Data", path: "https://data.worldbank.org" }, { title: "GDELT Project", path: "https://www.gdeltproject.org" }, { title: "U.S. Department of State travel advisories", path: "https://travel.state.gov" }, { title: "IODA", path: "https://ioda.inetintel.cc.gatech.edu" }, { title: "GDACS", path: "https://www.gdacs.org" }, { title: "City of Chelsea", path: "https://www.chelseama.gov" }],
    resources: Object.entries(DATASETS).map(([k, d]) => ({ name: k, title: d.title, path: k + ".csv", format: "csv", mediatype: "text/csv", encoding: "utf-8-sig", description: d.title + ". Source: " + d.source + ". Updated " + d.freq + ".",
      schema: { fields: DICTIONARY[k].map((c) => ({ name: c.name, type: FT[c.type] || "string", description: c.description + (c.unit ? " (" + c.unit + ")" : "") })) } }))
  };
}
export function readme(month, created, site, rows = {}) {
  const lines = ["# Corridor Pulse monthly snapshot, " + month, "", "Retrieved " + created + " from " + site + ".", "", "| File | What | Rows | Source |", "|---|---|---|---|"];
  for (const [k, d] of Object.entries(DATASETS)) lines.push(`| ${k}.csv | ${d.title} | ${rows[k] ?? ""} | ${d.source} |`);
  lines.push("", "Each table's columns are described in `datapackage.json` and in `" + "<table>-dictionary.csv`. Methods: " + site + "/data.html", "",
    "## How to cite", "", "Cite the original source for any figure you use, and this snapshot as:", "", "> Corridor Pulse (" + month.slice(0, 4) + "). *Corridor Pulse monthly snapshot, " + month + "* [Data set]. " + site + "/data.html", "",
    "World Bank data is CC BY 4.0; U.S. government data is public domain; GDELT is free to use with attribution; City of Chelsea pages are public records. Nothing here is official.");
  return lines.join("\n") + "\n";
}
export function zenodoMeta(month, created, site, env = {}) {
  return { metadata: { title: "Corridor Pulse monthly snapshot, " + month, upload_type: "dataset", publication_date: created.slice(0, 10), version: month,
    description: "<p>Tidy tables from Corridor Pulse, a site of public data on Chelsea and Boston, Massachusetts, and the world: country indicators and a live country risk score with its components, 120 days of daily risk, a week of notable changes, and Chelsea's public meetings and city-page mentions. Each table has a data dictionary and a Frictionless Data Package description. Methods: <a href=\"" + site + "/data.html\">" + site + "/data.html</a>.</p>",
    creators: [{ name: env.ZENODO_CREATOR || "Corridor Pulse" }], license: env.ZENODO_LICENSE || "cc-by-4.0", keywords: ["Chelsea, Massachusetts", "civic data", "country risk", "GDELT", "World Bank", "open data"], related_identifiers: [{ identifier: site + "/data.html", relation: "isDocumentedBy", resource_type: "publication-other" }] } };
}
