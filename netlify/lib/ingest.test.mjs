// Run with: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { checkToken, cleanAis } from "./ingest.mjs";

const req = (h) => ({ headers: new Map(Object.entries(h)) });

test("only the right token is accepted", () => {
  const tok = "a-long-random-token-123";
  assert.equal(checkToken(req({ authorization: "Bearer " + tok }), tok), true);
  assert.equal(checkToken(req({ authorization: "Bearer nope" }), tok), false);
  assert.equal(checkToken(req({}), tok), false);
  assert.equal(checkToken(req({ authorization: "Bearer short" }), "short"), false, "tokens under 16 characters are refused");
});

test("posted ships are cleaned and bounded", () => {
  const a = cleanAis({ kind: "ais", ships: [{ m: "123456789", lat: 42.37, lon: -71.03, sog: 8.1, n: "TUG", box: "boston", k: "other" }, { m: "x", lat: 999, lon: 0 }, { lat: 1, lon: 1 }], boxes: { boston: { seen: 1, tanker: 0, cargo: 0, moving: 1, extra: "no" } } });
  assert.equal(a.ships.length, 1);
  assert.deepEqual(a.boxes.boston, { seen: 1, tanker: 0, cargo: 0, moving: 1 });
  assert.equal(cleanAis({ kind: "other" }), null);
});
