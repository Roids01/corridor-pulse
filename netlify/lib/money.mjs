// Campaign money for each councillor, from the state's Office of Campaign and Political Finance (OCPF, public,
// no key). The filer is found by name among candidates (or set by hand: OCPF_IDS in Netlify, a JSON object like
// {"Todd Taylor": 12345}); contributions come from OCPF's text export for that filer. Only totals are kept.
export const OCPF_API = "https://api.ocpf.us", OCPF_WEB = "https://www.ocpf.us";
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z ,.-]/g, " ").replace(/\s+/g, " ").trim();
export function pickFiler(list, name) {
  const L = (Array.isArray(list) ? list : (list && (list.items || list.filers || list.results)) || []);
  const parts = norm(name).split(" "), last = parts[parts.length - 1], first = parts[0];
  const cand = L.map((f) => ({ id: f.cpfId || f.cpfID || f.id, n: norm(f.filerName || f.name || ""), where: norm((f.office || "") + " " + (f.district || "") + " " + (f.city || f.municipality || "")) }))
    .filter((f) => f.id && f.n.split(/[ ,]+/).includes(last));
  const score = (f) => (f.where.includes("chelsea") ? 4 : 0) + (/council/.test(f.where) ? 2 : 0) + (f.n.includes(first) ? 3 : 0);
  const best = cand.sort((a, b) => score(b) - score(a))[0];
  return best && score(best) >= 5 ? +best.id : null;
}
// OCPF's text export: tab-separated, a header row, one contribution per line
export function parseContribs(txt, now = Date.now()) {
  const rows = String(txt || "").split(/\r?\n/).filter((l) => l.trim()); if (rows.length < 2) return { n: 0 };
  const H = rows[0].split("\t").map((h) => h.trim().toLowerCase()), col = (re) => H.findIndex((h) => re.test(h));
  const iD = col(/^date/), iA = col(/amount/), iC = col(/^city/), iS = col(/^state/);
  if (iD < 0 || iA < 0) return { n: 0, error: "unexpected columns" };
  const yearAgo = now - 365 * 864e5, all = [];
  for (const r of rows.slice(1)) { const c = r.split("\t"), d = Date.parse(c[iD]), a = parseFloat(String(c[iA] || "").replace(/[$,]/g, "")); if (!isFinite(a) || !isFinite(d)) continue; all.push({ d, a, city: iC >= 0 ? norm(c[iC]) : "", st: iS >= 0 ? String(c[iS] || "").trim().toUpperCase() : "" }); }
  const yr = all.filter((x) => x.d >= yearAgo), sum = (L) => Math.round(L.reduce((s, x) => s + x.a, 0)), med = (L) => { const v = L.map((x) => x.a).sort((a, b) => a - b); return v.length ? Math.round(v[Math.floor(v.length / 2)]) : null; };
  return { n: all.length, total: sum(all), since: all.length ? new Date(Math.min(...all.map((x) => x.d))).toISOString().slice(0, 10) : null, last: all.length ? new Date(Math.max(...all.map((x) => x.d))).toISOString().slice(0, 10) : null,
    year: { n: yr.length, total: sum(yr), median: med(yr), largest: yr.length ? Math.round(Math.max(...yr.map((x) => x.a))) : null, chelsea: yr.length ? Math.round((100 * sum(yr.filter((x) => x.city === "chelsea"))) / Math.max(1, sum(yr))) : null, outOfState: yr.length ? Math.round((100 * sum(yr.filter((x) => x.st && x.st !== "MA"))) / Math.max(1, sum(yr))) : null } };
}
// a few councillors per run (oldest first), so each run stays short; every councillor is refreshed within a week
export async function collectMoney(fetchFn, council, prev = {}, env = {}, now = Date.now(), perRun = 3) {
  const M = { ...((prev && prev.members) || {}) }, errors = [];
  let fixed = {}; try { fixed = JSON.parse(env.OCPF_IDS || "{}"); } catch (e) { errors.push("OCPF_IDS is not valid JSON"); }
  const todo = (council || []).filter((c) => !M[c.name] || now - Date.parse(M[c.name].t) > 6 * 864e5).slice(0, perRun);
  for (const c of todo) {
    const rec = { t: new Date(now).toISOString(), id: fixed[c.name] || (M[c.name] && M[c.name].id) || null };
    try {
      if (!rec.id) { const r = await fetchFn(`${OCPF_API}/filers/listings/C?searchPhrase=${encodeURIComponent(c.name.split(" ").pop())}`, { signal: AbortSignal.timeout(8000), headers: { Accept: "application/json" } }); if (!r.ok) throw new Error("search HTTP " + r.status); rec.id = pickFiler(await r.json(), c.name); }
      if (rec.id) { const r = await fetchFn(`${OCPF_WEB}/ReportData/GetTextOutput?1=1&searchTypeCategory=A&filerCpfId=${rec.id}&sortField=Date&sortDirection=ASC`, { signal: AbortSignal.timeout(10000) }); if (!r.ok) throw new Error("contributions HTTP " + r.status); rec.sum = parseContribs(await r.text(), now); }
    } catch (e) { errors.push("ocpf " + c.name + ": " + e.message); if (M[c.name]) { rec.sum = M[c.name].sum; rec.id = rec.id || M[c.name].id; } }
    M[c.name] = rec;
  }
  return { t: new Date(now).toISOString(), members: M, errors };
}
