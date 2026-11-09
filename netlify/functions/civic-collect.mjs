// Every 3 hours: upcoming meetings and changes on Chelsea's key pages; twice a day, Chelsea's state legislators
// and their latest bills (needs OPENSTATES_API_KEY, free from open.pluralpolicy.com).
import { getStore } from "@netlify/blobs";
import { recordHealth } from "../lib/health.mjs";
import { collectCivic } from "../lib/civic.mjs";
import { diffCivic } from "../lib/changes.mjs";
import { recordChanges, SITE } from "../lib/notify.mjs";
import { fanout, newLines, wordEvents } from "../lib/push.mjs";

export default async () => {
  const store = getStore("pulse");
  const prev = await store.get("civic", { type: "json" });
  const { texts, ...snap } = await collectCivic(fetch, prev, process.env);
  await store.setJSON("civic", snap);
  const oldText = ((await store.get("civic-text", { type: "json" })) || {}).pages || {};
  if (Object.keys(texts).length) await store.setJSON("civic-text", { t: snap.t, pages: { ...oldText, ...texts } });
  // phone alerts for people's own words and streets, from lines that are new on the city pages
  if (process.env.VAPID_PUBLIC_KEY) { const lines = newLines(oldText, texts); if (lines.length) { try { const r = await fanout(getStore("push"), [], process.env, (s) => wordEvents(lines, s, snap.t), SITE); console.log("push words", lines.length, "new lines", r); } catch (e) { console.log("push words:", e.message); } } }
  await recordHealth(store, "civic", snap.t, snap.errors);
  await recordChanges(store, "changes-civic", diffCivic(prev, snap));
  console.log("civic", snap.t, snap.meetings.length, "meetings", "errors:", snap.errors.join(" | ") || "none");
};

export const config = { schedule: "29 */3 * * *" };
