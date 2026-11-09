import test from "node:test";
import assert from "node:assert/strict";
import { newCode, newClass, addPred, addResult, publicView, expired, isTeacher, CODE_RE } from "./classroom.mjs";

test("class codes are six unambiguous characters; the teacher key is checked by hash", () => {
  for (let i = 0; i < 50; i++) assert.match(newCode(), CODE_RE);
  const { key, ...d } = newClass(Date.parse("2026-11-09T00:00:00Z"));
  assert.ok(isTeacher(d, key)); assert.ok(!isTeacher(d, "nope")); assert.ok(!("key" in d));
  assert.ok(!expired(d, Date.parse("2026-11-20T00:00:00Z"))); assert.ok(expired(d, Date.parse("2026-11-24T00:00:00Z")));
});
test("one prediction per device per lesson; changing your mind moves the vote", () => {
  const { key, ...d } = newClass();
  addPred(d, "rent", "up", "devaaaaaaaa1"); addPred(d, "rent", "down", "devbbbbbbbb2"); addPred(d, "rent", "up", "devaaaaaaaa1");
  assert.deepEqual(publicView(d).lessons.rent, { up: 1, same: 0, down: 1, n: 2 });
  addPred(d, "rent", "same", "devaaaaaaaa1");
  assert.deepEqual(publicView(d).lessons.rent, { up: 0, same: 1, down: 1, n: 2 });
  assert.equal(addPred(d, "rent", "sideways", "devaaaaaaaa1"), null);
  assert.equal(addPred(d, "Rent!", "up", "devaaaaaaaa1"), null);
  assert.equal(JSON.stringify(publicView(d)).includes("devaaaa"), false);
});

test("the class report: what the model showed each student, and how many predicted it", () => {
  const { key, ...d } = newClass();
  addPred(d, "rent", "down", "deva00000001"); addPred(d, "rent", "up", "devb00000002");
  addResult(d, "rent", "down", "deva00000001"); addResult(d, "rent", "down", "devb00000002"); addResult(d, "rent", "down", "devb00000002");
  const v = publicView(d).lessons.rent;
  assert.deepEqual(v.model, { up: 0, same: 0, down: 2, n: 2 }); assert.equal(v.matched, 1);
});
