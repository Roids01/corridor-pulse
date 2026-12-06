// Every hour: write one plain-language summary (English and Spanish) of the newest agenda or minutes that
// doesn't have one yet, with every recorded vote from the minutes. Kept apart from civic-collect so each run fits
// in a scheduled function's time limit. Needs ANTHROPIC_API_KEY.
import { getStore } from "@netlify/blobs";
import { summarizeDoc } from "../lib/civic.mjs";
import { recordChanges } from "../lib/notify.mjs";
import { recordHealth } from "../lib/health.mjs";

export default async () => {
  // Every run records its health (the watchdog expects one an hour), including quiet hours with nothing new to summarize
  const store = getStore("pulse"), t0 = new Date().toISOString(), health = (errs) => recordHealth(store, "civic-summarize", t0, errs);
  if (!process.env.ANTHROPIC_API_KEY) return health(["anthropic: no ANTHROPIC_API_KEY set"]);
  const C = await store.get("civic", { type: "json" }); if (!C) return health([]);
  const S = (await store.get("civic-sums", { type: "json" })) || {}, now = Date.now();
  const fresh = (d) => !d || Date.parse(d) > now - 45 * 864e5;
  // retry a failure after a day; minutes first (they carry the votes), council before boards
  const want = (x) => !S[x.url] || (S[x.url].failed && now - Date.parse(S[x.url].t) > 864e5);
  const RANK = { minutes: 0, agenda: 1, budget: 2 };
  const todo = [...(C.minutes || []).filter((m) => want(m) && fresh(m.d)).map((m) => [m, "minutes"]), ...(C.agendas || []).filter((a) => want(a) && fresh(a.d)).map((a) => [a, "agenda"]),
    ...(C.budgets || []).slice(0, 2).filter(want).map((b) => [b, "budget"])]
    .sort((a, b) => RANK[a[1]] - RANK[b[1]] || ((b[0].council ? 1 : 0) - (a[0].council ? 1 : 0)))[0];
  if (!todo) return health([]);
  const [doc, kind] = todo, t = new Date().toISOString(); let failed = null;
  try {
    S[doc.url] = { ...(await summarizeDoc(fetch, process.env, doc, kind)), kind, t };
    if (process.env.VAPID_PUBLIC_KEY) { try { const { fanout, followEvents } = await import("../lib/push.mjs"); const { SITE } = await import("../lib/notify.mjs"); await fanout(getStore("push"), [], process.env, (sub) => followEvents(doc, kind, S[doc.url], sub, t), SITE); } catch (e) { console.log("push follows:", e.message); } }
    if (kind === "minutes" && S[doc.url].en.length) await recordChanges(store, "changes-civic", [{ id: "minutes:" + doc.url, t, kind: "city", sev: "info", title: "What happened: " + doc.title, detail: S[doc.url].en[0], link: "/civic.html#minutes-card" }]);
    console.log("summarized", kind, doc.url);
  } catch (e) { S[doc.url] = { failed: true, err: String(e.message).slice(0, 120), t }; console.log("summary failed", doc.url, e.message); failed = "summarize: " + String(e.message).slice(0, 80); }
  // keep only what is still listed
  const live = new Set([...(C.agendas || []), ...(C.minutes || []), ...(C.budgets || [])].map((x) => x.url));
  for (const k of Object.keys(S)) if (!live.has(k) && now - Date.parse(S[k].t) > 120 * 864e5) delete S[k];
  await store.setJSON("civic-sums", S);
  await health(failed ? [failed] : []);
};

export const config = { schedule: "44 * * * *" };
