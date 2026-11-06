// Daily rollups kept for ten years, so trends can reach back months and seasons (the hourly history keeps 31 days).
const KEEP_DAYS = 3650;
const dayOf = (t) => new Date(Date.parse(t) - 5 * 36e5).toISOString().slice(0, 10); // Boston standard time is close enough for a day key
const max = (a) => (a.length ? Math.max(...a) : null), avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
const nums = (rows, k) => rows.map((r) => r[k]).filter((v) => v != null && isFinite(v));

export function dailyRow(day, hourly, extra = {}) {
  const rows = (hourly || []).filter((r) => r && r.t && dayOf(r.t) === day);
  const r = { d: day, n: rows.length, ta: max(nums(rows, "ta")), nws: max(nums(rows, "nws")), aqi: max(nums(rows, "aqi")), qc: max(nums(rows, "qc")), qm: max(nums(rows, "qm")), kp: max(nums(rows, "kp")), cv: avg(nums(rows, "cv")) };
  if (r.cv != null) r.cv = Math.round(r.cv * 1000) / 1000;
  for (const [k, v] of Object.entries(extra)) if (v != null && isFinite(v)) r[k] = Math.round(v * 100) / 100;
  return r;
}
export function upsertDaily(list, row) {
  const out = (Array.isArray(list) ? list : []).filter((r) => r && r.d !== row.d);
  out.push(row); out.sort((a, b) => (a.d < b.d ? -1 : 1));
  return out.slice(-KEEP_DAYS);
}
export const todayKey = (t) => dayOf(t);
