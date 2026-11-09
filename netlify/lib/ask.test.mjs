import test from "node:test";
import assert from "node:assert/strict";
import { buildContext, parseAnswer, allow, contextText } from "./ask.mjs";
const D = { civic: { meetings: [{ t: Date.now() + 864e5, title: "City Council Meeting" }], minutes: [{ url: "m1", d: "2026-10-06", sum: { body: "City Council", en: ["Sent the rent petition"], votes: [{ item: "Rent petition", result: "passed", yes: ["Taylor"], no: ["Robinson"], note: "" }] } }], council: [{ name: "Todd Taylor", seat: "1" }] },
  council: { members: [{ name: "Todd Taylor", seat: "1", attendance: 100, cast: 1, majority: 100, moved: 0, sponsored: 0 }], orders: [] },
  world: { risk: [{ country: "Sudan", score: 77, d24: 2, signals: ["conflict"] }] }, home: { commute: { work: { min: 52 }, usualWork: 47 } } };
test("context fits the question: council questions get minutes and votes, world questions get risk", () => {
  const c = buildContext("How did the council vote on rent?", D), t = contextText(c);
  assert.ok(t.includes("Rent petition — passed (1-1; yes: Taylor; no: Robinson)")); assert.ok(!t.includes("Sudan"));
  const w = contextText(buildContext("What's the risk in Sudan?", D)); assert.ok(w.includes("Sudan: 77")); assert.ok(!w.includes("Rent petition"));
  assert.ok(contextText(buildContext("is the 111 late?", D)).includes("52 min"));
});
test("answers keep only the sources they cite; limits per visitor and per day", () => {
  const blocks = [{ title: "A", url: "/a" }, { title: "B", url: "/b" }];
  assert.deepEqual(parseAnswer("It passed [2]. See [2] and [9].", blocks).sources, [{ n: 2, title: "B", url: "/b" }]);
  let d = null; for (let i = 0; i < 15; i++) d = allow(d, "2026-11-09", "x").doc;
  assert.equal(allow(d, "2026-11-09", "x").ok, false); assert.equal(allow(d, "2026-11-09", "y").ok, true); assert.equal(allow(d, "2026-11-10", "x").ok, true);
});
