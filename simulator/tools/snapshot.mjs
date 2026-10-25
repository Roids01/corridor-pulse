// Refreshes simulator/src/data/live-snapshot.js from the same public sources the Corridor Pulse collector uses.
//   node simulator/tools/snapshot.mjs
import { writeFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { collectEcon } from "../../netlify/lib/core.mjs";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "data", "live-snapshot.js");
const e = await collectEcon(fetch);
const old = readFileSync(out, "utf8");
const keep = (k) => { const m = new RegExp("\\n  " + k + ":(\\{[^\\n]*\\})").exec(old); return m ? m[1] : "null"; };
const row = (k, v, label, src) => (v == null ? keep(k) : JSON.stringify({ v: +v.toFixed(3), label, src }).replace(/"(\w+)":/g, "$1:"));
const lines = [
  ["unemp", e.unemp && e.unemp.value, e.unemp && e.unemp.label, "Massachusetts unemployment rate, seasonally adjusted (BLS)"],
  ["infl", e.cpi && e.cpi.change, e.cpi && e.cpi.label, "Consumer prices, Boston-Cambridge-Newton, 12 months (BLS)"],
  ["rent", e.rent && e.rent.change, e.rent && e.rent.label, "Rent of primary residence, Boston-Cambridge-Newton, 12 months (BLS)"],
  ["rate", e.rate && e.rate.value, e.rate && e.rate.label, "Effective federal funds rate (FRED)"],
  ["mort", e.mort && e.mort.value, e.mort && e.mort.label, "30-year fixed mortgage average (Freddie Mac via FRED)"]
].map(([k, v, l, s]) => "  " + k + ":" + row(k, v, l, s));
const head = old.slice(0, old.indexOf("const LIVE_SNAPSHOT={"));
writeFileSync(out, head + "const LIVE_SNAPSHOT={\n  asOf:'" + new Date().toISOString().slice(0, 10) + "',\n" + lines.join(",\n") + "\n};\n");
console.log("wrote", out, e.errors.length ? "(kept old values where sources failed: " + e.errors.join("; ") + ")" : "");
