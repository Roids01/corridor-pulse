// Chelsea civic data: upcoming public meetings and changes on the city's key pages (from chelseama.gov),
// and Chelsea's state legislators with their latest bills (Open States, free key).
import { councilRecord } from "./council.mjs";
import { getJSON } from "./core.mjs";
import { ckanRows } from "./ckan.mjs";
import { thinkingFor, stopProblem, replyText } from "./claude.mjs";

const settle = async (p) => { try { return { ok: true, v: await p }; } catch (e) { return { ok: false, err: String(e.message || e) }; } };
async function getText(fetchFn, url, ms = 15000) {
  // the city's site turns away requests that don't look like a browser
  const r = await fetchFn(url, { signal: AbortSignal.timeout(ms), headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 corridor-pulse/1.0", Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8", "Accept-Language": "en-US,en;q=0.9" } });
  if (!r.ok) throw new Error("HTTP " + r.status + " " + url.split("?")[0]);
  return r.text();
}

// ---------- city pages ----------
// Pages worth watching. `meetings: true` pages are searched for upcoming meeting dates.
export const CITY = "https://www.chelseama.gov";
export const PAGES = [
  { id: "calendar", name: "City calendar", url: CITY + "/calendar.php", meetings: true },
  { id: "council", name: "City Council", url: CITY + "/city-council", meetings: true },
  { id: "council-old", name: "City Council (older page)", url: "https://chelseama.gov/government/city_council/", meetings: true },
  // where agendas and minutes are listed (these addresses are guesses; a page that doesn't answer is skipped quietly).
  // Set CIVIC_MINUTES_URL in Netlify to the city's "Agendas & Minutes" page if neither works.
  { id: "docs", name: "Agendas and minutes", url: CITY + "/agendas_minutes", optional: true },
  { id: "docs-old", name: "Agendas and minutes (older page)", url: "https://chelseama.gov/government/agendas___minutes/index.php", optional: true },
  { id: "news", name: "City news", url: CITY + "/news.php" },
  { id: "budget", name: "Budget", url: CITY + "/budget" }
];

export function htmlToText(html) {
  return String(html || "")
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<(br|\/p|\/li|\/tr|\/h\d|\/div)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;|&lsquo;/g, "'").replace(/&quot;|&ldquo;|&rdquo;/g, '"').replace(/&ndash;|&mdash;/g, "-").replace(/&[a-z]+;/g, " ")
    .split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");
}
// A short fingerprint of a page's text, so we notice when the city edits it.
export function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); }

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MSHORT = MONTHS.map((m) => m.slice(0, 3));
const BODY = /(city council|council|school committee|planning board|zoning board|board of appeals|licensing|commission|committee|board|hearing|public meeting|work session|budget hearing)/i;
// Finds dates like "Monday, November 17, 2026", "Nov. 17, 2026" or "11/17/2026" on lines that name a public body.
export function findMeetings(text, now = Date.now(), source = "") {
  const out = [], seen = new Set();
  const lines = String(text || "").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i], prevL = lines[i - 1] || "", nextL = lines[i + 1] || "";
    // the public body is named on the line itself or on the heading just above it
    if (!BODY.test(line) && !(BODY.test(prevL) && prevL.length < 80 && !/\d{4}/.test(prevL))) continue;
    const hasDate = (l) => /\b20\d\d\b/.test(l);
    const ctx = line + (hasDate(nextL) ? "" : " " + nextL); // a time on the next line counts only if that line isn't another dated entry
    const SRC = "\\b(?:(mon|tue|wed|thu|fri|sat|sun)[a-z]*\\.?,?\\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(20\\d\\d)|\\b(\\d{1,2})\\/(\\d{1,2})\\/(20\\d\\d)\\b";
    const re = new RegExp(SRC, "gi"); // a separate copy is used for cleaning the title, so this one keeps its place
    let m;
    while ((m = re.exec(line))) {
      let y, mo, d;
      if (m[2]) { y = +m[4]; mo = MSHORT.indexOf(m[2].toLowerCase().slice(0, 3)); d = +m[3]; } else { y = +m[7]; mo = +m[5] - 1; d = +m[6]; }
      if (mo < 0 || d < 1 || d > 31) continue;
      const tm = /\b(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)/i.exec(ctx);
      let hh = 12, mm = 0; if (tm) { hh = (+tm[1] % 12) + (/p/i.test(tm[3]) ? 12 : 0); mm = +(tm[2] || 0); }
      // Boston time, without a time-zone library: November to mid-March is UTC-5, otherwise UTC-4 (close enough for a calendar)
      const off = mo >= 10 || mo <= 1 || (mo === 2 && d < 9) ? 5 : 4;
      const t = Date.UTC(y, mo, d, hh + off, mm);
      if (t < now - 864e5 || t > now + 120 * 864e5) continue;
      const body = (BODY.exec(line) || BODY.exec(prevL) || [""])[0];
      let title = line.replace(new RegExp(SRC, "gi"), "").replace(/\b\d{1,2}(:\d{2})?\s*(a\.?m\.?|p\.?m\.?)/gi, "").replace(/^[\s,–—:-]+|[\s,–—:-]+$/g, "").trim();
      if (title.length < 6 || !BODY.test(title)) title = (BODY.test(prevL) ? prevL : body).trim();
      title = title.replace(/\s+/g, " ").slice(0, 110);
      const key = new Date(t).toISOString().slice(0, 10) + "|" + title.toLowerCase().slice(0, 30);
      if (seen.has(key)) continue; seen.add(key);
      out.push({ t, title: title.charAt(0).toUpperCase() + title.slice(1), timed: !!tm, source });
    }
  }
  return out;
}

