// Private usage counts: per day, per page, how many views and how often each panel was seen. No cookies,
// no IDs, no IP addresses are stored: just counters, kept for 60 days.
export const PAGE_RE = /^\/[a-z0-9/._-]{0,48}$/i, EV_RE = /^(view|panel:[a-z0-9_-]{1,40})$/i;
export function addHit(doc, page, ev, day, keep = 60) {
  if (!PAGE_RE.test(page || "") || !EV_RE.test(ev || "")) return null;
  const D = { ...((doc && doc.d) || {}) }, today = { ...(D[day] || {}) }, pg = { ...(today[page] || {}) };
  if (!(ev in pg) && Object.keys(pg).length >= 120) return null; // a page can't grow without limit
  if (!(page in today) && Object.keys(today).length >= 60) return null;
  pg[ev] = (pg[ev] || 0) + 1; today[page] = pg; D[day] = today;
  const days = Object.keys(D).sort().slice(-keep);
  return { d: Object.fromEntries(days.map((k) => [k, D[k]])) };
}
// totals over the last n days: pages by views, and for each page its panels by how often they were seen
export function summarize(doc, n = 30, now = Date.now()) {
  const cut = new Date(now - n * 864e5).toISOString().slice(0, 10), P = {};
  for (const [day, pages] of Object.entries((doc && doc.d) || {})) { if (day < cut) continue;
    for (const [page, evs] of Object.entries(pages)) { const p = (P[page] = P[page] || { views: 0, panels: {} });
      for (const [ev, c] of Object.entries(evs)) { if (ev === "view") p.views += c; else p.panels[ev.slice(6)] = (p.panels[ev.slice(6)] || 0) + c; } } }
  return Object.entries(P).map(([page, p]) => ({ page, views: p.views, panels: Object.entries(p.panels).map(([id, c]) => ({ id, seen: c, share: p.views ? Math.round((100 * c) / p.views) : 0 })).sort((a, b) => b.seen - a.seen) })).sort((a, b) => b.views - a.views);
}
