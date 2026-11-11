import test from "node:test";
import assert from "node:assert/strict";
import { toCSV, rowsFor } from "./export.mjs";

test("CSV quotes commas, quotes and lists, and starts with a BOM for Excel", () => {
  const c = toCSV([{ a: 'He said "hi", twice', b: ["x", "y"], c: null }]);
  assert.ok(c.startsWith("﻿a,b,c\r\n"));
  assert.ok(c.includes('"He said ""hi"", twice",x; y,'));
});
test("text that looks like a spreadsheet formula is defused; numbers stay numbers", () => {
  const c = toCSV([{ title: '=HYPERLINK("http://x","Order")', note: "@here", change: -2, level: "-3", plus: "+1 (617) 555-0100" }]);
  assert.ok(c.includes(`"'=HYPERLINK(""http://x"",""Order"")"`));
  assert.ok(c.includes(",'@here,-2,-3,'+1 (617) 555-0100"));
});
test("datasets come out as one row per observation", () => {
  const B = { countries: { indicators: [{ k: "pop" }], countries: [{ iso3: "SDN", iso2: "SD", name: "Sudan", region: "Africa", risk: "Sudan", v: { pop: [5e7, 2024] } }] }, world: { t: "x", risk: [{ country: "Sudan", score: 77, d24: 2, level: 4, conflict: 40, advisory: 25, outage: 8, disaster: 0, articles: 900, outageScore: 2000, signals: ["conflict"] }] }, riskhist: { d: { "2026-11-01": { Sudan: 70, Haiti: 40 }, "2026-11-02": { Sudan: 72 } } } };
  const c = rowsFor("countries", B)[0];
  assert.equal(c.risk_score, 77); assert.equal(c.pop, 5e7); assert.equal(c.pop_year, 2024);
  assert.equal(rowsFor("riskhist", B).length, 3);
  assert.equal(rowsFor("risk", B)[0].conflict_points, 40);
  assert.equal(rowsFor("nope", B), null);
});

import { DICTIONARY, DATASETS } from "./export.mjs";
test("every column in every download is in the data dictionary", () => {
  const B = { countries: { indicators: [{ k: "pop" }], countries: [{ iso3: "SDN", name: "Sudan", risk: "Sudan", v: {} }] }, world: { t: "x", risk: [{ country: "Sudan", score: 1, signals: [] }] }, riskhist: { d: { "2026-11-01": { Sudan: 1 } } },
    changes: [{ t: "x", kind: "city", sev: "info", title: "t" }], votes: [{ date: "d", item: "i", topic: "housing", result: "passed", member: "m", seat: "1", vote: "yes", with_majority: true, moved_by: "", minutes: "u" }], civic: { meetings: [{ t: 1, title: "m", source: "s" }], mentions: [{ first: "x", kw: ["a"], page: "p", text: "t", source: "s" }] } };
  for (const d of Object.keys(DATASETS)) { const names = new Set(DICTIONARY[d].map((c) => c.name)); for (const k of Object.keys(rowsFor(d, B)[0])) assert.ok(names.has(k), d + "." + k + " is missing from the dictionary"); }
});
