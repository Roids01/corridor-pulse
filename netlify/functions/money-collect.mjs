// Daily: campaign money (OCPF) for three councillors at a time, so all are refreshed within a week.
import { getStore } from "@netlify/blobs";
import { collectMoney } from "../lib/money.mjs";
import { recordHealth } from "../lib/health.mjs";

export default async () => {
  const store = getStore("pulse"), civic = await store.get("civic", { type: "json" });
  if (!civic || !(civic.council || []).length) return;
  const snap = await collectMoney(fetch, civic.council, await store.get("council-money", { type: "json" }), process.env);
  await store.setJSON("council-money", snap);
  await recordHealth(store, "money", snap.t, snap.errors, fetch, { immediate: true });
  console.log("money", Object.keys(snap.members).length, "councillors; errors:", snap.errors.join(" | ") || "none");
};

export const config = { schedule: "13 9 * * *" };
