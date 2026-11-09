// Ask Corridor Pulse: a question in plain words, answered by Claude from the site's own data only, with the
// sources it used. Context is built from what the collectors already stored, trimmed to what the question needs.
export const ASK_SYSTEM = `You answer questions for Corridor Pulse, a public-data site about Chelsea and Boston, Massachusetts, and the world.
Answer ONLY from the DATA below. If the data doesn't answer the question, say so plainly and suggest where on the site or which official source to check. Never guess numbers, dates or votes.
Be brief: two to five sentences, plain words, no jargon. Cite the data blocks you used with their numbers in square brackets, like [2].
On politics: describe what officials did and said (votes, items) without judging them or taking sides.
Reply in {LANG}.`;
const clip = (s, n) => (String(s || "").length > n ? String(s).slice(0, n - 1) + "…" : String(s || ""));
const has = (q, re) => re.test(q);
// blocks: [{ title, url, text }]; picks the ones that fit the question, always within a size budget
export function buildContext(q, D, budget = 14000) {
  const Q = String(q || "").toLowerCase(), blocks = [], add = (title, url, text) => { if (text && text.trim()) blocks.push({ title, url, text: text.trim() }); };
  const civicQ = has(Q, /council|vote|voted|meeting|agenda|minutes|city|chelsea|zoning|budget|tax|rent|housing|order|councillor|councilor|committee|school|hearing|permit|ward|district|elect|ocpf|campaign|money/);
  const C = D.civic || {}, K = D.council || {};
  if (civicQ || !Q) {
    const M = (C.meetings || []).filter((m) => m.t > Date.now() - 864e5).slice(0, 8);
    if (M.length) add("Upcoming Chelsea meetings", "/civic.html#coming-up", M.map((m) => `${new Date(m.t).toISOString().slice(0, 10)}: ${m.title}`).join("\n"));
    for (const a of (C.agendas || []).filter((a) => a.sum).slice(0, 3)) add("Agenda: " + a.title + (a.d ? " (" + a.d + ")" : ""), a.url, (a.sum.en || []).join("\n"));
    for (const m of (C.minutes || []).filter((m) => m.sum).slice(0, 6)) add("Minutes: " + (m.sum.body || m.title) + (m.d ? " (" + m.d + ")" : ""), m.url, [...(m.sum.en || []), ...((m.sum.votes || []).map((v) => `Vote: ${v.item} — ${v.result}${v.yes.length || v.no.length ? ` (${v.yes.length}-${v.no.length}; yes: ${v.yes.join(", ")}; no: ${v.no.join(", ")})` : v.note ? " (" + v.note + ")" : ""}`))].join("\n"));
    if ((K.members || []).length) add("Council record (from minutes read so far)", "/council.html", K.members.map((m) => `${m.name} (${m.seat === "at-large" ? "at-large" : "District " + m.seat}): attendance ${m.attendance ?? "n/a"}%, roll-call votes ${m.cast}, with majority ${m.majority ?? "n/a"}%, motions ${m.moved}, brought forward ${m.sponsored}`).join("\n"));
    if ((C.council || []).length) add("Chelsea City Council members", "/civic.html#district-card", C.council.map((c) => `${c.name}: ${c.seat === "at-large" ? "at-large" : "District " + c.seat}`).join("\n"));
    if ((C.mentions || []).length) add("Recent lines on Chelsea city pages", "/civic.html#mentions-card", C.mentions.slice(0, 10).map((m) => `${String(m.first).slice(0, 10)} ${m.page}: ${clip(m.text, 200)}`).join("\n"));
    const B = (C.budgets || []).find((b) => b.sum && b.sum.total); if (B && has(Q, /budget|tax|spend|money|cost|department/)) add("City budget FY" + (B.sum.fy || B.fy), B.url, `Total ${B.sum.total}; prior ${B.sum.prior_total || "n/a"}\n` + B.sum.lines.map((l) => `${l.name}: ${l.amount}${l.prior ? " (prior " + l.prior + ")" : ""}`).join("\n"));
    if (has(Q, /order|request|asked|department/)) for (const o of (K.orders || []).slice(0, 15)) add("Council order", o.url, `${o.d}: ${o.item} (by ${o.by.join(", ")}${o.to ? "; to " + o.to : ""}) — ${o.status === "back" ? "came back " + o.back.d + ": " + o.back.line : "no report back yet, " + o.days + " days"}`);
  }
  if (has(Q, /rent|housing|apartment|evict|zillow/) && D.housing && D.housing.summary) { const S = D.housing.summary; add("Typical asking rents (Zillow ZORI)", "/civic.html#housing-card", Object.entries(S).filter(([, v]) => v).map(([z, v]) => `${(D.housing.names || {})[z] || z} (${z}): $${v.rent} in ${v.month}, ${v.yoy}% in a year`).join("\n")); }
  if (has(Q, /pollut|air|facility|epa|violation|environment|terminal|salt|truck/) && D.env && D.env.facilities) add("EPA-regulated facilities in Chelsea (ECHO)", "/civic.html#env-card", D.env.facilities.slice(0, 15).map((f) => `${f.name}, ${f.street}: ${f.status || "status n/a"}; quarters out of compliance (3 yrs) ${f.qtrsNC}; inspections ${f.inspections}; formal actions ${f.actions}; penalties $${f.penalties}`).join("\n"));
  if (has(Q, /bus|train|\bt\b|mbta|commute|111|blue line|green line|late|delay|weather|rain|snow|frost|tide|flood|sunset|cold|hot/) && D.home) {
    const H = D.home, c = H.commute || {};
    add("Commute and home conditions now", "/#p-commute", [c.work ? `Door to door to work now: ${c.work.min} min (usual ${c.usualWork ?? "n/a"})` : "", c.home ? `Door to door home now: ${c.home.min} min (usual ${c.usualHome ?? "n/a"})` : "", H.garden ? `Tonight's low ${H.garden.tonight}°F${H.garden.tonightLevel ? " (" + H.garden.tonightLevel + ")" : ""}` : "", ...Object.values((H.winter && H.winter.places) || {}).map((p) => `${p.name}: snow emergency ${p.active ? "IN EFFECT" : "not in effect"}`), ...((H.reliability && H.reliability.work) || []).filter((r) => r.h >= 6 && r.h <= 9).map((r) => `Weekday ${r.h}:00 to work: typical ${r.typical} min, bad day ${r.bad}, within 5 min ${r.onTime}%`)].filter(Boolean).join("\n"));
  }
  if (has(Q, /country|risk|war|conflict|world|global|advisory|outage|disaster|earthquake|shipping|oil|sudan|ukraine|israel|gaza|iran|haiti|china|russia/) && D.world) {
    const R = (D.world.risk || []).slice(0, 25); add("Country risk scores now (0–100)", "/shipping.html#p-risk", R.map((r) => `${r.country}: ${r.score} (24h change ${r.d24 ?? "n/a"}; signals: ${(r.signals || []).join(", ") || "none"})`).join("\n"));
  }
  // trim to the budget, keeping the earliest (most relevant) blocks whole
  const out = []; let n = 0; for (const b of blocks) { const t = clip(b.text, 2500); if (n + t.length > budget) break; out.push({ ...b, text: t }); n += t.length; }
  return out;
}
export const contextText = (blocks) => blocks.map((b, i) => `[${i + 1}] ${b.title}\n${b.text}`).join("\n\n");
export function parseAnswer(text, blocks) {
  const used = [...new Set([...String(text).matchAll(/\[(\d{1,2})\]/g)].map((m) => +m[1]))].filter((i) => i >= 1 && i <= blocks.length);
  return { answer: String(text).trim(), sources: used.map((i) => ({ n: i, title: blocks[i - 1].title, url: blocks[i - 1].url })) };
}
// one counter per day, and per visitor (a hash of the address with the day, so nothing identifying is kept)
export function allow(doc, day, who, perWho = 15, perDay = 400) {
  const D = doc && doc.day === day ? doc : { day, n: 0, by: {} };
  if (D.n >= perDay || (D.by[who] || 0) >= perWho) return { ok: false, doc: D };
  D.n++; D.by[who] = (D.by[who] || 0) + 1; return { ok: true, doc: D };
}
