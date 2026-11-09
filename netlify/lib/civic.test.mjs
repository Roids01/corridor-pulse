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
  assert.equal(b.changed.length, 7); // every watched page, including the two agendas-and-minutes pages
  assert.ok(b.pages.council.changed);
  assert.notEqual(hash("a"), hash("b"));
});

import { findZoning, parsePermits } from "./civic.mjs";
test("findZoning picks addressed zoning and planning items and flags home streets", () => {
  const txt = "Zoning Board of Appeals hearing: 46-48 Library Street conversion to 12 units\nPlanning Board site plan review, 1001 Broadway\nZoning Board public hearing for 210 Washington Ave\nCouncil meeting minutes";
  const z = findZoning(txt, {}, Date.parse("2026-11-06T12:00:00Z"));
  assert.equal(z.items.length, 3);
  assert.equal(z.items[0].addr, "46-48 Library Street");
  assert.equal(z.items[1].addr, "1001 Broadway");
  assert.equal(z.items[2].near, true);
});
test("parsePermits reads Boston's columns and sorts newest first", () => {
  const p = parsePermits([{ permitnumber: "A1", description: "Erect", comments: "New 6 story lab", declared_valuation: "$12,500,000.00", issued_date: "2026-10-01 00:00:00", address: "1 Francis St" }, { permitnumber: "A2", description: "Plumbing", declared_valuation: "1000", issued_date: "2026-10-20" }, { permitnumber: "", issued_date: "2026-10-21" }]);
  assert.equal(p.length, 2); assert.equal(p[0].id, "A2"); assert.equal(p[1].value, 12500000);
});

import { findMentions, keywordList } from "./civic.mjs";
import { diffCivic } from "./changes.mjs";
test("keyword watch finds whole words, keeps first-seen times, and new lines become events", () => {
  const kw = keywordList({ CIVIC_KEYWORDS: "Mill Creek, rent" });
  assert.ok(kw.includes("mill creek") && kw.includes("prattville") && kw.filter((k) => k === "rent").length === 1);
  const T = Date.parse("2026-11-06T12:00:00Z");
  const txt = "Current events at City Hall\nPublic hearing on the Prattville traffic study, November 18\nRent stabilization working group meets Thursday\nMill  Creek cleanup day";
  const a = findMentions(txt, kw, {}, T, "https://x", "Council");
  assert.equal(a.items.length, 3); // "Current" does not count as "rent"
  assert.deepEqual(a.items[0].kw, ["prattville"]);
  const b = findMentions(txt + "\nNew bike lanes proposed for Broadway", kw, a.seen, T + 36e5, "https://x", "Council");
  assert.equal(b.items.find((m) => /Prattville/.test(m.text)).first, new Date(T).toISOString());
  const prev = { t: "x", mSeen: a.seen, meetings: [] }, next = { t: new Date(T + 36e5).toISOString(), mentions: b.items, meetings: [] };
  const evs = diffCivic(prev, next);
  assert.equal(evs.length, 1); assert.match(evs[0].title, /bike lane/); assert.match(evs[0].title, /broadway/);
  assert.equal(diffCivic({ t: "x", meetings: [] }, next).length, 0); // first run: no flood of alerts
});

