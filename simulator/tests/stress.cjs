// Long-horizon stress test: policy scenarios x seeds x 20 years (monthly), looking for states that should never happen.
// Run with: npm run test:stress            (4 core scenarios x 5 seeds, about 9 minutes)
//           SWEEP=1 npm run test:stress    (the core scenarios plus risky policy pairs: the nightly sweep)
//           ONLY=climate_shock npm run test:stress   (one scenario; the nightly workflow runs one per job)
//           PLACE=gb MONTHS=120 SEEDS=1,2 npm run test:stress   (PLACE overrides every scenario's own map)
// Levers that only work on a map of towns (mbta3a, override: zoning and Prop 2½ are town powers) need place: "gb";
// a scenario that sets them on the corridor is refused, so it can't silently test nothing.
// A failure prints the scenario, seed and month: the same three always reproduce it exactly.
const { S, PLACES } = require("./helpers.cjs");
const { stepLedger } = require("./money.cjs");

const PLACE_ENV = process.env.PLACE;
const TOWN_ONLY = ["mbta3a", "override"];
const TICKS = +(process.env.MONTHS || 240);
const SEEDS = (process.env.SEEDS || "101,202,303,404,505").split(",").map(Number);
const STUCK = 24; // months a neighborhood can sit at 0% or 100% vacancy before it's flagged
const MONEY_TOL = 1e-6; // of the month's GDP: how far the books may be off from rounding alone (same as the unit test)

// storms: a big storm plus a coastal flood every 18 months, on top of rising seas
const storms = (M, t) => { if (t % 18 === 9) { S.applyShock(M, "storm"); S.applyShock(M, "flood"); } };

const CORE = [
  { name: "baseline", P: {} },
  { name: "rent_cap_no_zoning", P: { rentcap: true, mbta3a: false } },
  { name: "max_transit_high_tax", place: "gb", P: { freeFares: true, override: true } },
  { name: "climate_shock", P: { seas: true, seawall: false }, each: storms },
];
// risky combinations for the nightly sweep: levers that pull against each other
const PAIRS = [
  { name: "rent_cap_and_zoning", place: "gb", P: { rentcap: true, mbta3a: true } },
  { name: "rent_cap_counsel_vouchers", P: { rentcap: true, counsel: true, vouchers: true } },
  { name: "climate_with_seawall", P: { seas: true, seawall: true }, each: storms },
  { name: "climate_rent_cap", P: { seas: true, seawall: false, rentcap: true }, each: storms },
  { name: "remote_work_convert", P: { remote: true, convert: true } },
  { name: "remote_work_override", place: "gb", P: { remote: true, override: true } },
  { name: "transit_all_in", place: "gb", P: { freeFares: true, busLanes: true, mbta3a: true, override: true } },
  { name: "high_tax_ubi", P: { incomeTax: 25, ubi: 20 } }, // ubi is a percent of the average monthly wage (the page allows 0-50)
  { name: "austerity", P: { gov: 12, benefit: 20, auto: false, rate: 6 } },
  { name: "mid_run_whiplash", P: {}, each: (M, t, P) => { // flip levers mid-run, then hit transit
    if (t === 60) Object.assign(P, { rentcap: true, mbta3a: false, freeFares: true });
    if (t === 120) { Object.assign(P, { rentcap: false, freeFares: false }); S.applyShock(M, "orange"); S.applyShock(M, "red"); }
    if (t === 180) S.applyShock(M, "slump");
  } },
];
let SCENARIOS = process.env.SWEEP ? CORE.concat(PAIRS) : CORE;
if (process.env.ONLY) SCENARIOS = CORE.concat(PAIRS).filter((s) => process.env.ONLY.split(",").includes(s.name));
if (!SCENARIOS.length) { console.error(`No scenario named ${process.env.ONLY}`); process.exit(1); }

const fail = (tag, msg) => { console.error(`FAIL [${tag}]: ${msg}`); process.exit(1); };
const warns = [];
const warn = (msg) => { warns.push(msg); console.warn("WARN " + msg); };
const t0 = Date.now(), rows = [];

