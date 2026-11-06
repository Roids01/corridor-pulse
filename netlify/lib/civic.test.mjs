// Run with: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { htmlToText, findMeetings, parseLegislators, parseBills, collectCivic, hash } from "./civic.mjs";

const NOW = Date.parse("2026-11-06T15:00:00Z");

test("page text drops scripts and keeps lines", () => {
  const t = htmlToText("<html><script>var x=1</script><h2>City Council</h2><p>Meets&nbsp;Monday</p><li>One</li></html>");
  assert.equal(t, "City Council\nMeets Monday\nOne");
});

test("meeting dates are found next to a public body, upcoming only", () => {
  const text = ["Upcoming Meetings", "City Council Meeting - Monday, November 17, 2026 7:00 PM", "Planning Board", "Nov. 25, 2026 6:00 p.m.", "Zoning Board of Appeals 11/10/2026", "Holiday closure November 27, 2026", "City Council - October 6, 2026"].join("\n");
  const m = findMeetings(text, NOW, "src");
  assert.deepEqual(m.map((x) => new Date(x.t).toISOString().slice(0, 16)), ["2026-11-18T00:00", "2026-11-25T23:00", "2026-11-10T17:00"]);
  assert.equal(m[0].title, "City Council Meeting");
  assert.equal(m[1].title, "Planning Board");
  assert.equal(m[2].timed, false);
});

test("Open States legislators and bills parse", () => {
  const l = parseLegislators({ results: [{ id: "ocd-person/1", name: "A Rep", party: "Democratic", current_role: { org_classification: "lower", title: "Representative", district: "11th Suffolk" }, jurisdiction: { name: "Massachusetts" } }, { id: "x", name: "US Senator", current_role: { org_classification: "upper" }, jurisdiction: { name: "United States" } }] });
  assert.equal(l.length, 1);
  assert.equal(l[0].chamber, "House");
  const b = parseBills({ results: [{ identifier: "H 1234", title: "An Act relative to housing", latest_action_description: "Referred to committee", latest_action_date: "2026-10-01" }] });
  assert.equal(b[0].id, "H 1234");
});

test("collectCivic notices a changed page and skips Open States without a key", async () => {
  let body = "<p>City Council Meeting - Monday, November 17, 2026 7:00 PM</p>";
  const fake = async () => ({ ok: true, status: 200, text: async () => body });
  const a = await collectCivic(fake, null, {}, NOW);
  assert.equal(a.meetings.length, 1);
  assert.equal(a.changed.length, 0);
  assert.equal(a.openStates, false);
  body = "<p>City Council Meeting - Monday, November 17, 2026 7:30 PM</p>";
  const b = await collectCivic(fake, a, {}, NOW);
  assert.equal(b.changed.length, 5);
  assert.ok(b.pages.council.changed);
  assert.notEqual(hash("a"), hash("b"));
});
