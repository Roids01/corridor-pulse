import test from "node:test";
import assert from "node:assert/strict";
import { datapackage, readme, zenodoMeta } from "./snapshot.mjs";
import { DATASETS } from "./export.mjs";
test("the monthly snapshot describes every table and is ready for Zenodo", () => {
  const p = datapackage("2026-12", "2026-12-01T07:23:00Z", "https://x");
  assert.equal(p.resources.length, Object.keys(DATASETS).length);
  assert.ok(p.resources.every((r) => r.schema.fields.length && r.path.endsWith(".csv")));
  assert.match(readme("2026-12", "2026-12-01T07:23:00Z", "https://x", { risk: 40 }), /\| risk.csv \| .* \| 40 \|/);
  const z = zenodoMeta("2026-12", "2026-12-01T07:23:00Z", "https://x", { ZENODO_CREATOR: "Alex" });
  assert.equal(z.metadata.upload_type, "dataset"); assert.equal(z.metadata.creators[0].name, "Alex"); assert.equal(z.metadata.publication_date, "2026-12-01");
});
