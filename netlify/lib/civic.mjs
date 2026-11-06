// Chelsea civic data: upcoming public meetings and changes on the city's key pages (from chelseama.gov),
// and Chelsea's state legislators with their latest bills (Open States, free key).
import { getJSON } from "./core.mjs";
import { ckanRows } from "./ckan.mjs";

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
export const KEYWORDS = ["Prattville", "Washington Ave", "Garfield Ave", "Broadway", "rent", "zoning", "budget", "snow emergency", "tax rate", "bike lane", "parking", "Silver Line", "Route 1"];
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
  const pages = await Promise.all(PAGES.map((p) => settle(getText(fetchFn, p.url))));
  const pageState = {}, changed = [];
  let meetings = [], zoning = [], zSeen = {}, mentions = [], mSeen = {};
  const KW = keywordList(env);
  PAGES.forEach((p, i) => {
    const r = pages[i], old = (P.pages || {})[p.id];
    if (!r.ok) { if (p.id !== "council-old") errors.push(p.name + ": " + r.err); if (old) pageState[p.id] = old; return; }
    const text = htmlToText(r.v); const h = hash(text);
    pageState[p.id] = { name: p.name, url: p.url, hash: h, checked: new Date(now).toISOString(), changed: old && old.hash !== h ? new Date(now).toISOString() : old ? old.changed : null, chars: text.length };
    if (old && old.hash !== h) changed.push({ id: p.id, name: p.name, url: p.url });
    if (p.meetings) meetings = meetings.concat(findMeetings(text, now, p.url));
    const z = findZoning(text, P.zSeen || {}, now, p.url); zoning = zoning.concat(z.items); Object.assign(zSeen, z.seen);
    const mm = findMentions(text, KW, P.mSeen || {}, now, p.url, p.name); mentions = mentions.concat(mm.items); Object.assign(mSeen, mm.seen);
  });
  // mentions: newest first, kept 30 days after first seen; pages that failed this time keep their old ones
  for (const [k, v] of Object.entries(P.mSeen || {})) if (!mSeen[k] && now - v < 30 * 864e5 && PAGES.some((p, i) => !pages[i].ok && k.startsWith(p.name + "|"))) mSeen[k] = v;
  const mk = new Set();
  mentions = mentions.concat((P.mentions || []).filter((m) => PAGES.some((p, i) => !pages[i].ok && p.name === m.page)))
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
  return { t: new Date(now).toISOString(), keywords: KW, mentions, mSeen, zoning, zSeen, permits, permitsAt, meetings: meetings.length ? meetings : (P.meetings || []).filter((m) => m.t > now - 864e5), pages: pageState, changed, legislators, bills, osAt, openStates: !!env.OPENSTATES_API_KEY, errors };
}
