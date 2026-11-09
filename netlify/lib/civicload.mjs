// The civic snapshot with its agenda and minutes summaries merged in, and the council's record built from them.
import { councilRecord } from "./council.mjs";
export async function loadCivic(store) {
  const [c, S] = await Promise.all([store.get("civic", { type: "json" }), store.get("civic-sums", { type: "json" })]);
  if (!c) return null;
  const { zSeen, mSeen, agendaSum, ...civic } = c, sums = S || {};
  const withSum = (L) => (L || []).map((x) => { const s = sums[x.url]; return s && !s.failed ? { ...x, d: x.d || s.date || null, sum: { en: s.en, es: s.es, votes: s.votes, body: s.body, present: s.present, absent: s.absent, sponsors: s.sponsors } } : x; });
  civic.agendas = withSum(civic.agendas); civic.minutes = withSum(civic.minutes);
  if (agendaSum) civic.agendas = civic.agendas.map((a) => (a.sum || !agendaSum[a.url] || agendaSum[a.url].failed ? a : { ...a, sum: { en: agendaSum[a.url].en, es: agendaSum[a.url].es } }));
  return civic;
}
// council minutes only (boards keep their own records)
export const councilOf = (civic) => councilRecord(civic.council || [], (civic.minutes || []).filter((m) => m.council));
