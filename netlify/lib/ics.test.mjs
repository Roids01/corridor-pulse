import test from "node:test";
import assert from "node:assert/strict";
import { toICS } from "./ics.mjs";
test("the meetings calendar is valid iCalendar with agenda highlights", () => {
  const now = Date.parse("2026-11-09T12:00:00Z");
  const ics = toICS({ meetings: [{ t: Date.parse("2026-11-17T23:00:00Z"), timed: true, title: "City Council Meeting", source: "https://c/cal" }, { t: Date.parse("2026-11-19T05:00:00Z"), timed: false, title: "Planning Board; site plan, review", source: "s" }, { t: Date.parse("2026-10-01T05:00:00Z"), title: "Old" }],
    agendas: [{ d: "2026-11-17", url: "https://c/a.pdf", sum: { en: ["A vote on rent stabilization"] } }] }, "https://site", now);
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\n") && ics.trim().endsWith("END:VCALENDAR"));
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 2);
  assert.ok(ics.includes("DTSTART:20261117T230000Z")); assert.ok(ics.includes("DTSTART;VALUE=DATE:20261119"));
  assert.ok(ics.includes("SUMMARY:Planning Board\; site plan\\, review"));
  assert.ok(ics.replace(/\r\n /g, "").includes("A vote on rent stabilization"));
  assert.ok(ics.split("\r\n").every((l) => l.length <= 75));
});
