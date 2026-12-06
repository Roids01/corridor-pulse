// /api/push: phone alerts for anyone.
//   GET                          -> { key, topics }  (the public key the browser needs to subscribe)
//   POST { sub, topics, ... }    -> subscribe or update what you get
//   POST { unsubscribe: endpoint }  -> stop
//   POST { test: endpoint }      -> send yourself a test alert
import { getStore } from "@netlify/blobs";
import { TOPICS, cleanSub, subKey, payload } from "../lib/push.mjs";
import { SITE } from "../lib/notify.mjs";
import { takeSlot } from "../lib/limit.mjs";

const j = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
export default async (req) => {
  const env = process.env;
  if (req.method === "GET") return j({ key: env.VAPID_PUBLIC_KEY || null, topics: TOPICS });
  if (req.method !== "POST") return j({ error: "method" }, 405);
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return j({ error: "Phone alerts aren't set up on this site yet." }, 503);
  let b; try { const t = await req.text(); if (t.length > 6000) return j({ error: "too big" }, 413); b = JSON.parse(t); } catch (e) { return j({ error: "bad request" }, 400); }
  const store = getStore("push");
  if (b.unsubscribe) { await store.delete(subKey(b.unsubscribe)); return j({ ok: true }); }
  if (b.test) {
    // Test alerts are capped (5 per visitor, 100 in all per day) so nobody can use the site to spam a push endpoint
    if (!(await takeSlot(store, "limit-test", req, 5, 100))) return j({ error: "That's the limit of test alerts for today." }, 429);
    const s = await store.get(subKey(b.test), { type: "json" }); if (!s) return j({ error: "not subscribed" }, 404);
    const wp = (await import("web-push")).default; wp.setVapidDetails(env.VAPID_SUBJECT || SITE, env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
    const es = s.lang === "es";
    try { await wp.sendNotification(s.sub, payload({ id: "test", title: es ? "Alertas de Corridor Pulse activadas" : "Corridor Pulse alerts are on", detail: es ? "Así se verán tus alertas." : "This is what an alert looks like.", link: "/settings.html" }, SITE), { TTL: 600 }); return j({ ok: true }); }
    catch (e) { return j({ error: "push service said " + (e.statusCode || e.message) }, 502); }
  }
  const s = cleanSub(b); if (!s) return j({ error: "bad subscription" }, 400);
  if (!s.topics.length) { await store.delete(subKey(s.sub.endpoint)); return j({ ok: true, off: true }); }
  const { blobs } = await store.list({ prefix: "s-" }); const k = subKey(s.sub.endpoint);
  if (blobs.length >= 5000 && !blobs.some((x) => x.key === k)) return j({ error: "full" }, 503);
  await store.setJSON(k, { ...s, t: new Date().toISOString() });
  return j({ ok: true });
};

export const config = { path: "/api/push" };
