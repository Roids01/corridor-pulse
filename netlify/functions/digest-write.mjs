// Sundays at 7:17 a.m. Boston standard time (8:17 in summer): the weekly digest. Written by Claude when
// ANTHROPIC_API_KEY is set, otherwise put together from the week's counts. Also pushed to ntfy.
import { getStore } from "@netlify/blobs";
import { weekFacts, writeDigest } from "../lib/brief.mjs";
import { mergeChanges } from "../lib/changes.mjs";
import { ntfyRequest } from "../lib/notify.mjs";
import { recordHealth } from "../lib/health.mjs";

export default async () => {
  const store = getStore("pulse");
  const keys = ["daily", "world", "shipping", "changes-pulse", "changes-shipping", "changes-local", "changes-world", "changes-civic"];
  const v = Object.fromEntries(await Promise.all(keys.map(async (k) => [k, await store.get(k, { type: "json" })])));
  const changes = mergeChanges(v["changes-pulse"], v["changes-shipping"], v["changes-local"], v["changes-world"], v["changes-civic"]).concat([]);
  const facts = weekFacts({ changes, daily: v.daily, world: v.world, shipping: v.shipping });
  const r = await writeDigest(fetch, facts);
  const t = new Date().toISOString();
  await store.setJSON("digest", { t, text: r.text, model: r.model, errors: r.error ? [r.error] : [] });
  // weekly, so the first failure alerts (the computed digest still goes out when Claude couldn't write it)
  await recordHealth(store, "digest", t, r.error ? ["digest: " + r.error] : [], fetch, { immediate: true });
  if (process.env.NTFY_TOPIC) { const { url, init } = ntfyRequest({ kind: "brief", sev: "warn", title: "Your week in Corridor Pulse", detail: r.text, link: "/#p-brief" }); try { await fetch(url, { ...init, signal: AbortSignal.timeout(8000) }); } catch (e) {} }
  console.log("digest written", t, r.model || "computed", r.error || "");
};

export const config = { schedule: "17 12 * * 0" };
