// /api/council: the Chelsea City Council's record from the minutes summarized so far: every member's attendance,
// votes, motions, sponsored measures, closest and furthest colleagues, and the agreement matrix.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";
import { loadCivic, councilOf, boardOf, BOARDS, boardMinutes } from "../lib/civicload.mjs";
import { ordersTracker } from "../lib/council.mjs";

export default async (req) => {
  const civic = await loadCivic(getStore("pulse"));
  if (!civic) return json(req, { t: null, members: [] }, 300);
  const body = new URL(req.url).searchParams.get("body") || "";
  const boards = BOARDS.map(([k, n, re]) => ({ key: k, name: n, minutes: boardMinutes(civic, re).length })).filter((b) => b.minutes);
  if (body) { const B = boardOf(civic, body); if (!B) return json(req, { error: "no such board" }, 300); const { rows, ...rest } = B; return json(req, { t: civic.t, body: B.name, boards, ...rest }, 600); }
  const store = getStore("pulse"), money = (await store.get("council-money", { type: "json" })) || null;
  const { rows, ...R } = councilOf(civic);
  const minutes = (civic.minutes || []).filter((m) => m.council).map((m) => ({ title: m.title, url: m.url, d: m.d, summarized: !!m.sum, votes: m.sum && m.sum.votes ? m.sum.votes.length : 0 }));
  const orders = ordersTracker(civic.minutes, civic.agendas);
  return json(req, { t: civic.t, council: civic.council || [], minutes, boards, money, orders, ...R }, 600);
};

export const config = { path: "/api/council" };
