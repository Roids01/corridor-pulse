// /api/council: the Chelsea City Council's record from the minutes summarized so far: every member's attendance,
// votes, motions, sponsored measures, closest and furthest colleagues, and the agreement matrix.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";
import { loadCivic, councilOf } from "../lib/civicload.mjs";

export default async (req) => {
  const civic = await loadCivic(getStore("pulse"));
  if (!civic) return json(req, { t: null, members: [] }, 300);
  const { rows, ...R } = councilOf(civic);
  const minutes = (civic.minutes || []).filter((m) => m.council).map((m) => ({ title: m.title, url: m.url, d: m.d, summarized: !!m.sum, votes: m.sum && m.sum.votes ? m.sum.votes.length : 0 }));
  return json(req, { t: civic.t, council: civic.council || [], minutes, ...R }, 600);
};

export const config = { path: "/api/council" };
