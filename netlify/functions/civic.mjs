// Serves Chelsea civic data at /api/civic, with agenda and minutes summaries and the council's voting record.
import { getStore } from "@netlify/blobs";
import { json } from "../lib/cors.mjs";
import { voteRecord } from "../lib/civic.mjs";

export default async (req) => {
  const store = getStore("pulse");
  const [c, S] = await Promise.all([store.get("civic", { type: "json" }), store.get("civic-sums", { type: "json" })]);
  if (!c) return json(req, { civic: null }, 300);
  const { zSeen, mSeen, agendaSum, ...civic } = c, sums = S || {};
  const withSum = (L) => (L || []).map((x) => { const s = sums[x.url]; return s && !s.failed ? { ...x, d: x.d || s.date || null, sum: { en: s.en, es: s.es, votes: s.votes, body: s.body } } : x; });
  civic.agendas = withSum(civic.agendas); civic.minutes = withSum(civic.minutes);
  // older snapshots kept agenda summaries inside the civic blob
  if (agendaSum) civic.agendas = civic.agendas.map((a) => (a.sum || !agendaSum[a.url] || agendaSum[a.url].failed ? a : { ...a, sum: { en: agendaSum[a.url].en, es: agendaSum[a.url].es } }));
  civic.votes = voteRecord(civic.council, civic.minutes.filter((m) => m.council));
  return json(req, { civic }, 300);
};

export const config = { path: "/api/civic" };
