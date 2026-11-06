// Every 3 hours: upcoming meetings and changes on Chelsea's key pages; twice a day, Chelsea's state legislators
// and their latest bills (needs OPENSTATES_API_KEY, free from open.pluralpolicy.com).
import { getStore } from "@netlify/blobs";
import { recordHealth } from "../lib/health.mjs";
import { collectCivic } from "../lib/civic.mjs";
import { diffCivic } from "../lib/changes.mjs";
import { recordChanges } from "../lib/notify.mjs";

export default async () => {
  const store = getStore("pulse");
  const prev = await store.get("civic", { type: "json" });
  const { texts, ...snap } = await collectCivic(fetch, prev, process.env);
  await store.setJSON("civic", snap);
  if (Object.keys(texts).length) await store.setJSON("civic-text", { t: snap.t, pages: { ...(((await store.get("civic-text", { type: "json" })) || {}).pages || {}), ...texts } });
  await recordHealth(store, "civic", snap.t, snap.errors);
  await recordChanges(store, "changes-civic", diffCivic(prev, snap));
  console.log("civic", snap.t, snap.meetings.length, "meetings", "errors:", snap.errors.join(" | ") || "none");
};

export const config = { schedule: "29 */3 * * *" };
