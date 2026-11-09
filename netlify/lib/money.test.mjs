import test from "node:test";
import assert from "node:assert/strict";
import { pickFiler, parseContribs, collectMoney } from "./money.mjs";
test("the right OCPF filer is picked: a Chelsea council candidate with the same name", () => {
  const list = [{ cpfId: 1, filerName: "Taylor, Robert", office: "State Representative", district: "5th Middlesex" }, { cpfId: 2, filerName: "Taylor, Todd", office: "City Councilor", district: "Chelsea" }, { cpfId: 3, filerName: "Taylor, Todd", office: "Selectman", district: "Hull" }];
  assert.equal(pickFiler(list, "Todd Taylor"), 2); assert.equal(pickFiler({ items: list }, "Todd Taylor"), 2); assert.equal(pickFiler(list, "Leo Robinson"), null);
});
test("contributions are summed for the last year, with the share from Chelsea", () => {
  const now = Date.parse("2026-11-09T00:00:00Z");
  const txt = "Date\tName\tAddress\tCity\tState\tZip\tOccupation\tEmployer\tAmount\n10/01/2026\tA\tx\tChelsea\tMA\t02150\t\t\t$100.00\n06/15/2026\tB\tx\tBoston\tMA\t02115\t\t\t300\n01/02/2024\tC\tx\tChelsea\tMA\t02150\t\t\t50";
  const s = parseContribs(txt, now);
  assert.equal(s.n, 3); assert.equal(s.total, 450); assert.equal(s.year.n, 2); assert.equal(s.year.total, 400); assert.equal(s.year.chelsea, 25); assert.equal(s.year.largest, 300); assert.equal(s.since, "2024-01-02");
});
test("a few councillors per run, oldest first, and a failure keeps the last good totals", async () => {
  const council = [{ name: "Todd Taylor" }, { name: "Leo Robinson" }];
  const fake = async (u) => u.includes("listings") ? { ok: true, json: async () => [{ cpfId: 9, filerName: "Taylor, Todd", office: "City Councilor", district: "Chelsea" }] } : { ok: true, text: async () => "Date\tAmount\n10/01/2026\t25" };
  const a = await collectMoney(fake, council, {}, {}, Date.parse("2026-11-09T00:00:00Z"), 1);
  assert.equal(Object.keys(a.members).length, 1); assert.equal(a.members["Todd Taylor"].id, 9); assert.equal(a.members["Todd Taylor"].sum.year.total, 25);
  const b = await collectMoney(async () => ({ ok: false, status: 500 }), council, a, { OCPF_IDS: '{"Leo Robinson": 7}' }, Date.parse("2026-11-09T00:00:00Z"), 5);
  assert.equal(b.members["Leo Robinson"].id, 7); assert.equal(b.members["Todd Taylor"].sum.year.total, 25); assert.ok(b.errors.length >= 1);
});