import { parseCouncil, findAgendas, agendaDate, searchTexts, summarizeAgenda, collectCivic as cc } from "./civic.mjs";
test("council roster reads names next to their seats, in either order", () => {
  const a = parseCouncil("City Council\nRoberto Jimenez-Rivera\nAt-Large Councilor, President\nLeo Robinson\nAt-Large\nDistrict 1\nTodd Taylor\nDistrict 3 Councilor Norieliz DeJesus\nVoting District Maps");
  assert.deepEqual(a.find((x) => x.seat === "1"), { seat: "1", name: "Todd Taylor" });
  assert.equal(a.find((x) => x.seat === "3").name, "Norieliz DeJesus");
  assert.equal(a.filter((x) => x.seat === "at-large").length, 2);
  assert.deepEqual(parseCouncil("District 1 news"), []);
});
test("agendas: PDF links with agenda in them, dated, minutes skipped", () => {
  const html = '<a href="/Document_Center/Agendas/CC%20Agenda%2011-17-2026.pdf">City Council Agenda - November 17, 2026</a><a href="/x/minutes.pdf">Minutes, November 2</a><a href="https://other/zba_agenda_2026-11-20.pdf">View</a><a href="/about">Agenda for change</a>';
  const g = findAgendas(html, "https://www.chelseama.gov/city-council");
  assert.equal(g.length, 2); assert.equal(g[0].d, "2026-11-20"); assert.equal(g[1].d, "2026-11-17"); assert.equal(g[1].council, true);
  assert.equal(g[1].url, "https://www.chelseama.gov/Document_Center/Agendas/CC%20Agenda%2011-17-2026.pdf");
  assert.equal(agendaDate("Agenda 1-5-27"), "2027-01-05");
});
test("your own words are searched across the stored page text", () => {
  const h = searchTexts({ news: { name: "City news", url: "u", text: "Spencer Ave repaving begins Monday\nnothing here" } }, ["spencer ave", "x"]);
  assert.equal(h.length, 1); assert.deepEqual(h[0].kw, ["spencer ave"]);
});
test("an agenda summary comes back in English and Spanish", async () => {
  const fake = async (url) => url.endsWith(".pdf") ? { ok: true, arrayBuffer: async () => new TextEncoder().encode("%PDF-1.4 x").buffer }
    : { ok: true, json: async () => ({ content: [{ type: "text", text: 'Here: {"en":["A vote on rent"],"es":["Una votación sobre el alquiler"]}' }] }) };
  const s = await summarizeAgenda(fake, { ANTHROPIC_API_KEY: "k" }, { url: "https://x/a.pdf" });
  assert.deepEqual(s.es, ["Una votación sobre el alquiler"]);
});

import { findMinutes, voteRecord, summarizeDoc } from "./civic.mjs";
test("minutes links are found apart from agendas", () => {
  const html = '<a href="/Document_Center/Agendas%20&%20Minutes/City%20Council/2026/Minutes/26m20.pdf">October 20, 2026</a><a href="/x/CC%20Agenda%2011-17-2026.pdf">City Council Agenda</a><a href="/y/minutes-zba-2026-10-01.pdf">ZBA Minutes</a>';
  const m = findMinutes(html, "https://www.chelseama.gov/");
  assert.equal(m.length, 2); assert.equal(m.find((x) => x.council).d, "2026-10-20");
  assert.equal(findAgendas(html).length, 1);
});
test("voting record: votes with the majority, against it, and absences, matched by last name", () => {
  const council = [{ seat: "1", name: "Todd Taylor" }, { seat: "3", name: "Norieliz DeJesus" }, { seat: "at-large", name: "Leo Robinson" }];
  const minutes = [{ url: "u1", d: "2026-10-20", sum: { votes: [{ item: "Rent petition", result: "passed", yes: ["Councillor Taylor", "Robinson"], no: ["DeJesus"], absent: [], abstain: [] }, { item: "Sewer loan", result: "passed", yes: [], no: [], absent: [], abstain: [], note: "unanimous" }] } },
    { url: "u2", d: "2026-11-02", sum: { votes: [{ item: "Parking rules", result: "failed", yes: ["Taylor"], no: ["DeJesus", "Robinson"], absent: [], abstain: [] }] } }];
  const R = voteRecord(council, minutes), T = R.members.find((m) => m.seat === "1"), D = R.members.find((m) => m.seat === "3");
  assert.equal(R.votes, 3); assert.equal(R.rollcalls, 2); assert.equal(R.meetings, 2);
  assert.equal(T.cast, 2); assert.equal(T.withMaj, 1); assert.equal(T.against[0].item, "Parking rules");
  assert.equal(D.withMaj, 1); assert.equal(D.no, 2);
});
test("minutes summary returns votes by name", async () => {
  const fake = async (url) => url.endsWith(".pdf") ? { ok: true, arrayBuffer: async () => new TextEncoder().encode("%PDF-1.4").buffer }
    : { ok: true, json: async () => ({ content: [{ type: "text", text: '{"date":"2026-10-20","body":"City Council","en":["Passed the rent petition"],"es":["Aprobó la petición"],"votes":[{"item":"Rent petition","result":"Passed","yes":["Taylor"],"no":["DeJesus"],"absent":[],"abstain":[]}]}' }] }) };
  const s = await summarizeDoc(fake, { ANTHROPIC_API_KEY: "k" }, { url: "https://x/m.pdf" }, "minutes");
  assert.equal(s.date, "2026-10-20"); assert.equal(s.votes[0].result, "passed"); assert.deepEqual(s.votes[0].no, ["DeJesus"]);
});
