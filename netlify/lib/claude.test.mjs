// Run with: npm test
// Claude API settings shared by ask, the brief, the digest and civic summaries (see claude.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import { thinkingFor, stopProblem, replyText } from "./claude.mjs";
import { briefRequest, parseBriefResponse, writeBrief, writeDigest } from "./brief.mjs";
import { summarizeDoc } from "./civic.mjs";

test("Haiku gets thinking turned off; other models get low effort instead (Opus 5.5 rejects disabled thinking)", () => {
  assert.deepEqual(thinkingFor("claude-haiku-5-5"), { thinking: { type: "disabled" } });
  assert.deepEqual(thinkingFor("claude-opus-5-5"), { output_config: { effort: "low" } });
  assert.deepEqual(thinkingFor("claude-sonnet-5-5"), { output_config: { effort: "low" } });
  assert.deepEqual(thinkingFor(undefined), { output_config: { effort: "low" } });
  assert.deepEqual(briefRequest("f", "claude-haiku-5-5").thinking, { type: "disabled" });
  const o = briefRequest("f", "claude-opus-5-5");
  assert.equal(o.thinking, undefined); assert.equal(o.output_config.effort, "low");
});

test("refusals and cut-off replies are flagged; text comes only from text blocks", () => {
  assert.equal(stopProblem({ stop_reason: "refusal" }), "refusal");
  assert.equal(stopProblem({ stop_reason: "max_tokens" }), "truncated");
  assert.equal(stopProblem({ stop_reason: "end_turn" }), null);
  assert.equal(replyText({ content: [{ type: "thinking", thinking: "..." }, { type: "text", text: "Hello" }] }), "Hello");
  assert.equal(parseBriefResponse({ stop_reason: "max_tokens", content: [{ type: "text", text: "Half a brie" }] }), null);
  assert.equal(parseBriefResponse({ stop_reason: "end_turn", content: [{ type: "text", text: "All quiet." }] }), "All quiet.");
});

const reply = (j) => async () => ({ ok: true, text: async () => JSON.stringify(j), json: async () => j });

test("a cut-off brief is an error, and a refused digest falls back to the computed one", async () => {
  const b = await writeBrief(reply({ stop_reason: "max_tokens", content: [{ type: "text", text: "Half" }] }), "facts", { ANTHROPIC_API_KEY: "k" });
  assert.equal(b.error, "truncated");
  const d = await writeDigest(reply({ stop_reason: "refusal", content: [] }), "THE LAST SEVEN DAYS: 3 notable changes.", { ANTHROPIC_API_KEY: "k" });
  assert.equal(d.error, "refusal"); assert.equal(d.model, null); assert.match(d.text, /This week: 3 notable changes/);
});

test("a cut-off civic summary throws a clear error instead of a JSON parse error, and the request is model-safe", async () => {
  let sent;
  const fake = (j) => async (url, init) => {
    if (url.endsWith(".pdf")) return { ok: true, arrayBuffer: async () => new TextEncoder().encode("%PDF-1.4 x").buffer };
    sent = JSON.parse(init.body); return { ok: true, json: async () => j };
  };
  await assert.rejects(summarizeDoc(fake({ stop_reason: "max_tokens", content: [{ type: "text", text: '{"en":["A vo' }] }), { ANTHROPIC_API_KEY: "k" }, { url: "https://x/a.pdf" }), /cut off at max_tokens/);
  assert.deepEqual(sent.thinking, { type: "disabled" }); assert.equal(sent.max_tokens, 1600);
  await assert.rejects(summarizeDoc(fake({ stop_reason: "refusal", content: [] }), { ANTHROPIC_API_KEY: "k" }, { url: "https://x/m.pdf" }, "minutes"), /refused/);
  assert.equal(sent.max_tokens, 5500);
  const ok = await summarizeDoc(fake({ stop_reason: "end_turn", content: [{ type: "text", text: '{"en":["Rent"],"es":["Alquiler"]}' }] }), { ANTHROPIC_API_KEY: "k", BRIEF_MODEL: "claude-opus-5-5" }, { url: "https://x/a.pdf" });
  assert.deepEqual(ok.en, ["Rent"]); assert.equal(sent.thinking, undefined); assert.equal(sent.output_config.effort, "low");
});
