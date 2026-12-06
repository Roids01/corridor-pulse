// Run with: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { takeSlot, visitor, today } from "./limit.mjs";

const memStore = () => { const m = new Map(); return { m, get: async (k) => (m.has(k) ? JSON.parse(m.get(k)) : null), setJSON: async (k, v) => { m.set(k, JSON.stringify(v)); } }; };
const reqFrom = (ip) => ({ headers: { get: (h) => (h === "x-nf-client-connection-ip" ? ip : null) } });
const NOW = Date.parse("2026-12-05T15:00:00Z");

test("each visitor gets their own daily cap, and there's a cap for everyone", async () => {
  const s = memStore(), a = reqFrom("1.1.1.1"), b = reqFrom("2.2.2.2");
  for (let i = 0; i < 3; i++) assert.equal(await takeSlot(s, "limit-x", a, 3, 5, NOW), true);
  assert.equal(await takeSlot(s, "limit-x", a, 3, 5, NOW), false, "visitor A is over their cap");
  assert.equal(await takeSlot(s, "limit-x", b, 3, 5, NOW), true);
  assert.equal(await takeSlot(s, "limit-x", b, 3, 5, NOW), true);
  assert.equal(await takeSlot(s, "limit-x", b, 3, 5, NOW), false, "the day's total of 5 is used up");
  assert.equal(await takeSlot(s, "limit-x", a, 3, 5, NOW + 864e5), true, "a new day starts fresh");
});

test("visitors are stored as a daily hash, not an address", () => {
  const d = today(NOW), v = visitor(reqFrom("1.1.1.1"), d);
  assert.match(v, /^[0-9a-f]{16}$/); assert.ok(!v.includes("1.1.1.1"));
  assert.notEqual(v, visitor(reqFrom("1.1.1.1"), today(NOW + 864e5)));
});
