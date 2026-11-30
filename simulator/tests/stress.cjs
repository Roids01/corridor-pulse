// Long-horizon stress test: policy scenarios x seeds x 20 years (monthly), looking for states that should never happen.
// Run with: npm run test:stress            (4 core scenarios x 5 seeds on the corridor, about 7 minutes)
//           SWEEP=1 npm run test:stress    (the core scenarios plus risky policy pairs: the nightly sweep)
//           ONLY=climate_shock npm run test:stress   (one scenario; the nightly workflow runs one per job)
//           PLACE=gb MONTHS=120 SEEDS=1,2 npm run test:stress
// A failure prints the scenario, seed and month: the same three always reproduce it exactly.
const { S, PLACES } = require("./helpers.cjs");

const PLACE = process.env.PLACE || "corridor";
const TICKS = +(process.env.MONTHS || 240);
const SEEDS = (process.env.SEEDS || "101,202,303,404,505").split(",").map(Number);
const STUCK = 24; // months a neighborhood can sit at 0% or 100% vacancy before it's flagged

// storms: a big storm plus a coastal flood every 18 months, on top of rising seas
const storms = (M, t) => { if (t % 18 === 9) { S.applyShock(M, "storm"); S.applyShock(M, "flood"); } };

const CORE = [
  { name: "baseline", P: {} },
  { name: "rent_cap_no_zoning", P: { rentcap: true, mbta3a: false } },
  { name: "max_transit_high_tax", P: { freeFares: true, override: true } },
  { name: "climate_shock", P: { seas: true, seawall: false }, each: storms },
];
// risky combinations for the nightly sweep: levers that pull against each other
const PAIRS = [
  { name: "rent_cap_and_zoning", P: { rentcap: true, mbta3a: true } },
  { name: "rent_cap_counsel_vouchers", P: { rentcap: true, counsel: true, vouchers: true } },
  { name: "climate_with_seawall", P: { seas: true, seawall: true }, each: storms },
  { name: "climate_rent_cap", P: { seas: true, seawall: false, rentcap: true }, each: storms },
  { name: "remote_work_convert", P: { remote: true, convert: true } },
  { name: "remote_work_override", P: { remote: true, override: true } },
  { name: "transit_all_in", P: { freeFares: true, busLanes: true, mbta3a: true, override: true } },
  { name: "high_tax_ubi", P: { incomeTax: 25, ubi: 500 } },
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
  for (const seed of SEEDS) {
    const P = Object.assign({}, S.DEFAULTS, sc.P);
    const M = S.newModel(Object.assign({ seed }, PLACES[PLACE]()));
    const built = () => M.builtAll || 0;
    const stuck = new Map(); // zone id -> months in a row at 0% or 100% vacancy
    let builtAt15 = 0, worstStuck = 0, worstZone = "";

    for (let t = 0; t < TICKS; t++) {
      if (sc.each) sc.each(M, t, P);
      S.step(M, P);
      const tag = `${sc.name} | seed=${seed} | month=${t}`;

      // Hard invariants: these are bugs
      if (!M.hh.length) fail(tag, "no households left");
      for (const k in M.hist) { const v = M.hist[k].at(-1); if (v !== undefined && !Number.isFinite(+v)) fail(tag, `hist.${k} is ${v}`); }
      for (const z of M.zones || []) {
        if (z.vacancy !== undefined && (!(z.vacancy >= 0) || z.vacancy > 1)) fail(tag, `vacancy ${z.vacancy} in ${z.id}`);
        if (!(z.units >= 0)) fail(tag, `units ${z.units} in ${z.id}`);
        for (const p of z.permits || []) if (!(p.m >= 0) || !(p.fl > 0)) fail(tag, `broken permit ${JSON.stringify(p)} in ${z.id}`);
        if (z.levy !== undefined && !Number.isFinite(z.levy)) fail(tag, `levy ${z.levy} in ${z.id}`);
        if (z.rentU !== undefined && !(z.rentU > 0 && Number.isFinite(z.rentU))) fail(tag, `rent ${z.rentU} in ${z.id}`);
        // vacancy traps: a market stuck completely full or completely empty for two years
        // (a neighborhood simulated with fewer than 20 homes, like Longwood's 4, flips between 0% and 25% on one move: too small to judge)
        const trap = z.units >= 20 && z.vacancy !== undefined && (z.vacancy === 0 || z.vacancy >= 0.999);
        const n = trap ? (stuck.get(z.id) || 0) + 1 : 0; stuck.set(z.id, n);
        if (n > worstStuck) { worstStuck = n; worstZone = z.id; }
      }
      if (t === TICKS - 61) builtAt15 = built();
    }

    const starts5 = built() - builtAt15;
    const ratio = M.hh.length / M.nh0;
    const u = M.hist.unemp.slice(-12).reduce((a, b) => a + b, 0) / 12;
    const vac = M.zones ? M.zones.reduce((a, z) => a + (z.vacancy || 0), 0) / M.zones.length : 0;
    rows.push({ scenario: sc.name, seed, pop: ratio.toFixed(2), unemp: u.toFixed(1) + "%", vacancy: (vac * 100).toFixed(1) + "%", starts5, stuck: worstStuck ? `${worstStuck} (${worstZone})` : 0 });

    // Believability checks: warnings to look at, not failures
    const id = `[${sc.name} | seed=${seed}]`;
    if (starts5 === 0) warn(`${id}: housing market froze (no homes finished in the last 5 years)`);
    if (worstStuck >= STUCK) warn(`${id}: ${worstZone} sat at 0% or 100% vacancy for ${worstStuck} months running`);
    if (ratio < 0.7 || ratio > 1.4) warn(`${id}: population drifted to ${ratio.toFixed(2)}x`);
    if (u > 15) warn(`${id}: unemployment ${u.toFixed(1)}%`);
  }
}
console.table(rows);
console.log(`${warns.length ? warns.length + " warning(s); " : ""}all stress tests passed (${PLACE}, ${rows.length} runs x ${TICKS} months) in ${((Date.now() - t0) / 1000).toFixed(0)}s.`);
if (process.env.STRICT && warns.length) process.exit(2);
