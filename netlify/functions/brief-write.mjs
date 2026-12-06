// Every morning at 6:47 Boston standard time (7:47 in summer): Claude writes a short brief from the saved data.
// Needs ANTHROPIC_API_KEY in Netlify. Also pushes it to your phone if NTFY_TOPIC is set.
import { getStore } from "@netlify/blobs";
import { briefFacts, writeBrief } from "../lib/brief.mjs";
import { mergeChanges } from "../lib/changes.mjs";
import { ntfyRequest } from "../lib/notify.mjs";
import { recordHealth } from "../lib/health.mjs";

export default async () => {
  const store = getStore("pulse");
  const keys = ["latest", "econ", "shipping", "local", "world", "civic", "changes-pulse", "changes-shipping", "changes-local", "changes-world", "changes-civic"];
  const v = Object.fromEntries(await Promise.all(keys.map(async (k) => [k, await store.get(k, { type: "json" })])));
  const facts = briefFacts({ ...v, changes: mergeChanges(v["changes-pulse"], v["changes-shipping"], v["changes-local"], v["changes-world"], v["changes-civic"]) });
  const r = await writeBrief(fetch, facts);
  const t = new Date().toISOString();
  // runs once a day, so the first failure alerts (immediate) instead of waiting for three in a row
  await recordHealth(store, "brief", t, r.error ? ["brief: " + r.error] : [], fetch, { immediate: true });
  if (r.error) { console.log("brief:", r.error); const old = await store.get("brief", { type: "json" }); await store.setJSON("brief", { ...(old || {}), t: old && old.t, tried: t, errors: [r.error] }); return; }
  await store.setJSON("brief", { t, text: r.text, model: r.model, errors: [] });
  if (process.env.NTFY_TOPIC) { const { url, init } = ntfyRequest({ kind: "brief", sev: "warn", title: "Morning brief", detail: r.text, link: "/#p-brief" }); try { await fetch(url, { ...init, signal: AbortSignal.timeout(8000) }); } catch (e) {} }
  console.log("brief written", t);
};

export const config = { schedule: "47 11 * * *" };
