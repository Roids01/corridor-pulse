import test from "node:test";
import assert from "node:assert/strict";
import { parseCountryList, parseLatest, parseSeries, addRanks, collectCountries, displayName, riskKey, INDICATORS } from "./countries.mjs";

const LIST = [{ page: 1 }, [
  { id: "SDN", iso2Code: "SD", name: "Sudan", region: { value: "Sub-Saharan Africa " }, incomeLevel: { value: "Low income" }, capitalCity: "Khartoum", longitude: "32.5", latitude: "15.6" },
  { id: "COD", iso2Code: "CD", name: "Congo, Dem. Rep.", region: { value: "Sub-Saharan Africa" }, incomeLevel: { value: "Low income" }, capitalCity: "Kinshasa" },
  { id: "WLD", iso2Code: "1W", name: "World", region: { value: "Aggregates" } },
  { id: "ISR", iso2Code: "IL", name: "Israel", region: { value: "Middle East & North Africa" }, incomeLevel: { value: "High income" }, capitalCity: "Jerusalem" }]];
const ROWS = (vals) => [{ page: 1 }, vals.map(([iso, date, value]) => ({ countryiso3code: iso, date: String(date), value }))];
test("country list drops aggregates and uses everyday names", () => {
  const l = parseCountryList(LIST);
  assert.equal(l.length, 3); assert.equal(l[1].name, "DR Congo"); assert.equal(l[0].region, "Sub-Saharan Africa");
  assert.equal(displayName("Turkiye"), "Turkey"); assert.equal(riskKey("Israel"), "Israel and Palestine"); assert.equal(riskKey("DR Congo"), "DR Congo");
});
test("latest value per country, series oldest first", () => {
  const L = parseLatest(ROWS([["SDN", 2023, 5], ["SDN", 2024, null], ["SDN", 2022, 4], ["COD", 2021, 9]]));
  assert.deepEqual(L.SDN, [5, 2023]); assert.deepEqual(L.COD, [9, 2021]);
  const S = parseSeries(ROWS([["SDN", 2024, 3], ["SDN", 2020, 1]])); assert.deepEqual(S.SDN, [[2020, 1], [2024, 3]]);
});
test("ranks: 1 is the highest value", () => {
  const l = addRanks([{ v: { pop: [10, 2024] } }, { v: { pop: [30, 2024] } }, { v: {} }]);
  assert.deepEqual(l[1].rank.pop, [1, 2]); assert.deepEqual(l[0].rank.pop, [2, 2]); assert.equal(l[2].rank, undefined);
});
test("collectCountries builds profiles from the World Bank", async () => {
  const fake = async (url) => {
    const u = new URL(url), ok = (o) => ({ ok: true, status: 200, text: async () => JSON.stringify(o) });
    if (/\/v2\/country$/.test(u.pathname)) return ok(LIST);
    const code = u.pathname.split("/").pop();
    if (code === "SP.POP.TOTL") return ok(ROWS([["SDN", 2024, 50e6], ["COD", 2024, 105e6], ["ISR", 2024, 9.9e6], ["SDN", 2004, 30e6]]));
    if (code === "VC.BTL.DETH") return ok(ROWS([["SDN", 2023, 12000]]));
    return ok(ROWS([]));
  };
  const r = await collectCountries(fake, null, Date.parse("2026-11-06T12:00:00Z"));
  assert.equal(r.countries.length, 3); assert.equal(r.errors.length, 0);
  const sd = r.countries.find((c) => c.iso3 === "SDN");
  assert.deepEqual(sd.v.pop, [50e6, 2024]); assert.deepEqual(sd.rank.pop, [2, 3]); assert.deepEqual(sd.rank.battle, [1, 1]);
  assert.ok(sd.h.pop.length >= 2); assert.equal(sd.risk, "Sudan");
  assert.equal(r.indicators.length, INDICATORS.length);
});
