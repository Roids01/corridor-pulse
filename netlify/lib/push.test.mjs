import test from "node:test";
import assert from "node:assert/strict";
import { cleanSub, matches, newLines, wordEvents, subKey, fanout } from "./push.mjs";

const SUB = { endpoint: "https://push.example/abc", keys: { p256dh: "BPk", auth: "au" } };
test("subscriptions are cleaned: bad endpoints and unknown topics are refused", () => {
  assert.equal(cleanSub({ sub: { endpoint: "http://x", keys: {} } }), null);
  const s = cleanSub({ sub: SUB, topics: ["safety", "bogus", "mine"], words: ["Spencer Ave", "x"], lang: "es" });
  assert.deepEqual(s.topics, ["safety", "mine"]); assert.deepEqual(s.words, ["Spencer Ave"]); assert.equal(s.lang, "es");
  assert.equal(subKey("a"), subKey("a")); assert.notEqual(subKey("a"), subKey("b"));
});
test("events go to the people whose topics they match", () => {
  const s = { topics: ["safety", "countries", "mine"], countries: ["Haiti"], words: ["Prattville"] };
  assert.ok(matches({ kind: "snow", sev: "crit", title: "Snow emergency" }, s));
  assert.ok(!matches({ kind: "weather", sev: "info", title: "Rain" }, s));
  assert.ok(matches({ kind: "advisory", sev: "warn", title: "Travel advisory for Haiti raised to level 4" }, s));
  assert.ok(!matches({ kind: "advisory", sev: "warn", title: "Travel advisory for Peru raised" }, s));
  assert.ok(matches({ kind: "city", sev: "info", title: "Chelsea's News page mentions “rent”", detail: "Prattville traffic study" }, s));
  assert.ok(!matches({ kind: "transit", sev: "crit", title: "MBTA suspension" }, s));
});
test("new lines on city pages become your own alerts", () => {
  const prev = { news: { name: "City news", url: "u", text: "Old line about parking rules\nAnother old line here" } };
  const next = { news: { name: "City news", url: "u", text: "Old line about parking rules\nSpencer Ave water main work starts Monday\nAnother old line here" }, budget: { name: "Budget", url: "b", text: "Never seen before page text" } };
  const L = newLines(prev, next); assert.equal(L.length, 1);
  const e = wordEvents(L, { topics: ["mine"], words: ["spencer ave"], lang: "en" }, "t");
  assert.equal(e.length, 1); assert.match(e[0].title, /spencer ave/);
  assert.equal(wordEvents(L, { topics: ["safety"], words: ["spencer ave"] }, "t").length, 0);
});
test("fanout does nothing without keys", async () => {
  assert.deepEqual(await fanout({}, [{ kind: "snow" }], {}), { sent: 0 });
});

import { followMatch, followEvents } from "./push.mjs";
test("following an item matches later mentions in different words, and new summaries alert followers", () => {
  assert.ok(followMatch("Rent stabilization home-rule petition", "The council voted 7 to 4 to send the rent stabilization petition to the State House"));
  assert.ok(!followMatch("Rent stabilization home-rule petition", "Snow removal contract approved"));
  const s = { topics: ["follow"], follows: ["Broadway rezoning"], lang: "en" };
  const e = followEvents({ url: "u" }, "minutes", { en: ["Held a hearing on rezoning parts of Broadway for housing"], votes: [] }, s, "t");
  assert.equal(e.length, 1); assert.match(e[0].title, /Broadway rezoning/);
  assert.equal(followEvents({ url: "u" }, "minutes", { en: ["x"] }, { topics: ["safety"], follows: ["x"] }, "t").length, 0);
});
