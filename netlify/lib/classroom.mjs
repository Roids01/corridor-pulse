// Class codes for the simulator lessons: a teacher starts a class and gets a six-letter code; students join with
// it, and each prediction (up, about the same, down) is tallied live on the teacher's screen. No names, no
// accounts: one anonymous vote per device per lesson, and a class expires after 14 days.
import { createHash } from "node:crypto";
export const ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I/L
export const CODE_RE = /^[A-HJKMNP-Z2-9]{6}$/;
export const LESSON_RE = /^[a-z]{2,20}$/;
export const PREDS = ["up", "same", "down"];
export const DAYS = 14;
export function newCode(rand = Math.random) { let c = ""; for (let i = 0; i < 6; i++) c += ALPHA[Math.floor(rand() * ALPHA.length)]; return c; }
const h = (s) => createHash("sha256").update(String(s)).digest("hex").slice(0, 16);
export function newClass(now = Date.now(), rand = Math.random) { const key = Array.from({ length: 24 }, () => ALPHA[Math.floor(rand() * ALPHA.length)]).join(""); return { t: new Date(now).toISOString(), keyHash: h(key), lessons: {}, key }; }
export const expired = (doc, now = Date.now()) => !doc || now - Date.parse(doc.t) > DAYS * 864e5;
// one vote per device per lesson; changing your mind moves your vote
export function addPred(doc, lesson, pred, dev) {
  if (!LESSON_RE.test(lesson || "") || !PREDS.includes(pred) || !/^[a-z0-9]{8,40}$/i.test(dev || "")) return null;
  const L = doc.lessons[lesson] || (doc.lessons[lesson] = { up: 0, same: 0, down: 0, by: {} });
  if (Object.keys(doc.lessons).length > 12) return null;
  const k = h(dev), was = L.by[k];
  if (!was && Object.keys(L.by).length >= 300) return null;
  if (was === pred) return doc;
  if (was) L[was] = Math.max(0, L[was] - 1);
  L[pred]++; L.by[k] = pred;
  return doc;
}
// what the model showed each student (the same comparison can differ a little run to run): one per device
export function addResult(doc, lesson, result, dev) {
  if (!LESSON_RE.test(lesson || "") || !PREDS.includes(result) || !/^[a-z0-9]{8,40}$/i.test(dev || "")) return null;
  const L = doc.lessons[lesson] || (doc.lessons[lesson] = { up: 0, same: 0, down: 0, by: {} });
  const M = L.model || (L.model = { up: 0, same: 0, down: 0, by: {} }), k = h(dev), was = M.by[k];
  if (!was && Object.keys(M.by).length >= 300) return null;
  if (was === result) return doc; if (was) M[was] = Math.max(0, M[was] - 1);
  M[result]++; M.by[k] = result;
  // how many students' predictions matched what their own run showed
  L.hits = Object.entries(M.by).filter(([d, r]) => L.by[d] === r).length;
  return doc;
}
export const isTeacher = (doc, key) => !!doc && !!key && h(key) === doc.keyHash;
export function publicView(doc) { const out = {}; for (const [k, L] of Object.entries(doc.lessons || {})) out[k] = { up: L.up, same: L.same, down: L.down, n: L.up + L.same + L.down, ...(L.model ? { model: { up: L.model.up, same: L.model.same, down: L.model.down, n: L.model.up + L.model.same + L.model.down }, matched: L.hits || 0 } : {}) }; return { t: doc.t, expires: new Date(Date.parse(doc.t) + DAYS * 864e5).toISOString(), lessons: out }; }