for (const sc of SCENARIOS) {
  const PLACE = PLACE_ENV || sc.place || "corridor";
  const noop = PLACE === "corridor" || PLACE === "simple" ? TOWN_ONLY.filter((k) => sc.P[k]) : [];
  if (noop.length) { console.error(`CONFIG [${sc.name}]: ${noop.join(", ")} do nothing on the ${PLACE} map; run it with place: "gb"`); process.exit(1); }
  for (const seed of SEEDS) {
    const P = Object.assign({}, S.DEFAULTS, sc.P);
    const M = S.newModel(Object.assign({ seed }, PLACES[PLACE]()));
    const built = () => M.builtAll || 0;
    const stuck = new Map(); // zone id -> months in a row at 0% or 100% vacancy
    const W = Math.min(60, TICKS); // the last five years, or the whole run if shorter
    let builtAt = 0, starts = 0;
    const stuckMax = new Map(); // zone id -> longest run of months at 0% or 100% vacancy

    for (let t = 0; t < TICKS; t++) {
      if (sc.each) sc.each(M, t, P);
      // only step() is measured: shocks and lever changes in sc.each happen between steps, outside the books
      const r = stepLedger(S, M, P);
      const tag = `${sc.name} | seed=${seed} | month=${t}`;

      // Hard invariants: these are bugs
      // money is conserved: the month's change in all the money in the economy equals the money that crossed the border (tests/money.cjs)
      if (!(Math.abs(r.leftover) <= MONEY_TOL * Math.max(1, Math.abs(r.ngdp))))
        fail(tag, `money appeared or vanished: leftover ${r.leftover} (${(r.leftover / r.ngdp).toExponential(2)} of the month's GDP ${r.ngdp.toFixed(1)}; border flow ${r.border.toFixed(2)})`);
      if (!M.hh.length) fail(tag, "no households left");
      for (const k in M.hist) { const v = M.hist[k].at(-1); if (v !== undefined && !(typeof v === "number" && Number.isFinite(v))) fail(tag, `hist.${k} is ${v}`); }
      for (const z of M.zones || []) {
        if (z.vacancy !== undefined && (!(z.vacancy >= 0) || z.vacancy > 1)) fail(tag, `vacancy ${z.vacancy} in ${z.id}`);
        if (!(Number.isFinite(z.units) && z.units > 0)) fail(tag, `units ${z.units} in ${z.id}`);
        // projects left in permitting or construction after a month always have time left (a finished one is removed the same month)
        for (const p of z.permits || []) if (!(Number.isInteger(p.m) && p.m >= 1 && p.m <= 60) || !(p.fl > 0)) fail(tag, `broken permit ${JSON.stringify(p)} in ${z.id}`);
        for (const b of z.pipe || []) if (typeof b !== "object" || !(Number.isInteger(b.m) && b.m >= 1 && b.m <= 12) || !(b.fl > 0)) fail(tag, `broken construction ${JSON.stringify(b)} in ${z.id}`);
        if (z.levy !== undefined && !(Number.isFinite(z.levy) && z.levy >= 0)) fail(tag, `levy ${z.levy} in ${z.id}`);
        if (z.rentU !== undefined && !(z.rentU > 0 && Number.isFinite(z.rentU))) fail(tag, `rent ${z.rentU} in ${z.id}`);
        // vacancy traps: a market stuck completely full or completely empty for two years
        // (a place simulated with fewer than 50 homes, like Longwood's 4 or most suburbs on the Greater Boston map, has one or two empty
        // homes at normal vacancy, so "completely full" happens by chance: too small to judge)
        const trap = z.units >= 50 && z.vacancy !== undefined && (z.vacancy === 0 || z.vacancy >= 0.999);
        const n = trap ? (stuck.get(z.id) || 0) + 1 : 0; stuck.set(z.id, n);
        if (n > (stuckMax.get(z.id) || 0)) stuckMax.set(z.id, n);
      }
      if (t === TICKS - W - 1) builtAt = built();
      if (t >= TICKS - W) starts += (M.lastBuilt && M.lastBuilt.started) || 0;
    }

    const done5 = built() - builtAt;
    const stuckZones = [...stuckMax].filter(([, n]) => n >= STUCK).sort((a, b) => b[1] - a[1]);
    const ratio = M.hh.length / M.nh0;
    const u = M.hist.unemp.slice(-12).reduce((a, b) => a + b, 0) / 12;
    const vac = M.zones ? M.zones.reduce((a, z) => a + (z.vacancy || 0), 0) / M.zones.length : 0;
    rows.push({ scenario: sc.name, place: PLACE, seed, pop: ratio.toFixed(2), unemp: u.toFixed(1) + "%", vacancy: (vac * 100).toFixed(1) + "%", starts, done: done5, stuck: stuckZones.map(([id, n]) => `${id} ${n}`).join(", ") || "-" });

    // Believability checks: warnings to look at, not failures
    const id = `[${sc.name} | seed=${seed}]`;
    if (starts === 0 && done5 === 0) warn(`${id}: housing market froze (nothing started or finished in the last ${W} months)`);
    for (const [zid, n] of stuckZones) warn(`${id}: ${zid} sat at 0% or 100% vacancy for ${n} months running`);
    if (ratio < 0.7 || ratio > 1.4) warn(`${id}: population drifted to ${ratio.toFixed(2)}x`);
    if (u > 15) warn(`${id}: unemployment ${u.toFixed(1)}%`);
  }
}
console.table(rows);
console.log(`(starts and done: buildings started and homes finished in the last ${Math.min(60, TICKS)} months)`);
console.log(`${warns.length ? warns.length + " warning(s); " : ""}all stress tests passed (${rows.length} runs x ${TICKS} months) in ${((Date.now() - t0) / 1000).toFixed(0)}s.`);
if (process.env.STRICT && warns.length) process.exit(2);
