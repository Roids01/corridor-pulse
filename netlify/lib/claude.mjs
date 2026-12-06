// Shared settings for calls to the Claude API (ask, the morning brief, the weekly digest, civic PDF summaries).
//
// Claude Haiku 5.5 thinks by default and its thinking counts toward max_tokens, so a short answer can run out of room
// before any text. These jobs are short summaries that don't need thinking, so Haiku gets thinking turned off.
// Other models (BRIEF_MODEL can name any) get low effort instead: Opus 5.5 rejects thinking "disabled" with an HTTP 400.
export function thinkingFor(model) {
  return /^claude-haiku-/i.test(String(model || "")) ? { thinking: { type: "disabled" } } : { output_config: { effort: "low" } };
}

// Why a reply can't be used as a normal answer: "refusal", "truncated" (hit max_tokens) or null when it's fine.
export function stopProblem(j) {
  const s = j && j.stop_reason;
  return s === "refusal" ? "refusal" : s === "max_tokens" ? "truncated" : null;
}

// The reply's text, from text blocks only (a reply can start with thinking blocks).
export const replyText = (j) => ((j && j.content) || []).filter((c) => c.type === "text").map((c) => c.text).join("\n").trim();
