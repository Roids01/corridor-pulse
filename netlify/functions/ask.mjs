// /api/ask (POST {q, lang}): a plain-words answer from the site's own data, with sources. Needs ANTHROPIC_API_KEY.
// Limited to 15 questions per visitor and 400 in all per day.
import { getStore } from "@netlify/blobs";
import { createHash } from "node:crypto";
import { loadCivic, councilOf } from "../lib/civicload.mjs";
import { ordersTracker } from "../lib/council.mjs";
import { ASK_SYSTEM, buildContext, contextText, parseAnswer, allow } from "../lib/ask.mjs";
import { thinkingFor, stopProblem, replyText } from "../lib/claude.mjs";

const j = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
export default async (req) => {
  if (req.method !== "POST") return j({ error: "POST a question" }, 405);
  if (!process.env.ANTHROPIC_API_KEY) return j({ error: "Questions aren't set up on this site yet." }, 503);
  let b; try { const t = await req.text(); if (t.length > 1200) return j({ error: "too long" }, 413); b = JSON.parse(t); } catch (e) { return j({ error: "bad request" }, 400); }
  const q = String(b.q || "").trim().slice(0, 300), lang = b.lang === "es" ? "Spanish" : "English"; if (q.length < 4) return j({ error: "Ask a question." }, 400);
  const store = getStore("pulse"), day = new Date().toISOString().slice(0, 10);
  const who = createHash("sha256").update(day + (req.headers.get("x-nf-client-connection-ip") || req.headers.get("x-forwarded-for") || "?")).digest("hex").slice(0, 16);
  // Check the limit first, but only spend a visitor's question when Claude actually answered (any HTTP 200, refusals and
  // cut-off replies included, since those cost tokens too). No-data replies, network errors and upstream failures are free.
  const lim = allow(await store.get("ask-limit", { type: "json" }), day, who);
  const spend = async () => { await store.setJSON("ask-limit", allow(await store.get("ask-limit", { type: "json" }), day, who).doc); };
  if (!lim.ok) return j({ error: lang === "Spanish" ? "Se alcanzó el límite de preguntas de hoy. Vuelve mañana." : "That's the limit of questions for today. Please come back tomorrow." }, 429);
  const civic = await loadCivic(store), get = (k) => store.get(k, { type: "json" });
  const [home, world, housing, env] = await Promise.all([get("home"), get("world"), get("housing"), get("env")]);
  const council = civic ? { ...councilOf(civic), orders: ordersTracker(civic.minutes, civic.agendas) } : null;
  const blocks = buildContext(q, { civic, council, home, world, housing, env });
  if (!blocks.length) return j({ answer: lang === "Spanish" ? "No tengo datos en el sitio para responder eso." : "The site doesn't have data that answers that.", sources: [] });
  const model = process.env.BRIEF_MODEL || "claude-haiku-5-5";
  const body = { model, max_tokens: 700, ...thinkingFor(model), system: ASK_SYSTEM.replace("{LANG}", lang), messages: [{ role: "user", content: "DATA\n\n" + contextText(blocks) + "\n\nQUESTION: " + q }] };
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", signal: AbortSignal.timeout(20000), headers: { "content-type": "application/json", "x-api-key": process.env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const out = await r.json(); await spend().catch((e) => console.log("ask: limit not saved", e.message));
    const problem = stopProblem(out), text = replyText(out);
    if (problem || !text) { console.log("ask: unusable reply", problem || "empty", out.stop_reason); return j({ error: lang === "Spanish" ? "No se pudo responder esa pregunta. Prueba a preguntarlo de otra forma." : "Couldn't answer that one. Try asking it another way." }); }
    return j(parseAnswer(text, blocks));
  } catch (e) { return j({ error: lang === "Spanish" ? "No se pudo responder ahora. Inténtalo en un momento." : "Couldn't answer right now. Try again in a moment." }, 502); }
};

export const config = { path: "/api/ask" };