// ---------- Open States (state legislators and bills) ----------
export const OS = "https://v3.openstates.org";
export const CHELSEA = { lat: 42.3918, lon: -71.0328 };
export function parseLegislators(j) {
  return ((j && j.results) || []).filter((p) => { const r = p.current_role || {}; return /upper|lower/.test(r.org_classification || "") && /ma\b|massachusetts/i.test((p.jurisdiction && (p.jurisdiction.name || p.jurisdiction.id)) || r.division_id || "ma"); })
    .map((p) => ({ id: p.id, name: p.name, party: p.party || "", chamber: (p.current_role || {}).org_classification === "upper" ? "Senate" : "House", title: (p.current_role || {}).title || "", district: (p.current_role || {}).district || "", url: p.openstates_url || "", image: p.image || "" }));
}
export function parseBills(j) {
  return ((j && j.results) || []).map((b) => ({ id: b.identifier, title: String(b.title || "").slice(0, 200), action: String(b.latest_action_description || "").slice(0, 140), date: b.latest_action_date || b.updated_at || "", url: b.openstates_url || "" })).filter((b) => b.id);
}

// ---------- Building and zoning activity ----------
// Chelsea's permit system needs a login, so for Chelsea we read zoning and planning items (with a street address)
// off the city pages we already watch. Edit HOME_STREETS to flag the streets around you.
export const HOME_STREETS = /washington ave|garfield ave|crest ave|clark ave|lafayette ave|cary ave|bloomingdale|sagamore|prospect ave|lynn st|revere beach p(ar)?kway|webster ave|summit ave|nichols st|forsyth|tudor st|hillside ave|stockton st|county rd/i;
const ZONING = /zoning|board of appeals|\bzba\b|planning board|variance|special permit|site plan|public hearing|hearing notice|demolition|historic commission/i;
const ADDR = /\b(\d{1,4}(?:-\d{1,4})?[A-Z]?)\s+((?:[A-Z][a-z]+\.?\s){0,3}(?:Street|St|Avenue|Ave|Road|Rd|Place|Pl|Square|Sq|Way|Terrace|Ter|Court|Ct|Parkway|Pkwy|Broadway|Lane|Ln|Drive|Dr|Highway|Hwy))\b\.?/;
export function findZoning(text, prevSeen = {}, now = Date.now(), source = "") {
  const out = [], seen = {};
  for (const line of String(text || "").split("\n")) {
    if (line.length > 260 || !ZONING.test(line)) continue;
    const a = ADDR.exec(line) || /\b(\d{1,4})\s+(Broadway)\b/.exec(line); if (!a) continue;
    const addr = (a[1] + " " + a[2]).replace(/\s+/g, " ").trim();
    const k = addr.toLowerCase() + "|" + line.toLowerCase().slice(0, 60);
    seen[k] = prevSeen[k] || now;
    out.push({ addr, text: line.slice(0, 200), near: HOME_STREETS.test(addr), first: new Date(seen[k]).toISOString(), source });
  }
  return { items: out, seen };
}
// Keyword watch: any line on the watched city pages that names a word or place you care about. Add your own
// in Netlify as CIVIC_KEYWORDS (comma-separated); they are added to these.
export const KEYWORDS = ["Prattville", "Washington Ave", "Garfield Ave", "Broadway", "rent", "zoning", "budget", "snow emergency", "tax rate", "bike lane", "parking", "Silver Line", "Route 1", "eviction", "voucher", "affordable housing", "minimum wage", "childcare", "fare", "job training", "lottery", "affordable units"];
export const keywordList = (env = {}) => [...new Set([...KEYWORDS, ...String(env.CIVIC_KEYWORDS || "").split(",").map((k) => k.trim()).filter(Boolean)].map((k) => k.toLowerCase()))];
const reEsc = (k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function findMentions(text, keywords, prevSeen = {}, now = Date.now(), source = "", page = "") {
  const out = [], seen = {};
  const res = keywords.map((k) => [k, new RegExp("\\b" + reEsc(k).replace(/\s+/g, "\\s+") + "s?\\b", "i")]);
  for (const line of String(text || "").split("\n")) {
    const L = line.trim(); if (L.length < 12 || L.length > 600) continue;
    const hits = res.filter(([, re]) => re.test(L)).map(([k]) => k); if (!hits.length) continue;
    const at = L.search(res.find(([k]) => k === hits[0])[1]), excerpt = (at > 90 ? "…" + L.slice(at - 80) : L).slice(0, 220);
    const key = page + "|" + L.toLowerCase().slice(0, 90);
    seen[key] = prevSeen[key] || now;
    out.push({ kw: hits, text: excerpt, first: new Date(seen[key]).toISOString(), source, page, key });
  }
  return { items: out, seen };
}
// ---------- who represents you: the council roster off the City Council page ----------
const NAME = /^(?:(?:Councill?or|President|Vice President)\s+)?([A-Z][A-Za-z.'’-]+(?:\s+(?:[A-Z]\.|[A-Z][A-Za-z.'’-]+|de|la|del)){1,4})$/;
const SEAT = /\b(?:District|Ward)\s*(\d{1,2})\b|\bAt[- ]Large\b/i;
const cleanName = (t) => String(t || "").replace(SEAT, "").replace(/\b(Councill?or|City|Council|President|Vice|Seat|,)\b/gi, " ").replace(/[,:;|()–—-]+/g, " ").replace(/\s+/g, " ").trim();
export function parseCouncil(text) {
  const L = String(text || "").split("\n").map((l) => l.trim()).filter(Boolean), out = [], have = new Set();
  L.forEach((line, i) => {
    if (line.length > 90) return; const m = SEAT.exec(line); if (!m) return;
    const seat = m[1] ? String(+m[1]) : "at-large";
    let name = cleanName(line); if (!NAME.test(name)) name = "";
    for (const j of [i - 1, i + 1]) { if (name) break; const c = cleanName(L[j] || ""); if (c && c.length <= 40 && !/\d/.test(L[j] || "") && !SEAT.test(L[j] || "") && NAME.test(c)) name = c; }
    if (!name || /^(City|Chelsea|District|Voting|Council)\b/.test(name)) return;
    const k = seat + "|" + name; if (have.has(k) || (seat !== "at-large" && out.some((x) => x.seat === seat))) return; have.add(k);
    out.push({ seat, name: name.replace(/^(Councill?or|President|Vice President)\s+/, "") });
  });
  return out.length >= 3 ? out : [];
}

