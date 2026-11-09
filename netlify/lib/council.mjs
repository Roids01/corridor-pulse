// The council's record, built from the roll calls Claude read out of the minutes: each councillor's attendance,
// votes, motions and the measures they brought forward, how often each pair of councillors votes the same way,
// and every individual vote as a table. Names in minutes are usually last names ("Councillor Taylor"); when two
// members share one (two Garcias), an initial or first name tells them apart, and a vote that can't be placed
// is left out rather than guessed.
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const strip = (n) => norm(n).replace(/\b(councill?or|council president|vice president|president|mr|ms|mrs|dr)\.?\s+/g, "").replace(/[^a-z' .-]/g, " ").replace(/\s+/g, " ").trim();
export function matcher(council) {
  const M = (council || []).map((c) => { const p = strip(c.name).split(" "); return { c, last: p[p.length - 1], first: p[0], all: strip(c.name) }; });
  return (raw) => {
    const n = strip(raw); if (!n) return null;
    const exact = M.filter((m) => m.all === n); if (exact.length === 1) return exact[0].c;
    const p = n.split(" "), last = p[p.length - 1], same = M.filter((m) => m.last === last || m.all.endsWith(" " + n));
    if (same.length === 1) return same[0].c;
    if (same.length > 1 && p.length > 1) { const ini = p[0].replace(/\./g, ""); const by = same.filter((m) => m.first.startsWith(ini)); if (by.length === 1) return by[0].c; }
    return null;
  };
}
const id = (c) => c.seat + ":" + c.name;
export function councilRecord(council, minutes) {
  const who = matcher(council), C = council || [];
  const R = new Map(C.map((c) => [id(c), { name: c.name, seat: c.seat, meetings: 0, present: 0, absentMeetings: 0, yes: 0, no: 0, absent: 0, abstain: 0, cast: 0, withMaj: 0, moved: 0, seconded: 0, sponsored: [], against: [], votes: [], topics: {} }]));
  const pair = {}; // "a|b" -> [agree, both]
  const rows = [], topicsAll = {}; let votes = 0, rollcalls = 0, unplaced = 0, meetings = 0;
  const seen = (x) => R.get(id(x));
  for (const m of [...(minutes || [])].filter((m) => m.sum).sort((a, b) => String(a.d || a.sum.date || "").localeCompare(String(b.d || b.sum.date || "")))) {
    const S = m.sum, d = m.d || S.date || null; meetings++;
    // attendance: the roll at the top of the minutes when there is one, otherwise anyone recorded voting
    const here = new Set(), gone = new Set();
    for (const n of S.present || []) { const c = who(n); if (c) here.add(id(c)); else unplaced++; }
    for (const n of S.absent || []) { const c = who(n); if (c) gone.add(id(c)); else unplaced++; }
    for (const v of S.votes || []) for (const n of [...v.yes, ...v.no, ...(v.abstain || [])]) { const c = who(n); if (c) here.add(id(c)); }
    if (here.size || gone.size) for (const [k, r] of R) { if (here.has(k)) { r.meetings++; r.present++; } else if (gone.has(k) || (S.present || []).length) { r.meetings++; r.absentMeetings++; } }
    for (const s of S.sponsors || []) for (const n of s.by || []) { const c = who(n); if (c) { const r = seen(c); if (r.sponsored.length < 40) r.sponsored.push({ item: s.item, d, url: m.url }); } }
    for (const v of S.votes || []) {
      votes++;
      for (const [f, k] of [["moved", "moved"], ["seconded", "seconded"]]) { const c = v[f] && who(v[f]); if (c) seen(c)[k]++; }
      if (!v.yes.length && !v.no.length) continue; rollcalls++;
      const maj = v.yes.length >= v.no.length ? "yes" : "no", how = new Map();
      for (const side of ["yes", "no", "absent", "abstain"]) for (const n of v[side] || []) { const c = who(n); if (!c) { unplaced++; continue; } how.set(id(c), side); }
      const topic = v.topic || "other"; topicsAll[topic] = (topicsAll[topic] || 0) + 1;
      for (const [k, side] of how) { const r = R.get(k); r[side]++;
        r.votes.push({ d, item: v.item, result: v.result, vote: side, url: m.url, topic, maj });
        if (side === "yes" || side === "no") { r.cast++; const T = (r.topics[topic] = r.topics[topic] || { cast: 0, withMaj: 0, yes: 0, no: 0 }); T.cast++; T[side]++; if (side === maj) { r.withMaj++; T.withMaj++; } else r.against.push({ d, item: v.item, vote: side, result: v.result, url: m.url, topic }); }
        rows.push({ date: d, item: v.item, topic, result: v.result, member: r.name, seat: r.seat, vote: side, with_majority: side === "yes" || side === "no" ? side === maj : "", moved_by: v.moved || "", minutes: m.url }); }
      const cast = [...how].filter(([, s]) => s === "yes" || s === "no");
      for (let i = 0; i < cast.length; i++) for (let j = i + 1; j < cast.length; j++) { const [a, sa] = cast[i], [b, sb] = cast[j], k = a < b ? a + "|" + b : b + "|" + a; const p = (pair[k] = pair[k] || [0, 0]); p[1]++; if (sa === sb) p[0]++; }
    }
  }
  const members = [...R.entries()].map(([k, r]) => {
    const others = [...R.keys()].filter((o) => o !== k).map((o) => { const p = pair[k < o ? k + "|" + o : o + "|" + k]; return p && p[1] ? { name: R.get(o).name, seat: R.get(o).seat, agree: p[0], both: p[1], pct: Math.round((100 * p[0]) / p[1]) } : null; }).filter(Boolean).sort((a, b) => b.pct - a.pct || b.both - a.both);
    for (const T of Object.values(r.topics)) T.majority = T.cast ? Math.round((100 * T.withMaj) / T.cast) : null;
    return { ...r, votes: r.votes.slice(-300).reverse(), against: r.against.slice(-30).reverse(), sponsored: r.sponsored.slice(-20).reverse(), allies: others.slice(0, 3), apart: others.slice(-3).reverse().filter((o) => !others.slice(0, 3).includes(o)), withAll: others,
      attendance: r.meetings ? Math.round((100 * r.present) / r.meetings) : null, majority: r.cast ? Math.round((100 * r.withMaj) / r.cast) : null };
  });
  const matrix = { members: members.map((m) => ({ name: m.name, seat: m.seat })), cells: members.map((a) => members.map((b) => { if (a === b) return null; const x = a.withAll.find((o) => o.name === b.name && o.seat === b.seat); return x ? [x.pct, x.both] : null; })) };
  return { meetings, votes, rollcalls, unplaced, members, matrix, rows, topics: topicsAll };
}

// Boards without a roster on the site (the School Committee): members are the names that appear in their minutes.
export function inferRoster(minutes) {
  const seen = new Map();
  for (const m of minutes || []) { const S = m.sum || {}; for (const n of [...(S.present || []), ...(S.absent || []), ...(S.votes || []).flatMap((v) => [...v.yes, ...v.no, ...(v.absent || []), ...(v.abstain || [])])]) { const k = strip(n); if (k && k.split(" ").pop().length > 1) seen.set(k, (seen.get(k) || [n, 0]).map((x, i) => (i ? x + 1 : x))); } }
  // a bare last name and a fuller form of the same person become one member
  const keys = [...seen.keys()].sort((a, b) => b.length - a.length), out = [];
  for (const k of keys) { const last = k.split(" ").pop(); if (out.some((o) => o.k.split(" ").pop() === last && (o.k.endsWith(" " + k) || k === last))) continue; out.push({ k, name: seen.get(k)[0].replace(/^(Member|Mr\.?|Ms\.?|Mrs\.?|Dr\.?|Chair|Vice Chair)\s+/i, "") }); }
  return out.map((o) => ({ seat: "member", name: o.name }));
}

// Council orders: what members asked the city to do, and whether it came back. An order counts as answered when a
// later agenda or set of minutes mentions the same thing with a report, response, update or vote on it.
import { followMatch } from "./push.mjs";
const BACK = /\b(report|respon|update|present|answer|recommend|plan|completed|installed|repaired|approved|adopted)/i;
export function ordersTracker(minutes, agendas, now = Date.now()) {
  const M = [...(minutes || [])].filter((m) => m.council && m.sum).sort((a, b) => String(a.d || "").localeCompare(String(b.d || "")));
  const later = [...M.map((m) => ({ d: m.d, url: m.url, kind: "minutes", lines: [...(m.sum.en || []), ...((m.sum.votes || []).map((v) => v.item + " " + v.result))] })),
    ...(agendas || []).filter((a) => a.sum).map((a) => ({ d: a.d, url: a.url, kind: "agenda", lines: a.sum.en || [] }))];
  const out = [], seen = new Set();
  for (const m of M) for (const o of m.sum.sponsors || []) {
    const k = (o.item || "").toLowerCase().slice(0, 80); if (!o.item || seen.has(k)) continue; seen.add(k);
    const hit = later.filter((x) => String(x.d || "") > String(m.d || "") && x.url !== m.url).sort((a, b) => String(a.d).localeCompare(String(b.d))).find((x) => x.lines.some((l) => followMatch(o.item, l) && BACK.test(l)));
    const days = m.d ? Math.round((now - Date.parse(m.d + "T12:00:00Z")) / 864e5) : null;
    out.push({ item: o.item, by: o.by || [], to: o.to || "", d: m.d, url: m.url, status: hit ? "back" : "waiting", back: hit ? { d: hit.d, url: hit.url, kind: hit.kind, line: hit.lines.find((l) => followMatch(o.item, l) && BACK.test(l)) } : null, days });
  }
  return out.reverse();
}
