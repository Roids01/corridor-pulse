// /api/class: class codes for the simulator lessons.
//   POST {start: true}                         -> { code, key }   (the key stays with the teacher)
//   POST {code, lesson, pred, dev}             -> a student's prediction
//   POST {code, lesson, result, dev}           -> what the model showed that student (up, same or down)
//   POST {code, key, clear: lesson}            -> the teacher resets one lesson's tally
//   GET  ?code=ABC234                          -> live tallies
// Bodies may be sent as text/plain so the game site can post without a preflight.
import { getStore } from "@netlify/blobs";
import { cors } from "../lib/cors.mjs";
import { CODE_RE, LESSON_RE, newCode, newClass, addPred, addResult, publicView, expired, isTeacher } from "../lib/classroom.mjs";
import { takeSlot } from "../lib/limit.mjs";

// Starting a class is capped per visitor and per day, and each start clears out a few expired classes.
const STARTS_PER_VISITOR = 10, STARTS_PER_DAY = 200, SWEEP = 20;
async function sweepExpired(store) {
  const { blobs } = await store.list(); const codes = blobs.map((b) => b.key).filter((k) => CODE_RE.test(k));
  for (let i = codes.length - 1; i > 0; i--) { const r = Math.floor(Math.random() * (i + 1)); [codes[i], codes[r]] = [codes[r], codes[i]]; }
  for (const c of codes.slice(0, SWEEP)) if (expired(await store.get(c, { type: "json" }))) await store.delete(c);
}

const j = (req, body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...cors(req) } });
export default async (req) => {
  if (req.method === "OPTIONS") return new Response("", { status: 204, headers: { ...cors(req), "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Allow-Headers": "Content-Type" } });
  const store = getStore("classes");
  if (req.method === "GET") {
    const code = (new URL(req.url).searchParams.get("code") || "").toUpperCase(); if (!CODE_RE.test(code)) return j(req, { error: "That isn't a class code." }, 400);
    const d = await store.get(code, { type: "json" }); if (expired(d)) { if (d) await store.delete(code); return j(req, { error: "No class with that code (codes last 14 days)." }, 404); }
    return j(req, { code, ...publicView(d) });
  }
  if (req.method !== "POST") return j(req, { error: "method" }, 405);
  let b; try { const t = await req.text(); if (t.length > 500) return j(req, { error: "too big" }, 413); b = JSON.parse(t); } catch (e) { return j(req, { error: "bad request" }, 400); }
  if (b.start) {
    if (!(await takeSlot(store, "limit-start", req, STARTS_PER_VISITOR, STARTS_PER_DAY))) return j(req, { error: "That's the limit of new classes for today. Please try again tomorrow." }, 429);
    await sweepExpired(store).catch((e) => console.log("class sweep", e.message));
    for (let i = 0; i < 5; i++) { const code = newCode(); if (!(await store.get(code))) { const { key, ...doc } = newClass(); await store.setJSON(code, doc); return j(req, { code, key, ...publicView(doc) }); } }
    return j(req, { error: "try again" }, 503);
  }
  const code = String(b.code || "").toUpperCase(); if (!CODE_RE.test(code)) return j(req, { error: "That isn't a class code." }, 400);
  const d = await store.get(code, { type: "json" }); if (expired(d)) { if (d) await store.delete(code); return j(req, { error: "No class with that code (codes last 14 days)." }, 404); }
  if (b.clear) { if (!isTeacher(d, b.key) || !LESSON_RE.test(b.clear)) return j(req, { error: "not allowed" }, 403); delete d.lessons[b.clear]; await store.setJSON(code, d); return j(req, { code, ...publicView(d) }); }
  const next = b.result ? addResult(d, String(b.lesson || ""), String(b.result || ""), String(b.dev || "")) : addPred(d, String(b.lesson || ""), String(b.pred || ""), String(b.dev || "")); if (!next) return j(req, { error: "That prediction wasn't recorded." }, 400);
  await store.setJSON(code, next);
  return j(req, { code, ...publicView(next) });
};

export const config = { path: "/api/class" };
