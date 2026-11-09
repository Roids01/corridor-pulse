// Source health: every collector run is logged (when, and which sources failed), so the status page can show
// 24 hours of history for each source. A source that fails three runs in a row (and for at least two hours), or
// stays down for 12 hours, sends one alert; coming back sends another.
export const KEEP_RUNS = 200;
const nameOf = (e) => { const m = /^([^:]{2,40}):/.exec(String(e)); return (m ? m[1] : String(e).split(" ")[0]).trim().toLowerCase(); };
export function addRun(doc, t, errors, now = Date.parse(t)) {
  const D = { runs: [...((doc && doc.runs) || [])], down: { ...((doc && doc.down) || {}) } };
  const errs = (errors || []).map((e) => String(e).slice(0, 90));
  D.runs.push({ t, e: errs }); if (D.runs.length > KEEP_RUNS) D.runs = D.runs.slice(-KEEP_RUNS);
  D.runs = D.runs.filter((r) => now - Date.parse(r.t) < 3 * 864e5);
  const failing = new Set(errs.map(nameOf)), alerts = [];
  for (const n of failing) { const d = D.down[n] || { since: t, alerted: false, n: 0 }; D.down[n] = d; d.n = (d.n || 0) + 1;
    const age = now - Date.parse(d.since);
    if (!d.alerted && ((d.n >= 3 && age >= 2 * 36e5) || age >= 12 * 36e5)) { d.alerted = true; alerts.push({ name: n, since: d.since, err: errs.find((e) => nameOf(e) === n) }); } }
  const back = [];
  for (const n of Object.keys(D.down)) if (!failing.has(n)) { if (D.down[n].alerted) back.push(n); delete D.down[n]; }
  return { doc: D, alerts, back };
}
// the last 24 hours for the status page
export function recent(doc, now = Date.now()) { return ((doc && doc.runs) || []).filter((r) => now - Date.parse(r.t) < 24 * 36e5); }

export async function recordHealth(store, key, t, errors, fetchFn = fetch) {
  try {
    const k = "health-" + key, { doc, alerts, back } = addRun(await store.get(k, { type: "json" }), t, errors);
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
export const EXPECT = { latest: 60, "ais-status": 15, local: 10, home: 10, world: 15, shipping: 60, civic: 180, countries: 1440 }; // minutes between runs
export function staleCollectors(lastRuns, state = {}, now = Date.now(), factor = 3) {
  const S = { ...state }, alerts = [], back = [];
  for (const [k, every] of Object.entries(EXPECT)) {
    const t = lastRuns[k], late = !t || now - Date.parse(t) > Math.max(every * factor, every + 30) * 6e4;
    if (late && !S[k]) { S[k] = new Date(now).toISOString(); alerts.push({ key: k, last: t || null }); }
    else if (!late && S[k]) { delete S[k]; back.push(k); }
  }
  return { state: S, alerts, back };
}
