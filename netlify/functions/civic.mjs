// Serves Chelsea civic data at /api/civic, with agenda and minutes summaries and a summary of the council's record
// (the full record, member by member, is at /api/council).
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";
import { loadCivic, councilOf } from "../lib/civicload.mjs";

export default async (req) => {
  const civic = await loadCivic(getStore("pulse"));
  if (!civic) return json(req, { civic: null }, 300);
  const R = councilOf(civic);
  civic.votes = { votes: R.votes, rollcalls: R.rollcalls, meetings: R.meetings, matrix: R.matrix,
    members: R.members.map((m) => ({ name: m.name, seat: m.seat, yes: m.yes, no: m.no, absent: m.absent, abstain: m.abstain, withMaj: m.withMaj, cast: m.cast, attendance: m.attendance, majority: m.majority, moved: m.moved, sponsored: m.sponsored.length, against: m.against.slice(0, 5), allies: m.allies, apart: m.apart })) };
  return json(req, { civic }, 300);
};

export const config = { path: "/api/civic" };
