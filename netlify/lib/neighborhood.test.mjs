import test from "node:test";
import assert from "node:assert/strict";
import { parseWard, parseFlood, wardQuery, near } from "./place.mjs";
import { parseEchoRows, rankFacilities, collectEnv } from "./env.mjs";
import { parseZori, rentSummary, collectHousing } from "./housing.mjs";

test("place: ward and precinct, and the flood zone in plain words", () => {
  assert.deepEqual(parseWard({ features: [{ attributes: { TOWN: "CHELSEA", WARD: "03", PRECINCT: "02", WP_NAME: "Chelsea Ward 3 Precinct 2" } }] }), { town: "CHELSEA", ward: "3", precinct: "2", label: "Chelsea Ward 3 Precinct 2" });
  assert.equal(parseWard({ features: [] }), null);
  assert.equal(parseFlood({ features: [{ attributes: { FLD_ZONE: "X", ZONE_SUBTY: "AREA OF MINIMAL FLOOD HAZARD" } }, { attributes: { FLD_ZONE: "AE", SFHA_TF: "T", STATIC_BFE: 10 } }] }).risk, "high");
  assert.equal(parseFlood({ features: [{ attributes: { FLD_ZONE: "X", ZONE_SUBTY: "0.2 PCT ANNUAL CHANCE FLOOD HAZARD" } }] }).risk, "moderate");
  assert.equal(parseFlood({ features: [] }).risk, "unknown");
  assert.ok(wardQuery(42.39, -71.03).includes("geometry=-71.03,42.39"));
  assert.ok(Math.abs(near([42.39, -71.03], [42.40, -71.03]) - 1112) < 5);
});
test("EPA facilities: rows read by field name, serious violators first", () => {
  const rows = parseEchoRows({ Results: { Facilities: [{ FacName: "Quiet Co", FacLat: "42.39", FacLong: "-71.03", FacQtrsWithNC: "0", FacSNCFlg: "N", FacInspectionCount: "1" }, { FacName: "Fuel Terminal", FacStreet: "1 Marginal St", FacQtrsWithNC: "6", FacSNCFlg: "Y", FacTotalPenalties: "$12,500", AIRFlag: "Y" }] } });
  const R = rankFacilities(rows);
  assert.equal(R[0].name, "Fuel Terminal"); assert.equal(R[0].penalties, 12500); assert.equal(R[0].snc, true); assert.equal(R[0].air, true); assert.equal(R[1].lat, 42.39);
});
test("EPA collection: a query id, then its rows; a failure keeps the last good list", async () => {
  const fake = async (u) => ({ ok: true, json: async () => (u.includes("get_facilities") ? { Results: { QueryID: "123" } } : { Results: { Facilities: [{ FacName: "A", FacQtrsWithNC: "2" }] } }) });
  const a = await collectEnv(fake); assert.equal(a.count, 1); assert.equal(a.violating, 1);
  const b = await collectEnv(async () => ({ ok: false, status: 500 }), a); assert.equal(b.count, 1); assert.ok(b.errors[0].startsWith("echo"));
});
test("rents: only the wanted ZIP rows, the last months, and the year's change", () => {
  const csv = 'RegionID,SizeRank,RegionName,RegionType,StateName,State,City,Metro,CountyName,2025-08-31,2025-09-30,2026-08-31,2026-09-30\n1,1,"02150",zip,MA,MA,Chelsea,"Boston, MA",Suffolk County,2500,2510,2600,2635\n2,2,90210,zip,CA,CA,BH,"LA, CA",LA,9000,9100,9200,9300';
  const z = parseZori(csv, new Set(["02150"]));
  assert.deepEqual(Object.keys(z), ["02150"]); assert.deepEqual(z["02150"].at(-1), ["2026-09", 2635]);
  const s = rentSummary(z["02150"]); assert.equal(s.rent, 2635); assert.equal(s.yoy, 5); assert.equal(s.month, "2026-09");
});
