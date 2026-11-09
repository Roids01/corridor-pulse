// /api/calendar.ics: Chelsea's public meetings, with agenda highlights, as a calendar you can subscribe to.
import { getStore } from "@netlify/blobs";
import { cdnCache } from "../lib/cors.mjs";
import { loadCivic } from "../lib/civicload.mjs";
import { toICS } from "../lib/ics.mjs";
import { SITE } from "../lib/notify.mjs";

export default async () => new Response(toICS(await loadCivic(getStore("pulse")), SITE), { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="chelsea-meetings.ics"', "Cache-Control": "public, max-age=3600", ...cdnCache(3600) } });

export const config = { path: "/api/calendar.ics" };
