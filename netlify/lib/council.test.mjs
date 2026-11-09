import test from "node:test";
import assert from "node:assert/strict";
import { matcher, councilRecord } from "./council.mjs";

const COUNCIL = [{ seat: "1", name: "Todd Taylor" }, { seat: "3", name: "Norieliz DeJesus" }, { seat: "4", name: "Tanairi Garcia" }, { seat: "at-large", name: "Kelly Garcia" }, { seat: "at-large", name: "Leo Robinson" }];
test("names in minutes are matched to councillors, two Garcias told apart, the ambiguous left out", () => {
  const w = matcher(COUNCIL);
  assert.equal(w("Councillor Taylor").seat, "1"); assert.equal(w("dejesus").seat, "3"); assert.equal(w("Norieliz DeJesús").seat, "3");
  assert.equal(w("T. Garcia").seat, "4"); assert.equal(w("Kelly Garcia").seat, "at-large"); assert.equal(w("Garcia"), null); assert.equal(w("Smith"), null);
});
test("the record: attendance, votes, motions, sponsors, and who votes with whom", () => {
  const minutes = [
    { url: "m1", d: "2026-10-06", sum: { present: ["Taylor", "DeJesus", "T. Garcia", "K. Garcia"], absent: ["Robinson"], sponsors: [{ item: "Order on rat control", by: ["Taylor", "T. Garcia"] }],
      votes: [{ item: "Rent petition", result: "passed", moved: "Taylor", seconded: "T. Garcia", yes: ["Taylor", "T. Garcia", "K. Garcia"], no: ["DeJesus"], absent: ["Robinson"], abstain: [] }] } },
    { url: "m2", d: "2026-10-20", sum: { present: [], absent: [], votes: [{ item: "Parking rules", result: "failed", moved: "DeJesus", yes: ["Taylor", "DeJesus"], no: ["T. Garcia", "K. Garcia", "Robinson"], absent: [], abstain: [] }, { item: "Sewer loan", result: "passed", yes: [], no: [], absent: [], abstain: [], note: "unanimous" }] } }];
  const R = councilRecord(COUNCIL, minutes), m = (s, n) => R.members.find((x) => x.seat === s && (!n || x.name === n));
  assert.equal(R.meetings, 2); assert.equal(R.votes, 3); assert.equal(R.rollcalls, 2);
  const T = m("1"); assert.equal(T.moved, 1); assert.equal(T.sponsored.length, 1); assert.equal(T.cast, 2); assert.equal(T.withMaj, 1); assert.equal(T.against[0].item, "Parking rules");
  assert.equal(T.attendance, 100); assert.equal(m("at-large", "Leo Robinson").attendance, 50); // absent at the first roll call, voted at the second
  const tg = m("4"); assert.equal(tg.seconded, 1); assert.equal(tg.allies[0].name, "Kelly Garcia"); assert.equal(tg.allies[0].pct, 100);
  const dj = m("3"); assert.equal(dj.withAll.find((o) => o.name === "Kelly Garcia").pct, 0);
  const i = R.matrix.members.findIndex((x) => x.name === "Todd Taylor"), j = R.matrix.members.findIndex((x) => x.name === "Norieliz DeJesus");
  assert.deepEqual(R.matrix.cells[i][j], [50, 2]); assert.equal(R.matrix.cells[i][i], null);
  assert.equal(R.rows.filter((r) => r.member === "Todd Taylor").length, 2);
  assert.equal(R.rows.find((r) => r.member === "Leo Robinson" && r.item === "Rent petition").vote, "absent");
});

import { inferRoster } from "./council.mjs";
test("votes carry a topic, and each member's record splits by topic", () => {
  const minutes = [{ url: "m", d: "2026-10-06", sum: { votes: [{ item: "Rent petition", result: "passed", topic: "housing", yes: ["Taylor", "DeJesus"], no: ["Robinson"], absent: [], abstain: [] }, { item: "Snow contract", result: "passed", topic: "city services", yes: ["Robinson", "Taylor"], no: ["DeJesus"], absent: [], abstain: [] }] } }];
  const R = councilRecord(COUNCIL, minutes), rob = R.members.find((m) => m.name === "Leo Robinson");
  assert.deepEqual(R.topics, { housing: 1, "city services": 1 });
  assert.equal(rob.topics.housing.majority, 0); assert.equal(rob.topics["city services"].majority, 100);
  assert.equal(R.rows[0].topic, "housing");
});
test("a board's members are inferred from its minutes", () => {
  const r = inferRoster([{ sum: { present: ["Member Jeanette Velez", "Rosemarie Carlisle"], votes: [{ yes: ["Velez", "Carlisle"], no: ["Kelly Garcia"], absent: [], abstain: [] }] } }]);
  assert.deepEqual(r.map((x) => x.name).sort(), ["Jeanette Velez", "Kelly Garcia", "Rosemarie Carlisle"]);
});

import { ordersTracker } from "./council.mjs";
test("council orders: answered when a later document reports back on the same thing", () => {
  const minutes = [{ council: true, url: "m1", d: "2026-09-08", sum: { sponsors: [{ item: "Order asking DPW to repair the sidewalk on Spencer Ave", by: ["Taylor"], to: "DPW" }, { item: "Order on rodent control in District 1", by: ["Hines"], to: "Inspectional Services" }] } },
    { council: true, url: "m2", d: "2026-10-06", sum: { en: ["DPW reported that the Spencer Ave sidewalk repair is scheduled for November"], votes: [] } }];
  const O = ordersTracker(minutes, [], Date.parse("2026-11-09T00:00:00Z"));
  const sw = O.find((o) => /Spencer/.test(o.item)), rat = O.find((o) => /rodent/.test(o.item));
  assert.equal(sw.status, "back"); assert.equal(sw.back.url, "m2"); assert.equal(rat.status, "waiting"); assert.equal(rat.days, 62); assert.equal(rat.to, "Inspectional Services");
});
