// On the 1st of each month: the council report cards for the month just ended are ready (an alert for people
// following city news; the report card itself is built on the page from the record).
import { getStore } from "@netlify/blobs";
import { recordChanges } from "../lib/notify.mjs";
import { recordHealth } from "../lib/health.mjs";

export default async () => {
  const now = new Date(), prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15)), ym = prev.toISOString().slice(0, 7);
  const name = prev.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }), t = now.toISOString();
  const store = getStore("pulse"); let err = null;
  try { await recordChanges(store, "changes-civic", [{ id: "report-cards:" + ym, t, kind: "city", sev: "info", title: "Council report cards for " + name, detail: "Attendance, votes and breaks with the majority for each councillor", link: "/council.html?month=" + ym }]); }
  catch (e) { err = String(e.message || e); console.log("council-monthly:", err); }
  // runs once a month, so the first failure alerts
  await recordHealth(store, "council-monthly", t, err ? ["council-monthly: " + err] : [], fetch, { immediate: true });
};

export const config = { schedule: "17 13 1 * *" };
