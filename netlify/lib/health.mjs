// Source health: every collector run is logged (when, and which sources failed), so the status page can show
// 24 hours of history for each source. A source that fails three runs in a row (and for at least two hours), or
// stays down for 12 hours, sends one alert; coming back sends another. Jobs that run once a day, week or month pass
// { immediate: true } so their first failure alerts right away (three failures in a row would take days or weeks).
export const KEEP_RUNS = 200;
const nameOf = (e) => { const m = /^([^:]{2,40}):/.exec(String(e)); return (m ? m[1] : String(e).split(" ")[0]).trim().toLowerCase(); };
export function addRun(doc, t, errors, now = Date.parse(t), { immediate = false } = {}) {
  const D = { runs: [...((doc && doc.runs) || [])], down: { ...((doc && doc.down) || {}) } };
  const errs = (errors || []).map((e) => String(e).slice(0, 90));
  D.runs.push({ t, e: errs }); if (D.runs.length > KEEP_RUNS) D.runs = D.runs.slice(-KEEP_RUNS);
  D.runs = D.runs.filter((r) => now - Date.parse(r.t) < 3 * 864e5);
  const failing = new Set(errs.map(nameOf)), alerts = [];
  for (const n of failing) { const d = D.down[n] || { since: t, alerted: false, n: 0 }; D.down[n] = d; d.n = (d.n || 0) + 1;
    const age = now - Date.parse(d.since);
    if (!d.alerted && (immediate || (d.n >= 3 && age >= 2 * 36e5) || age >= 12 * 36e5)) { d.alerted = true; alerts.push({ name: n, since: d.since, err: errs.find((e) => nameOf(e) === n) }); } }
  const back = [];
  for (const n of Object.keys(D.down)) if (!failing.has(n)) { if (D.down[n].alerted) back.push(n); delete D.down[n]; }
  return { doc: D, alerts, back };
}
// the last 24 hours for the status page
export function recent(doc, now = Date.now()) { return ((doc && doc.runs) || []).filter((r) => now - Date.parse(r.t) < 24 * 36e5); }

export async function recordHealth(store, key, t, errors, fetchFn = fetch, opts = {}) {
  try {
    const k = "health-" + key, { doc, alerts, back } = addRun(await store.get(k, { type: "json" }), t, errors, Date.parse(t), opts);
    await store.setJSON(k, doc);
    if (alerts.length || back.length) {
      const { sendAlerts } = await import("./notify.mjs");
      const ev = alerts.map((a) => ({ id: "status:" + key + ":" + a.name, t, kind: "status", sev: "crit", title: "Source failing: " + a.name + " (" + key + ")", detail: a.err || "", link: "/status.html" }))
        .concat(back.map((n) => ({ id: "status-ok:" + key + ":" + n, t, kind: "status", sev: "warn", title: "Source back: " + n, detail: "", link: "/status.html" })));
      await sendAlerts(fetchFn, ev, { ...process.env, NTFY_LEVEL: "warn" });
    }
  } catch (e) { console.log("health:", e.message); }
}

// The watchdog: a collector that stops running at all logs nothing, so check each one's last run against its schedule.
export const EXPECT = { latest: 60, "ais-status": 30, local: 20, home: 20, world: 30, shipping: 60, civic: 180, countries: 1440, "civic-summarize": 60 }; // minutes between runs
export function staleCollectors(lastRuns, state = {}, now = Date.now(), factor = 3) {
  // A collector with no runs on record yet (one just added) gets the same grace period, counted from when the watchdog
  // first noticed it, so a new deploy doesn't raise a false "stopped" alert before the collector's first run.
  const S = { ...state }, seen = { ...(state._seen || {}) }, alerts = [], back = [];
  for (const [k, every] of Object.entries(EXPECT)) {
    const t = lastRuns[k], wait = Math.max(every * factor, every + 30) * 6e4;
    if (t) delete seen[k]; else if (!seen[k]) seen[k] = new Date(now).toISOString();
    const late = t ? now - Date.parse(t) > wait : now - Date.parse(seen[k]) > wait;
    if (late && !S[k]) { S[k] = new Date(now).toISOString(); alerts.push({ key: k, last: t || null }); }
    else if (!late && S[k]) { delete S[k]; back.push(k); }
  }
  if (Object.keys(seen).length) S._seen = seen; else delete S._seen;
  return { state: S, alerts, back };
}
