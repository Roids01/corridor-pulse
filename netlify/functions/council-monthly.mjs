// On the 1st of each month: the council report cards for the month just ended are ready (an alert for people
// following city news; the report card itself is built on the page from the record).
import { getStore } from "@netlify/blobs";
import { recordChanges } from "../lib/notify.mjs";

export default async () => {
  const now = new Date(), prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 15)), ym = prev.toISOString().slice(0, 7);
  const name = prev.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }), t = now.toISOString();
  await recordChanges(getStore("pulse"), "changes-civic", [{ id: "report-cards:" + ym, t, kind: "city", sev: "info", title: "Council report cards for " + name, detail: "Attendance, votes and breaks with the majority for each councillor", link: "/council.html?month=" + ym }]);
};

export const config = { schedule: "17 13 1 * *" };