// ---------- agendas: PDF links on the city pages, newest first ----------
export function agendaDate(t) {
  const s = String(t || "");
  let m = new RegExp("(" + MONTHS.join("|") + ")\\.?\\s+(\\d{1,2}),?\\s+(20\\d\\d)", "i").exec(s);
  if (m) return new Date(Date.UTC(+m[3], MONTHS.indexOf(m[1].toLowerCase()), +m[2])).toISOString().slice(0, 10);
  m = /(20\d\d)[-_.](\d{1,2})[-_.](\d{1,2})/.exec(s); if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = /\b(\d{1,2})[-_.](\d{1,2})[-_.](20\d\d|\d\d)\b/.exec(s); if (m) return `${m[3].length === 2 ? "20" + m[3] : m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  return null;
}
export const findAgendas = (html, base = CITY) => findDocs(html, base, "agenda");
// budget books: PDFs on the city's pages that name a budget and a fiscal year
export function findBudgets(html, base = CITY) {
  const out = [], seen = new Set(), re = /<a\b[^>]*href\s*=\s*["']([^"']+\.pdf[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi; let m;
  while ((m = re.exec(String(html || "")))) {
    const href = m[1].replace(/&amp;/g, "&"), text = htmlToText(m[2]).replace(/\n/g, " ").trim(), both = decodeURIComponent(href) + " " + text;
    if (!/budget/i.test(both) || /agenda|minutes|hearing notice/i.test(both)) continue;
    const fy = /\bFY\s?'?(\d{2,4})\b|fiscal year\s*(20\d\d)/i.exec(both); if (!fy) continue;
    let url; try { url = new URL(href, base).toString(); } catch (e) { continue; } if (seen.has(url)) continue; seen.add(url);
    const y = fy[1] || fy[2]; out.push({ title: (text || decodeURIComponent(url.split("/").pop())).slice(0, 140), url, fy: +(y.length === 2 ? "20" + y : y), budget: true });
  }
  return out.sort((a, b) => b.fy - a.fy);
}
export const findMinutes = (html, base = CITY) => findDocs(html, base, "minutes");
export function findDocs(html, base = CITY, kind = "agenda") {
  const out = [], seen = new Set(), re = /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi; let m;
  while ((m = re.exec(String(html || "")))) {
    const href = m[1].replace(/&amp;/g, "&"), text = htmlToText(m[2]).replace(/\n/g, " ").trim();
    const isMin = /minutes|\/\d{2}m\d{1,3}\.pdf/i.test(href + " " + text);
    if (kind === "agenda" ? (!/agenda/i.test(href + " " + text) || isMin) : !isMin) continue;
    if (!/\.pdf\b|AgendaCenter|Document_Center/i.test(href)) continue;
    let url; try { url = new URL(href, base).toString(); } catch (e) { continue; }
    if (seen.has(url)) continue; seen.add(url);
    const title = (text && text.length > 3 && !/^(view|download|agenda|pdf)$/i.test(text) ? text : decodeURIComponent(url.split("/").pop().replace(/\.pdf.*$/i, "").replace(/[_+]/g, " "))).slice(0, 140);
    out.push({ title, url, d: agendaDate(title + " " + decodeURIComponent(url)), council: /council/i.test(title + url) });
  }
  return out.sort((a, b) => (b.d || "").localeCompare(a.d || ""));
}
// A plain-language summary of one agenda, in English and Spanish, from Claude reading the PDF itself.
export const AGENDA_PROMPT = "This is a public meeting agenda from the City of Chelsea, Massachusetts. For residents who will never read the agenda, list the items that matter most to people who live in Chelsea, in plain words (no jargon, no item numbers), at most 6, most important first. Skip routine items such as approving minutes. Reply with JSON only: {\"en\": [\"...\"], \"es\": [\"...\"]}, where es is the same list in clear Latin American Spanish.";
// Minutes: what happened, in both languages, and every recorded roll-call vote by name.
export const TOPICS = ["housing", "budget and taxes", "transportation and parking", "public safety", "schools and youth", "environment and parks", "development and zoning", "city services", "appointments and licenses", "other"];
export const MINUTES_PROMPT = `These are the minutes of a public meeting of the City of Chelsea, Massachusetts. 1) In plain words for residents, list at most 6 things that were decided or discussed, most important first. 2) Who was present and absent at the roll call at the start of the meeting. 3) Every order, resolution, ordinance or communication a member introduced or sponsored, with the sponsors and, for orders asking a department or the city manager to do or report on something, who was asked (\"to\"). 4) Every vote recorded in the minutes: the item in a few plain words, the result (passed, failed, referred, tabled or other), its topic (one of: ${TOPICS.join(", ")}), who moved and seconded it, and, where the minutes record a roll call, the members under yes, no, absent and abstain; leave a list empty when the minutes don't say. If a vote is recorded only as unanimous, put \"unanimous\" in note. Write members' names as the minutes do, adding the first initial when two members share a last name (\"T. Garcia\"). Reply with JSON only: {\"date\": \"YYYY-MM-DD\", \"body\": \"the board or council\", \"en\": [\"...\"], \"es\": [\"...\"], \"present\": [], \"absent\": [], \"sponsors\": [{\"item\": \"...\", \"by\": [], \"to\": \"\"}], \"votes\": [{\"item\": \"...\", \"result\": \"passed\", \"topic\": \"housing\", \"moved\": \"\", \"seconded\": \"\", \"yes\": [], \"no\": [], \"absent\": [], \"abstain\": [], \"note\": \"\"}]}, where es is the en list in clear Latin American Spanish.`;
export const BUDGET_PROMPT = "This is a budget document from the City of Chelsea, Massachusetts. Extract the city's total operating budget for the fiscal year it proposes or adopts, and the spending by department or major category (at most 20 lines, largest first), each with the prior year's amount when the document gives it. Use whole dollars. Also give where the money comes from (property taxes, state aid, local receipts and so on) when the document says. Reply with JSON only: {\"fy\": 2027, \"stage\": \"proposed or adopted\", \"total\": 0, \"prior_total\": 0, \"lines\": [{\"name\": \"...\", \"amount\": 0, \"prior\": 0}], \"sources\": [{\"name\": \"...\", \"amount\": 0}], \"en\": [\"three plain-language sentences on what stands out\"], \"es\": [\"the same in clear Latin American Spanish\"]}";
export async function summarizeDoc(fetchFn, env, doc, kind = "agenda", model = "claude-haiku-5-5", ms = 22000) {
  const t0 = Date.now();
  const r = await fetchFn(doc.url, { signal: AbortSignal.timeout(8000), headers: { "User-Agent": "Mozilla/5.0 corridor-pulse/1.0", Accept: "application/pdf,*/*" } });
  if (!r.ok) throw new Error(kind + " HTTP " + r.status);
  const buf = Buffer.from(await r.arrayBuffer()); if (buf.length > (kind === "budget" ? 3e7 : 8e6)) throw new Error(kind + " too large"); if (buf.slice(0, 4).toString() !== "%PDF") throw new Error(kind + " is not a PDF");
  const use = env.BRIEF_MODEL || model;
  const body = { model: use, max_tokens: kind === "minutes" ? 5500 : kind === "budget" ? 3500 : 1600, ...thinkingFor(use), messages: [{ role: "user", content: [{ type: "document", source: { type: "base64", media_type: "application/pdf", data: buf.toString("base64") } }, { type: "text", text: kind === "minutes" ? MINUTES_PROMPT : kind === "budget" ? BUDGET_PROMPT : AGENDA_PROMPT }] }] };
  const a = await fetchFn("https://api.anthropic.com/v1/messages", { method: "POST", signal: AbortSignal.timeout(Math.max(5000, ms - (Date.now() - t0))), headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" }, body: JSON.stringify(body) });
  if (!a.ok) throw new Error("claude HTTP " + a.status);
  const j = await a.json(), problem = stopProblem(j), txt = replyText(j);
  // Don't parse a refused or cut-off reply: truncated JSON would fail with an unhelpful parse error
  if (problem) throw new Error(kind + " summary " + (problem === "truncated" ? "cut off at max_tokens" : "refused"));
  if (!txt.includes("{")) throw new Error(kind + " summary had no JSON");
  const o = JSON.parse(txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1));
  const clean = (x, n = 6, len = 300) => (Array.isArray(x) ? x : []).map((v) => String(v).slice(0, len)).filter(Boolean).slice(0, n);
  const out = { en: clean(o.en), es: clean(o.es), model: body.model };
  if (kind === "budget") { const num = (x) => (Number.isFinite(+x) && +x >= 0 ? Math.round(+x) : null);
    Object.assign(out, { fy: num(o.fy), stage: String(o.stage || "").slice(0, 20), total: num(o.total), prior_total: num(o.prior_total),
      lines: (Array.isArray(o.lines) ? o.lines : []).slice(0, 25).map((l) => ({ name: String(l.name || "").slice(0, 80), amount: num(l.amount), prior: num(l.prior) })).filter((l) => l.name && l.amount),
      sources: (Array.isArray(o.sources) ? o.sources : []).slice(0, 12).map((l) => ({ name: String(l.name || "").slice(0, 80), amount: num(l.amount) })).filter((l) => l.name && l.amount) }); }
  if (kind === "minutes") { out.date = /^\d{4}-\d{2}-\d{2}$/.test(o.date || "") ? o.date : null; out.body = String(o.body || "").slice(0, 80);
    out.present = clean(o.present, 20, 40); out.absent = clean(o.absent, 20, 40);
    out.sponsors = (Array.isArray(o.sponsors) ? o.sponsors : []).slice(0, 40).map((x) => ({ item: String(x.item || "").slice(0, 200), by: clean(x.by, 11, 40), to: String(x.to || "").slice(0, 80) })).filter((x) => x.item && x.by.length);
    out.votes = (Array.isArray(o.votes) ? o.votes : []).slice(0, 80).map((v) => ({ item: String(v.item || "").slice(0, 200), result: String(v.result || "other").toLowerCase().slice(0, 20), topic: TOPICS.includes(String(v.topic || "").toLowerCase()) ? String(v.topic).toLowerCase() : "other", moved: String(v.moved || "").slice(0, 40), seconded: String(v.seconded || "").slice(0, 40), yes: clean(v.yes, 15, 40), no: clean(v.no, 15, 40), absent: clean(v.absent, 15, 40), abstain: clean(v.abstain, 15, 40), note: String(v.note || "").slice(0, 80) })); }
  return out;
}
// Each councillor's record across the minutes summarized so far: votes cast, with the majority, against it, absent.
const last = (n) => String(n || "").toLowerCase().replace(/^(councill?or|president|vice president|mr\.?|ms\.?|mrs\.?)\s+/i, "").trim().split(/\s+/).pop().replace(/[^a-záéíóúñü'-]/g, "");
export function voteRecord(council, minutes) {
  // kept for older callers: the per-councillor summary from the fuller council record
  const R = councilRecord(council, minutes);
  return { votes: R.votes, rollcalls: R.rollcalls, meetings: R.meetings, members: R.members.map((m) => ({ name: m.name, seat: m.seat, yes: m.yes, no: m.no, absent: m.absent, abstain: m.abstain, withMaj: m.withMaj, cast: m.cast, against: m.against.slice(0, 5) })) };
}
export async function summarizeAgenda(fetchFn, env, ag, model = "claude-haiku-5-5") { return summarizeDoc(fetchFn, env, ag, "agenda", model); }
// search the stored page text for your own words: matching lines with the page they're on
export function searchTexts(texts, words, max = 30) {
  const ws = (words || []).map((w) => String(w).trim().toLowerCase()).filter((w) => w.length >= 3).slice(0, 12); if (!ws.length) return [];
  const res = ws.map((w) => [w, new RegExp("\\b" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+"), "i")]), out = [];
  for (const [id, p] of Object.entries(texts || {})) for (const line of String(p.text || "").split("\n")) {
    if (line.length < 12 || line.length > 600) continue; const hit = res.filter(([, r]) => r.test(line)).map(([w]) => w);
    if (hit.length) out.push({ kw: hit, text: line.slice(0, 260), page: p.name, source: p.url });
    if (out.length >= max) return out;
  }
  return out;
}
// Boston building permits around Brigham Circle and Mission Hill (ZIP 02115 and 02120), newest first.
export const PERMIT_ZIPS = ["02115", "02120", "2115", "2120"];
const pf = (r, ...ks) => { for (const k of ks) { if (r[k] != null && r[k] !== "") return r[k]; } return null; };
export function parsePermits(rows) {
  return (rows || []).map((r) => ({
    id: String(pf(r, "permitnumber", "PermitNumber", "permit_number") || ""), what: String(pf(r, "description", "permittypedescr", "worktype") || "").slice(0, 60),
    note: String(pf(r, "comments", "Comments") || "").replace(/\s+/g, " ").slice(0, 160), addr: String(pf(r, "address", "Address") || "").replace(/\s+/g, " ").slice(0, 70),
    value: Math.round(+String(pf(r, "declared_valuation", "DECLARED_VALUATION") || "0").replace(/[$,]/g, "") || 0), issued: String(pf(r, "issued_date", "ISSUED_DATE") || "").slice(0, 10),
    lat: +pf(r, "y_latitude", "lat", "gpsy") || null, lon: +pf(r, "x_longitude", "long", "lon", "gpsx") || null
  })).filter((p) => p.id && p.issued).sort((a, b) => (a.issued < b.issued ? 1 : -1));
}

export async function collectCivic(fetchFn, prev = null, env = {}, now = Date.now()) {
  const errors = [], P = prev || {};
  const LIST = PAGES.concat(env.CIVIC_MINUTES_URL ? [{ id: "docs-env", name: "Agendas and minutes", url: env.CIVIC_MINUTES_URL }] : []);
  const pages = await Promise.all(LIST.map((p) => settle(getText(fetchFn, p.url))));
  const pageState = {}, changed = [];
  let meetings = [], zoning = [], zSeen = {}, mentions = [], mSeen = {}, agendas = [], minutes = [], budgets = [], council = [];
  const texts = {};
  const KW = keywordList(env);
  LIST.forEach((p, i) => {
    const r = pages[i], old = (P.pages || {})[p.id];
    if (!r.ok) { if (p.id !== "council-old" && !p.optional) errors.push(p.name + ": " + r.err); if (old) pageState[p.id] = old; return; }
    const text = htmlToText(r.v); const h = hash(text);
    texts[p.id] = { name: p.name, url: p.url, text: text.slice(0, 120000) };
    agendas = agendas.concat(findAgendas(r.v, p.url)); minutes = minutes.concat(findMinutes(r.v, p.url)); budgets = budgets.concat(findBudgets(r.v, p.url));
    if (p.id === "council" || (p.id === "council-old" && !council.length)) { const c = parseCouncil(text); if (c.length > council.length) council = c; }
    pageState[p.id] = { name: p.name, url: p.url, hash: h, checked: new Date(now).toISOString(), changed: old && old.hash !== h ? new Date(now).toISOString() : old ? old.changed : null, chars: text.length };
    if (old && old.hash !== h) changed.push({ id: p.id, name: p.name, url: p.url });
    if (p.meetings) meetings = meetings.concat(findMeetings(text, now, p.url));
    const z = findZoning(text, P.zSeen || {}, now, p.url); zoning = zoning.concat(z.items); Object.assign(zSeen, z.seen);
    const mm = findMentions(text, KW, P.mSeen || {}, now, p.url, p.name); mentions = mentions.concat(mm.items); Object.assign(mSeen, mm.seen);
  });
  // mentions: newest first, kept 30 days after first seen; pages that failed this time keep their old ones
  for (const [k, v] of Object.entries(P.mSeen || {})) if (!mSeen[k] && now - v < 30 * 864e5 && LIST.some((p, i) => !pages[i].ok && k.startsWith(p.name + "|"))) mSeen[k] = v;
  const mk = new Set();
  mentions = mentions.concat((P.mentions || []).filter((m) => LIST.some((p, i) => !pages[i].ok && p.name === m.page)))
    .filter((m) => now - Date.parse(m.first) < 30 * 864e5 && !mk.has(m.key) && mk.add(m.key)).sort((a, b) => (a.first < b.first ? 1 : -1)).slice(0, 40);
  // dedupe across pages and keep what's coming up
  const seen = new Set();
  meetings = meetings.sort((a, b) => a.t - b.t).filter((m) => { const k = new Date(m.t).toISOString().slice(0, 10) + m.title.toLowerCase().slice(0, 24); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 20);

  let legislators = P.legislators || null, bills = P.bills || {};
  const needOS = env.OPENSTATES_API_KEY && (!P.osAt || now - Date.parse(P.osAt) > 12 * 36e5);
  let osAt = P.osAt || null;
  if (needOS) {
    const h = { "X-API-KEY": env.OPENSTATES_API_KEY };
    const lg = await settle(getJSON(fetchFn, `${OS}/people.geo?lat=${CHELSEA.lat}&lng=${CHELSEA.lon}`, 15000, h));
    if (lg.ok) {
      legislators = parseLegislators(lg.v); bills = {};
      for (const l of legislators.slice(0, 4)) {
        const b = await settle(getJSON(fetchFn, `${OS}/bills?jurisdiction=ma&sponsor=${encodeURIComponent(l.id)}&sort=latest_action_desc&per_page=5`, 15000, h));
        if (b.ok) bills[l.id] = parseBills(b.v); else errors.push("open states bills: " + b.err);
      }
      osAt = new Date(now).toISOString();
    } else errors.push("open states: " + lg.err);
  }
  // zoning items stay listed for 30 days after we first see them
  const zk = new Set(); zoning = zoning.filter((z) => now - Date.parse(z.first) < 30 * 864e5 && !zk.has(z.addr + z.text) && zk.add(z.addr + z.text)).sort((a, b) => b.near - a.near || (a.first < b.first ? 1 : -1)).slice(0, 20);
  for (const [k, v] of Object.entries(P.zSeen || {})) if (!zSeen[k] && now - v < 30 * 864e5) zSeen[k] = v;
  let permits = P.permits || null, permitsAt = P.permitsAt || null;
  if (!permitsAt || now - Date.parse(permitsAt) > 6 * 36e5) {
    const pr = await settle(ckanRows(fetchFn, ["approved-building-permits"], { filters: JSON.stringify({ zip: PERMIT_ZIPS }), sort: "issued_date desc", limit: "80" }));
    if (pr.ok) { const list = parsePermits(pr.v); permits = { list: list.slice(0, 40), big: list.filter((p) => p.value >= 250000).slice(0, 10) }; permitsAt = new Date(now).toISOString(); } else errors.push("boston permits: " + pr.err);
  }
  // agendas and minutes, newest first (their summaries are written by civic-summarize and merged in by /api/civic)
  const dedupe = (L, old) => { const k = new Set(); return L.concat(old || []).map(({ sum, ...x }) => x).filter((a) => !k.has(a.url) && k.add(a.url)).sort((a, b) => (b.d || "").localeCompare(a.d || "")).slice(0, 16); };
  agendas = dedupe(agendas, P.agendas); minutes = dedupe(minutes, P.minutes);
  { const k = new Set(); budgets = budgets.concat(P.budgets || []).map(({ sum, ...x }) => x).filter((b) => !k.has(b.url) && k.add(b.url)).sort((a, b) => b.fy - a.fy).slice(0, 6); }
  if (!council.length && P.council) council = P.council;
  return { texts, t: new Date(now).toISOString(), council, agendas, minutes, budgets, keywords: KW, mentions, mSeen, zoning, zSeen, permits, permitsAt, meetings: meetings.length ? meetings : (P.meetings || []).filter((m) => m.t > now - 864e5), pages: pageState, changed, legislators, bills, osAt, openStates: !!env.OPENSTATES_API_KEY, errors };
}
