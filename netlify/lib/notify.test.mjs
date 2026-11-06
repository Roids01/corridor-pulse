// Run with: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { pickAlerts, ntfyRequest, sendAlerts } from "./notify.mjs";

const E = [{ kind: "tide", sev: "crit", title: "Boston Harbor at 13.1 ft — minor flooding", detail: "NOAA", link: "/#p-local", sim: "flood" }, { kind: "weather", sev: "warn", title: "Wind Advisory" }, { kind: "air", sev: "ok", title: "Air better" }];

test("only serious changes are sent, by level", () => {
  assert.equal(pickAlerts(E, "crit").length, 1);
  assert.equal(pickAlerts(E, "warn").length, 2);
});

test("the ntfy request carries title, priority, link and a Try it action", () => {
  const { url, init } = ntfyRequest(E[0], { NTFY_TOPIC: "my topic" });
  assert.equal(url, "https://ntfy.sh/my%20topic");
  assert.equal(init.headers.Title, "Boston Harbor at 13.1 ft - minor flooding");
  assert.equal(init.headers.Priority, "high");
  assert.match(init.headers.Click, /\/#p-local$/);
  assert.match(init.headers.Actions, /#shock=flood$/);
});

test("nothing is sent without a topic", async () => {
  let calls = 0; const f = async () => { calls++; return { ok: true }; };
  assert.equal(await sendAlerts(f, E, {}), 0);
  assert.equal(await sendAlerts(f, E, { NTFY_TOPIC: "t", NTFY_LEVEL: "warn" }), 2);
  assert.equal(calls, 2);
});
