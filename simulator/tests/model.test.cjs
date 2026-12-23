// Run with: npm run test:sim   (or: node --test simulator/tests/)
const test = require("node:test");
const assert = require("node:assert/strict");
const { S, run, mean, PLACES } = require("./helpers.cjs");

const after = (M, k) => M.hist.unemp.slice(k);

test("each place settles into a believable economy", () => {
  for (const [place, months] of [["simple", 180], ["corridor", 180], ["gb", 120]]) {
    const M = run(place, { seed: 3, months });
    const u = mean(after(M, 36)), infl = mean(M.hist.infl.slice(36));
    assert.ok(u > 1 && u < 14, `${place}: unemployment ${u.toFixed(1)}% should be between 1% and 14%`);
    assert.ok(infl > -4 && infl < 10, `${place}: inflation ${infl.toFixed(1)}% should be between -4% and 10%`);
    assert.ok(M.hist.gdp.every(Number.isFinite), `${place}: output stays finite`);
  }
});

test("population changes slowly and households have ages, children and retirees", () => {
  const M = run("corridor", { seed: 5, months: 120 });
  const ratio = M.hh.length / M.nh0, retired = M.hh.filter((h) => h.ret).length / M.hh.length;
  assert.ok(ratio > 0.85 && ratio < 1.2, `population ratio ${ratio.toFixed(2)}`);
  assert.ok(retired > 0.12 && retired < 0.4, `retired share ${retired.toFixed(2)}`);
  assert.ok(M.hh.every((h) => h.age >= 17 && h.age < 110 && Array.isArray(h.kids)));
  assert.ok((M.arrivals || 0) > 0, "some newcomers arrive");
  assert.equal(new Set(M.hh.map((h) => h.uid)).size, M.hh.length, "household ids are unique");
  assert.ok(M.hh.every((h, i) => h.id === i), "array positions are kept in step");
});

test("the same seed and the same events give the same economy", () => {
  const events = (M, t, P) => { if (t === 20) { P.seas = true; S.applyShock(M, "blue"); } if (t === 40) S.applyShock(M, "flood"); };
  const a = run("corridor", { seed: 11, months: 60, each: events });
  const b = run("corridor", { seed: 11, months: 60, each: events });
  assert.deepEqual(a.hist.unemp, b.hist.unemp);
  assert.equal(a.hist.gdp.at(-1), b.hist.gdp.at(-1));
});

test("copies of an economy never share state with the original", () => {
  const solo = run("corridor", { seed: 7, months: 50 });
  const M = S.newModel(Object.assign({ seed: 7 }, require("./helpers.cjs").PLACES.corridor()));
  const P = Object.assign({}, S.DEFAULTS);let copies = [];
  for (let t = 0; t < 50; t++) {
    if (t === 20) { copies = [S.cloneModel(M), S.cloneModel(M)]; copies[1].seed ^= 99; S.applyShock(copies[0], "flood"); }
    S.step(M, P); for (const c of copies) S.step(c, P);
  }
  assert.deepEqual(M.hist.unemp, solo.hist.unemp, "stepping copies must not disturb the original");
});

test("a saved economy restores and keeps running", () => {
  const M = run("gb", { seed: 2, months: 30 });
  const back = S.deserialize(JSON.parse(JSON.stringify(S.serialize(M, true))));
  assert.equal(back.hh.length, M.hh.length);
  assert.equal(back.firms.length, M.firms.length);
  assert.ok(back.hh.every((h) => typeof h.age === "number" && typeof h.uid === "number"));
  const P = Object.assign({}, S.DEFAULTS);
  for (let t = 0; t < 12; t++) S.step(back, P);
  assert.ok(Number.isFinite(back.hist.gdp.at(-1)));
});

test("saves from before ages and industries still load", () => {
  const M = run("simple", { seed: 4, months: 24 });
  const o = JSON.parse(JSON.stringify(S.serialize(M, true)));
  for (const k of ["age", "uid", "size0"]) delete o.hh[k];
  delete o.hh.kids; delete o.hh.ret; delete o.mix; delete o.hshare; o.v = 2; o.firms = o.firms.map((f) => f.slice(1, -1));
  const back = S.deserialize(o);
  const P = Object.assign({}, S.DEFAULTS);
  for (let t = 0; t < 6; t++) S.step(back, P);
  assert.ok(Number.isFinite(back.hist.gdp.at(-1)));
});

test("Shocks keep their months when added", () => {
  const sec = (id) => S.SECTORS.findIndex((x) => x.id === id);
  // each case: the shock, then [industry, its full length] for every sector hit it adds to export demand
  const cases = [["techbust", [["prof", 18]]], ["warrisk", [["prof", 12], ["air", 9], ["make", 9]]]];
  for (const [kind, hits] of cases) {
    const M = run("corridor", { seed: 5, months: 6 }), P = Object.assign({}, S.DEFAULTS);
    assert.equal((M.sshock || []).length, 0, "no other industry shocks are running");
    S.applyShock(M, kind);
    // right after it is added, every shock still has its full length
    for (const [id, months] of hits) {
      const x = M.sshock.find((s) => s.k === sec(id) && s.what.includes("exp"));
      assert.equal(x.months, months, `${kind}: ${id} starts with ${months} months`);
    }
    // count the steps in which each shock still changes demand
    const felt = hits.map(() => 0), longest = Math.max(...hits.map((h) => h[1]));
    for (let t = 0; t < longest + 3; t++) {
      S.step(M, P);
      hits.forEach(([id], i) => { if (M.sx.exp[sec(id)] !== 1) felt[i]++; });
    }
    hits.forEach(([id, months], i) => assert.equal(felt[i], months, `${kind}: ${id} shapes demand for exactly ${months} months`));
  }
});

// the name also contains "saved economy restores" so the test:quick pattern picks it up
test("Shocks keep their months through save and clone (a saved economy restores its shocks)", () => {
  const M = run("corridor", { seed: 5, months: 6 }), P = Object.assign({}, S.DEFAULTS);
  S.applyShock(M, "techbust");
  for (let t = 0; t < 4; t++) S.step(M, P);
  // a lasting shock (saved as -1) must come back as never-ending
  M.sshock.push({ k: 0, what: ["hh"], mult: 1.01, months: Infinity });
  // Array.from: the engine runs in its own context, so copy into this one before comparing
  const months = (X) => Array.from(X.sshock, (x) => x.months);
  const left = months(M);
  assert.ok(left.some((m) => isFinite(m) && m > 0), "a timed shock is still running");
  const copies = {
    clone: S.cloneModel(M),
    compact: S.deserialize(JSON.parse(JSON.stringify(S.serialize(M, true)))),
    full: S.deserialize(JSON.parse(JSON.stringify(S.serialize(M, false)))),
  };
  for (const [how, C] of Object.entries(copies)) {
    assert.deepEqual(months(C), left, `${how}: same months left as the original`);
    assert.equal(C.sshock.at(-1).months, Infinity, `${how}: a lasting shock stays never-ending`);
  }
  // the clone and the saved-and-loaded copy keep the same economy for another year
  const A = copies.clone, B = copies.full;
  for (let t = 0; t < 12; t++) { S.step(A, P); S.step(B, P); }
  assert.deepEqual(Array.from(B.hist.gdp), Array.from(A.hist.gdp), "the loaded copy's GDP matches the clone's");
  assert.deepEqual(months(B), months(A), "both copies' shocks run down together");
  assert.deepEqual(months(A), left.map((m) => m - 12), "a year later each shock has exactly 12 fewer months");
});

test("a saved economy restores the seawall", () => {
  const wall = Object.assign({}, S.DEFAULTS, { seawall: true });
  const roundTrips = (M) => ({
    compact: S.deserialize(JSON.parse(JSON.stringify(S.serialize(M, true)))),
    full: S.deserialize(JSON.parse(JSON.stringify(S.serialize(M, false)))),
  });
  // saved before the wall starts: turning the seawall on after loading starts it and takes four years
  const before = run("corridor", { seed: 6, months: 12 });
  assert.equal(before.wallStart, undefined, "the wall has not started yet");
  // an older save wrote an unset start as null; it must also load as "not started"
  const old = JSON.parse(JSON.stringify(S.serialize(before, true)));
  old.wallStart = null;
  const copies = Object.assign(roundTrips(before), { old: S.deserialize(old) });
  for (const [how, C] of Object.entries(copies)) {
    assert.equal(C.wallStart, undefined, `${how}: loads as not started`);
    S.step(C, wall);
    assert.equal(typeof C.wallStart, "number", `${how}: the wall starts once the seawall is on`);
    const start = C.wallStart;
    while (C.t - start < 47) { S.step(C, wall); assert.ok(!C.wallDone, `${how}: not finished before 48 months`); }
    S.step(C, wall); S.step(C, wall);
    assert.ok(C.wallDone, `${how}: finished after about four years`);
  }
  // saved mid-construction: the start month is kept and the wall finishes on the same month as the original
  const mid = run("corridor", { seed: 6, months: 30, P: { seawall: true } });
  assert.equal(typeof mid.wallStart, "number");
  assert.ok(!mid.wallDone, "still under construction");
  for (const [how, C] of Object.entries(roundTrips(mid))) {
    assert.equal(C.wallStart, mid.wallStart, `${how}: the start month is kept`);
    assert.ok(!C.wallDone, `${how}: still under construction after loading`);
  }
  const C = roundTrips(mid).full, done = (X) => { let n = 0; while (!X.wallDone && n < 60) { S.step(X, wall); n++; } return n; };
  assert.equal(done(C), done(mid), "the loaded wall finishes on the same month as the original");
});

test("a saved economy restores hospital names and the rent fund", () => {
  const P = Object.assign({}, S.DEFAULTS);
  const M = run("gb", { seed: 2, months: 3 });
  // Array.from: the engine runs in its own context, so copy into this one before comparing
  const names = (X) => Array.from(X.firms.filter((f) => f.name), (f) => [f.id, f.name, f.short, f.beds].join("|"));
  assert.ok(names(M).length > 0, "the place has named hospitals");
  // open the rent fund in the zone with the most renters already behind on rent, so someone needs it within the first year
  // (choosing the zone with the most renters stopped working once informal childcare pay reached neighbors: seed 2's first
  // help moved from month 8 to month 12, past the first-year check below)
  const zi = M.zones.map((z, i) => [M.hh.filter((h) => h.zone === i && h.renter && (h.arr || 0) >= 1).length, i]).sort((a, b) => b[0] - a[0])[0][1];
  M.zones[zi].rentFund = 1;
  assert.ok(M.hh.every((h) => h.rfT === undefined), "nobody has been helped yet");
  // an older save: no hospital names, and "never helped" written as 0
  const old = JSON.parse(JSON.stringify(S.serialize(M, true)));
  delete old.fname; old.v = 3; old.hh.rfT = old.hh.rfT.map((v) => (v < 0 ? 0 : v));
  const copies = {
    compact: S.deserialize(JSON.parse(JSON.stringify(S.serialize(M, true)))),
    full: S.deserialize(JSON.parse(JSON.stringify(S.serialize(M, false)))),
    old: S.deserialize(old),
  };
  const helped = (X) => X.hh.filter((h) => h.rfT !== undefined).length;
  const saved = names(M);
  for (let t = 0; t < 8; t++) S.step(M, P);
  assert.ok(M.t < 12 && helped(M) > 0, "the fund helps someone in the original's first year");
  for (const [how, C] of Object.entries(copies)) {
    if (how === "old") {
      // an older save is renamed the way initHealth does it; staff counts have shifted since month 0, so the
      // same hospitals come back, though not always on the same simulated employer
      const noId = (a) => a.map((s) => s.replace(/^\d+\|/, "")).sort();
      assert.deepEqual(noId(names(C)), noId(saved), "old: every hospital gets its real name back");
    } else assert.deepEqual(names(C), saved, `${how}: hospital names, short names and beds come back`);
    assert.equal(C.zones[zi].rentFund, 1, `${how}: the rent fund is still open`);
    assert.ok(C.hh.every((h) => h.rfT === undefined), `${how}: households never helped still count as never helped`);
    // still in the first year: households that were never helped can get help (a saved 0 used to block them until month 12)
    for (let t = 0; t < 8; t++) S.step(C, P);
    assert.ok(C.t < 12 && helped(C) > 0, `${how}: the fund helps households in the first year after loading`);
  }
});

test("shocks and policies move things the right way", () => {
  // an Orange Line shutdown makes commutes longer in the months that follow
  const base = run("corridor", { seed: 9, months: 40 });
  const shut = S.cloneModel(base), keep = S.cloneModel(base), P = Object.assign({}, S.DEFAULTS);
  S.applyShock(shut, "orange");
  const avgCommute = (M) => { const w = M.hh.filter((h) => h.emp !== null); return mean(w.map((h) => Math.min(150, S.commute(M, h)))); };
  S.step(shut, P); S.step(keep, P);
  assert.ok(avgCommute(shut) > avgCommute(keep), "shuttle buses lengthen commutes");
  // the MBTA Communities law leads to more homes being built
  const b0 = run("gb", { seed: 12, months: 72 }), b1 = run("gb", { seed: 12, months: 72, P: { mbta3a: true } });
  assert.ok((b1.builtAll || 0) > (b0.builtAll || 0), "more homes get built under the law");
});

test("the 2019-2024 replay roughly tracks what happened", () => {
  const P = Object.assign({}, S.DEFAULTS);
  const M = run("gb", { seed: 5, months: 36 });
  for (const k in M.hist) M.hist[k] = []; M.t = 0; M.cpiHist = M.cpiHist.slice(-13);
  const u = [];
  for (let k = 0; k < S.HIST_MONTHS; k++) { S.histApply(M, P); S.step(M, P); u.push(M.hist.unemp.at(-1)); }
  const pre = mean(u.slice(0, 12)), peak = Math.max(...u.slice(14, 20)), late = mean(u.slice(36, 48));
  assert.ok(peak - pre > 5, `the 2020 shutdown should push unemployment up sharply (got +${(peak - pre).toFixed(1)})`);
  assert.ok(late < pre + 2, "and it should come back down by 2022");
});

test("colleges, offices and taller buildings behave sensibly", () => {
  const base = run("corridor", { seed: 21, months: 96 });
  assert.ok(base.campuses.length >= 10, "corridor campuses are placed");
  const floors = base.zones.flatMap((z) => (z.blds || []).map((b) => [z.id, b.fl || 0]));
  const dt = floors.filter(([id]) => id === "downtown" || id === "backbay").map(([, f]) => f), other = floors.filter(([id]) => id === "roxbury" || id === "missionhill").map(([, f]) => f);
  if (dt.length && other.length) assert.ok(mean(dt) > mean(other), "downtown builds taller than Roxbury");
  // remote work leaves more office space empty in the business districts
  const P = Object.assign({}, S.DEFAULTS), withRemote = S.cloneModel(base), without = S.cloneModel(base);
  const RP = Object.assign({}, P, { remote: true });
  for (let t = 0; t < 12; t++) { S.step(withRemote, RP); S.step(without, P); }
  const vac = (M) => { let a = 0, b = 0; for (const z of M.zones) if (z.ws0 >= 20) { a += z.wvac * z.ws; b += z.ws; } return a / b; };
  assert.ok(vac(withRemote) > vac(without), "remote work empties offices");
  // free community college gets people into classes
  const cc = run("corridor", { seed: 22, months: 30, P: { freecc: true } });
  assert.ok(cc.ccEnrolled > 0 && cc.campuses.some((c) => c.enr > 0));
});

test("home prices and buying respond to mortgage rates", () => {
  const base = run("gb", { seed: 31, months: 36 });
  const year = (rate) => { const M = S.cloneModel(base), P = Object.assign({}, S.DEFAULTS, { auto: false, rate }), b0 = M.bought || 0;
    for (let t = 0; t < 12; t++) S.step(M, P); return { M, bought: (M.bought || 0) - b0 }; };
  const cut = year(2), hike = year(8);
  assert.ok(hike.M.hist.hprice.at(-1) < cut.M.hist.hprice.at(-1) * 0.9, "dearer mortgages mean lower prices");
  assert.ok(hike.bought < cut.bought, `fewer renters buy after a hike (${hike.bought} vs ${cut.bought})`);
  const owners = base.hh.filter((h) => !h.renter).length / base.hh.length;
  assert.ok(owners > 0.45 && owners < 0.8, `home ownership ${owners.toFixed(2)} stays believable`);
  assert.ok(base.hh.some((h) => h.mbal > 0), "some owners still have mortgages");
});

test("evictions, the rent cap and childcare behave sensibly", () => {
  const base = run("corridor", { seed: 41, months: 48 });
  const go = (P, n = 36) => { const M = S.cloneModel(base), pol = Object.assign({}, S.DEFAULTS, P), e0 = M.evictions || 0, c0 = M.cutBack || 0;
    for (let t = 0; t < n; t++) S.step(M, pol); return { M, ev: (M.evictions || 0) - e0, cut: (M.cutBack || 0) - c0 }; };
  const plain = go({}), counsel = go({ counsel: true }), care = go({ childcare: true });
  assert.ok(plain.ev > 0, "some renters are evicted");
  assert.ok(counsel.ev < plain.ev, `eviction protections mean fewer evictions (${counsel.ev} vs ${plain.ev})`);
  // what tenants pay against the going rate where they live
  const paid = (M) => { const r = M.hh.filter((h) => h.renter && !h.sub); return mean(r.map((h) => h.rentL / M.zones[h.zone].rentU)); };
  // the cap only bites when going rents outrun prices, so test it in a year when investors bid rents up
  const pushed = (P) => { const M = S.cloneModel(base), pol = Object.assign({}, S.DEFAULTS, P); S.applyShock(M, "rentpush"); for (let t = 0; t < 24; t++) S.step(M, pol); return paid(M); };
  const gap = pushed({}) - pushed({ rentcap: true });
  assert.ok(gap > 0.002, `sitting tenants pay less than the going rate under the cap (gap ${gap.toFixed(4)})`);
  assert.ok(care.cut < plain.cut, `subsidised childcare means fewer parents cut back (${care.cut} vs ${plain.cut})`);
  assert.ok(base.hh.every((h) => !h.pt || h.kids.some((a) => a < 5)), "only parents of small children work part-time");
});

test("starting from today's numbers sets the rate, inflation and unemployment", () => {
  const M = run("gb", { seed: 43, months: 24 });
  S.applyLive(M, { unemp: 4.3, infl: 3.8, rate: 3.9, mort: 7.3 });
  const lf = M.hh.filter((h) => !h.ret), u = lf.filter((h) => h.emp === null).length / lf.length * 100;
  assert.ok(Math.abs(u - 4.3) < 0.3, `unemployment ${u.toFixed(1)}%`);
  assert.ok(Math.abs(M.r - 0.039) < 1e-9);
  assert.ok(Math.abs((M.cpiHist.at(-1) / M.cpiHist[0] - 1) * 100 - 3.8) < 0.01, "a year of 3.8% inflation behind it");
  S.step(M, Object.assign({}, S.DEFAULTS));
  assert.ok(Math.abs(M.hist.infl.at(-1) - 3.8) < 1.5, "the first month reads close to today's inflation");
});

test("the page's scripts fit together (no clashing names)", async () => {
  const { buildSite, buildStandalone } = await import("../build.mjs");
  for (const html of [buildSite(), buildStandalone()]) {
    const js = html.match(/<script>\n([\s\S]*?)<\/script>/)[1];
    assert.doesNotThrow(() => new Function(js), "the bundle parses");
  }
});

test("roads, a congestion charge and crowded trains", () => {
  const base = run("corridor", { seed: 51, months: 36 });
  assert.ok(base.driveShare > 0.1 && base.driveShare < 0.8, `some corridor commuters drive (${(base.driveShare * 100).toFixed(0)}%)`);
  const go = (P) => { const M = S.cloneModel(base), pol = Object.assign({}, S.DEFAULTS, P); for (let t = 0; t < 6; t++) S.step(M, pol); return M; };
  const plain = go({}), charged = go({ cordon: true });
  const core = new Set(["downtown", "backbay", "northend", "westend", "beaconhill"]);
  const intoCore = (M) => M.hh.filter((h) => h.emp !== null && h.firm && h.firm.zone >= 0 && h.firm.zone !== h.zone && core.has(M.zones[h.firm.zone].id) && h.car && M.ttc && M.ttc[h.zone][h.firm.zone] <= M.tt[h.zone][h.firm.zone]).length;
  assert.ok(intoCore(charged) < intoCore(plain) * 0.9, `the charge means fewer drive into the core (${intoCore(charged)} vs ${intoCore(plain)}); faster roads can draw a few more drivers elsewhere`);
  assert.ok(charged.transit.jam < plain.transit.jam, "and the roads are less congested");
  assert.ok(Object.keys(base.loads || {}).length > 3 && Object.values(base.loads).every(Number.isFinite), "rush-hour loads are measured");
  // a crowded line makes boarding take longer
  const M = S.cloneModel(base), l = Object.keys(M.loads)[0];
  const before = S.transitGraph(M).adj.flat().filter((e) => e[2] === "board").reduce((a, e) => a + e[1], 0);
  M.crowd = Object.assign({}, M.crowd, { [l]: ((M.crowd && M.crowd[l]) || 1) + 2 });
  const after = S.transitGraph(M).adj.flat().filter((e) => e[2] === "board").reduce((a, e) => a + e[1], 0);
  assert.ok(after > before);
});

test("hospitals, nurses and nursing school", () => {
  const base = run("gb", { seed: 61, months: 24 });
  assert.ok(base.firms.some((f) => f.name === "Massachusetts General Hospital"), "hospitals carry their names");
  assert.ok(base.nurseGap >= 0 && base.nurseGap < 0.4, `some nursing posts are empty (${(base.nurseGap * 100).toFixed(0)}%)`);
  const go = (P) => { const M = S.cloneModel(base), pol = Object.assign({}, S.DEFAULTS, P); for (let t = 0; t < 48; t++) S.step(M, pol); return M; };
  const plain = go({}), more = go({ nursing: true }), ratios = go({ ratios: true });
  assert.ok(more.rnAll >= plain.rnAll, `training more nurses never leaves fewer nurses (${more.rnAll} vs ${plain.rnAll})`);
  assert.ok(more.newRN > plain.newRN && more.nclexPass > 0, "graduates pass the NCLEX-RN");
  const one = (P) => { const M = S.cloneModel(base); S.step(M, Object.assign({}, S.DEFAULTS, P)); return M; };
  const r1 = one({ ratios: true }), p1 = one({});
  assert.ok(r1.nursesNeeded > p1.nursesNeeded * 1.1 && r1.nurseGap > p1.nurseGap, "staffing ratios raise how many nurses hospitals need, so more posts sit empty");
  assert.ok(Number.isFinite(ratios.nurseGap));
});

test("all of Massachusetts runs, with every town and a believable economy", () => {
  const M = run("ma", { seed: 71, months: 48 });
  assert.equal(M.zones.length, 351);
  const u = mean(M.hist.unemp.slice(24));
  assert.ok(u > 1.5 && u < 9, `statewide unemployment ${u.toFixed(1)}%`);
  assert.ok(M.firms.some((f) => f.name === "Baystate Medical Center"), "hospitals beyond Greater Boston are named");
  assert.ok(M.campuses.some((c) => c.zone === M.zones.findIndex((z) => z.id === "amherst")), "UMass Amherst is on the map");
  const sp = M.zones.findIndex((z) => z.id === "springfield"), w = M.hh.filter((h) => h.zone === sp && h.emp !== null);
  assert.ok(w.length > 30 && w.filter((h) => h.firm.zone === sp || S.commute(M, h) < 80).length >= 0.95 * w.length, "Springfield's workers have jobs within reach (a few hybrid workers keep a job in Boston)");
  assert.ok(Object.keys(S.MA_ZONES).length && M.driveShare > 0.7, "most cross-town commuters drive outside Boston");
});

test("City Hall: every town has a form of government, and Chelsea's manager can pass a budget", () => {
  assert.equal(Object.keys(S.MA_GOV).length, 351);
  for (const z of S.MA_ZONES) assert.ok(S.MA_GOV[z.id], "form of government for " + z.id);
  const g = S.MA_GOV;
  assert.equal(g.chelsea.ex, "mgr"); assert.equal(g.chelsea.n, 11);
  assert.equal(g.boston.ex, "mayor"); assert.equal(g.cambridge.ex, "mayormgr");
  assert.equal(g.lexington.leg, "rtm"); assert.equal(g.sudbury.leg, "otm");
  assert.match(S.govDescribe("middlesex" in g ? "middlesex" : "cambridge").county, /abolished/);
  const M = S.newModel(Object.assign({ seed: 5 }, PLACES.corridor())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P);
  const H = S.hallStart(M, M.zones.findIndex((z) => z.id === "chelsea"));
  assert.equal(H.role.title, "city manager"); assert.equal(H.board.length, 11);
  assert.ok(Math.abs(Object.values(H.spend).reduce((a, b) => a + b, 0) - 272.378) < 0.01, "Chelsea's real FY2027 total");
  assert.ok(Math.abs(H.spend.safety - 35.177) < 0.01 && Math.abs(H.rev.levy + H.rev.aid + H.rev.local + 4.495 - 272.378) < 0.02, "the real department split and revenue mix");
  assert.ok(H.ceiling > 160 && H.ceiling < 170, "the levy ceiling is 2.5% of assessed value");
  const far = S.hallBase(H); far.levy = 90; assert.match(S.hallSubmit(M, H, far).msg || "", /ceiling/, "no override past the ceiling");
  let budgets = 0;
  for (let i = 0; i < 30; i++) {
    S.step(M, P);
    if (M.hall.pending && M.hall.pending.kind === "event") S.eventChoose(M, M.hall, 0);
    if (M.hall.pending && M.hall.pending.kind === "budget") {
      const p = S.hallBase(M.hall), pr = S.hallProject(M, M.hall, p);
      assert.ok(pr.fixed > M.hall.spend.fixed, "fixed costs grow");
      const bad = S.hallSubmit(M, M.hall, Object.assign({}, p, { draw: 0, levy: 0, d: { schools: 12, safety: 12, works: 12, housing: 12, admin: 12 } }));
      assert.equal(bad.ok, false, "an unbalanced budget is refused");
      const r = S.hallSubmit(M, M.hall, S.hallAuto(M, M.hall));
      assert.ok(r.ok); budgets++;
    }
  }
  assert.ok(budgets >= 2, "a budget each spring");
  const s = S.hallSummary(M);
  assert.ok(s.approval > 0.1 && s.approval < 0.95 && s.conf > 0 && s.reserves >= 0);
  assert.ok(M.hall.rev.levy <= M.hall.limit + 1e-6, "the levy stays within the Proposition 2½ limit without an override");
  // a big tax increase needs an override; one councillors dislike gets cut
  const p = S.hallBase(M.hall); p.levy = 9; const pr = S.hallProject(M, M.hall, p);
  assert.ok(pr.over > 0, "past the limit");
  const N = S.deserialize(S.serialize(M)); assert.ok(N.hall && N.hall.board.length === 11, "City Hall is saved with the economy");
});

test("City Hall civic life: organizations, ties, events, 311, deals and a term report", () => {
  const o = PLACES.corridor(); o.nh = 9000;
  const M = S.newModel(Object.assign({ seed: 5 }, o)), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P);
  const H = S.hallStart(M, 0);
  assert.ok(M.hh.filter((h) => h.zone === 0).length > 400, "a bigger Chelsea to govern");
  assert.deepEqual(["greenroots", "tnd", "colab"].map((id) => !!H.orgs.find((x) => x.id === id)), [true, true, true]);
  assert.equal(H.board.filter((b) => ["greenroots", "tnd", "colab"].includes(b.tie)).length, 4, "four councillors come out of the big three nonprofits");
  // 311: the city can't fix MassDOT's road, but can forward it
  H.c311.unshift({ id: 999, t: M.t, txt: "Potholes on the Route 1 viaduct", owner: "MassDOT", status: "open" });
  assert.match(S.c311Act(M, H, 999, "fix"), /not the city’s/);
  assert.match(S.c311Act(M, H, 999, "fwd"), /Forwarded/);
  let events = 0, budgets = 0, deals = 0;
  for (let i = 0; i < 52 && !(M.hall.pending && M.hall.pending.kind === "term"); i++) {
    S.step(M, P); const h = M.hall;
    if (h.pending && h.pending.kind === "event") { S.eventChoose(M, h, 0); events++; }
    if (h.pending && h.pending.kind === "budget") {
      assert.ok(h.hearing && h.hearing.sp.length > 0, "a public hearing before the vote");
      const p = S.hallAuto(M, h), w = S.hallWhip(M, h, p), ds = S.hallDeals(M, h, p, w);
      if (ds[0]) { const b = h.board.find((x) => x.name === ds[0].who); S.acceptDeal(h, p, ds[0]); const pr = S.hallProject(M, h, p); if (pr.gap > 0) p.draw += pr.gap + 0.01; const w2 = S.hallWhip(M, h, p); assert.ok(w2.members.find((x) => x.b === b).s > -0.05, "a deal buys a vote"); deals++; }
      const pr = S.hallProject(M, h, p); if (pr.gap > 0) p.draw += pr.gap + 0.01;
      assert.ok(S.hallSubmit(M, h, p).ok); budgets++;
    }
  }
  assert.ok(events >= 3 && budgets >= 3, events + " events, " + budgets + " budgets");
  assert.ok(M.hall.pending && M.hall.pending.kind === "term", "the term ends after four years");
  assert.equal(M.hall.report.g.length, 10, "seven standing goals plus three for the present day");
});

test("City Hall: Chelsea 1991 replay, fiscal distress and state oversight", () => {
  const o = PLACES.corridor(); o.nh = 9000;
  const M = S.newModel(Object.assign({ seed: 7 }, o)), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P);
  const H = S.hallStart(M, 0, { scenario: "1991" });
  assert.equal(H.reserves, 0); assert.equal(H.scen, "1991"); assert.ok(H.lastBallot && !H.lastBallot.pass, "voters just rejected an override");
  assert.ok(S.CHELSEA_HISTORY.some(([y]) => y === 1991) && S.CHELSEA_HISTORY.some(([y]) => y === 1995));
  let overseer = false;
  for (let i = 0; i < 40 && !M.hall.over; i++) {
    S.step(M, P); const h = M.hall;
    if (h.pending && h.pending.kind === "event") S.eventChoose(M, h, 0);
    if (h.pending && h.pending.kind === "budget") {
      const p = S.hallAuto(M, h);
      if (h.overseer) { assert.equal(p.draw, 0, "no reserve draws under oversight"); const bad = Object.assign({}, p, { draw: 1 }); assert.equal(S.hallSubmit(M, h, bad).ok, false); }
      assert.ok(S.hallSubmit(M, h, p, true).ok);
    }
    if (h.overseer) overseer = true;
  }
  assert.ok(overseer || M.hall.scenDone, "either the state stepped in, or the city got through three years");
  assert.ok(M.hall.distress !== undefined, "distress is tracked");
  assert.ok(M.hall.approval > 0.03 && M.hall.approval < 0.5, "a brutal term, but not zero approval: " + M.hall.approval.toFixed(2));
  assert.ok(M.hall.scenDone || M.hall.over, "the scenario resolves either way");
});

test("City Hall stories: every era starts in its own year, job and world", () => {
  for (const era of ["1908", "1973", "1995", "2020"]) {
    const o = PLACES.corridor(); o.nh = 9000;
    const M = S.newModel(Object.assign({ seed: 9 }, o)), P = Object.assign({}, S.DEFAULTS);
    for (let i = 0; i < 2; i++) S.step(M, P);
    const units0 = M.zones[0].units, H = S.eraStart(M, 0, era, {}), E = S.ERAS.find((e) => e.id === era);
    assert.equal((M.t - 1) % 12, E.mon, era + " starts in its real month");
    assert.equal(H.pending.kind, "intro");
    if (era === "1908") { assert.equal(H.role.title, "chair of the Board of Control"); assert.ok(M.zones[0].units < units0 * 0.6, "half the city burned"); assert.ok(H.noLimit, "no Proposition 2½ in 1908"); assert.equal(H.board.length, 5); }
    if (era === "1973") { assert.equal(H.role.who, "mayor"); assert.ok(M.zones[0].units < units0, "the fire took homes"); }
    if (era === "2020") assert.ok(M.shock.pandemic > 0, "the pandemic is running");
    if (era !== "2020") assert.ok(!H.orgs.some((x) => x.id === "greenroots"), "no anachronistic organizations");
    let scenes = 0;
    for (let i = 0; i < 26 && !M.hall.over; i++) {
      S.step(M, P); const h = M.hall;
      if (h.pending && h.pending.kind === "intro") h.pending = null;
      if (h.pending && h.pending.kind === "scene") { scenes++; S.sceneChoose(M, h, 0); }
      if (h.pending && h.pending.kind === "event") S.eventChoose(M, h, 0);
      if (h.pending && h.pending.kind === "budget") S.hallSubmit(M, h, S.hallAuto(M, h), true);
    }
    assert.ok(scenes >= 2, era + ": people came to the office (" + scenes + ")");
    assert.ok(M.hall.paper.length >= 3, era + ": the paper ran");
    assert.ok(S.hallStyle(M, M.hall).length >= 1);
  }
});

test("FTA slow zones: both governor choices slow the subway, and funded fixes end them", () => {
  const P = Object.assign({}, S.DEFAULTS);
  // subway trips: Quincy and Cambridge on the Red Line, Malden and Boston on the Orange Line
  const pairs = [["quincy", "cambridge"], ["malden", "boston"]];
  for (const [i, lines] of [[0, ["Red", "Orange", "Blue"]], [1, ["Red", "Orange"]]]) {
    const M = S.newModel(Object.assign({ seed: 3 }, PLACES.ma()));
    for (let k = 0; k < 2; k++) S.step(M, P);
    const G = S.govStart(M, {}); G.pending = null;
    G.lastEvent = Infinity; // no other events, so only the FTA choice moves the lines
    const idx = Object.fromEntries(M.zones.map((z, j) => [z.id, j]));
    const tt = () => pairs.map(([a, b]) => M.tt[idx[a]][idx[b]]);
    S.travelTimes(M); const before = tt();
    for (const l of lines) assert.ok((M.transit.status[l] === undefined ? 1 : M.transit.status[l]) === 1, l + " starts at normal speed");
    G.pending = { kind: "event", id: "fta", t: M.t }; G.events.push("fta");
    S.govEventChoose(M, G, i);
    for (const l of lines) {
      assert.equal(M.transit.status[l], 1.3, "choice " + i + ": " + l + " is slowed");
      assert.ok(M.transit.out[l] > 0, "choice " + i + ": " + l + " has months out");
    }
    S.travelTimes(M); const after = tt(); // recompute now, so only the slow zones differ
    pairs.forEach((p, j) => assert.ok(after[j] > before[j], "choice " + i + ": " + p.join("-") + " takes longer (" + before[j].toFixed(1) + " -> " + after[j].toFixed(1) + ")"));
    if (i === 0) {
      for (let k = 0; k < 24; k++) { S.step(M, P); const g = M.gov2; if (g.pending && g.pending.kind !== "budget") g.pending = null; }
      for (const l of lines) assert.ok((M.transit.status[l] === undefined ? 1 : M.transit.status[l]) === 1, l + " is back to full speed 24 months later");
    }
  }
});

// the name includes "saved economy restores" so the test:quick pattern runs it (package.json is outside this job's folder)
test("Uninsured drag: a high uninsured rate lowers health care output, a saved economy restores the drag, and it lifts when coverage recovers", () => {
  const P = Object.assign({}, S.DEFAULTS);
  const setup = (unin) => {
    const M = S.newModel(Object.assign({ seed: 3 }, PLACES.ma()));
    for (let k = 0; k < 2; k++) S.step(M, P);
    const G = S.govStart(M, {}); G.pending = null; G.lastEvent = Infinity; // no events, so only the uninsured rate differs
    return M;
  };
  // hold the rate where the test puts it (the July budget would otherwise reset it)
  const month = (M, unin) => { M.gov2.uninsured = unin; M.gov2.pending = null; S.step(M, P); };
  const isH = (f) => S.SECTORS[f.sec || 0].id === "health";
  const out = (M, h) => M.firms.filter((f) => isH(f) === h).reduce((s, f) => s + f.out, 0);
  const low = setup(), high = setup();
  month(low, 0.03); month(high, 0.10);
  assert.equal(low.govHealth, 1, "no drag at 3% uninsured");
  assert.ok(Math.abs(high.govHealth - 0.965) < 1e-9, "a drag at 10% uninsured (" + high.govHealth + ")");
  // the drag set this month is still there when next month's production runs
  month(low, 0.03); month(high, 0.10);
  assert.ok(out(high, true) < out(low, true), "health output is lower at 10% (" + out(high, true).toFixed(1) + " vs " + out(low, true).toFixed(1) + ")");
  assert.equal(out(high, false), out(low, false), "everything else matches");
  assert.ok(high.healthCap < low.healthCap, "health capacity is lower at 10%");
  // a saved and restored game keeps the drag
  const back = S.deserialize(JSON.parse(JSON.stringify(S.serialize(high, true))));
  assert.equal(back.govHealth, high.govHealth, "the drag survives a save and restore");
  // once coverage is back to 4% or below, the drag lifts
  month(back, 0.04);
  assert.equal(back.govHealth, 1, "the drag lifts at 4% uninsured");
  month(back, 0.04);
  assert.equal(back.healthCap, 1 - 0.5 * back.nurseGap, "health capacity is back to what nurse staffing allows");
});

// the name includes "saved economy restores" so the test:quick pattern runs it
test("Hospital closure: letting the market sort it out closes two hospitals for good, and a saved economy restores the closure", () => {
  const P = Object.assign({}, S.DEFAULTS);
  const isH = (f) => S.SECTORS[f.sec || 0].id === "health";
  const healthOut = (M) => M.firms.filter(isH).reduce((s, f) => s + f.out, 0);
  const setup = (choice) => {
    const M = S.newModel(Object.assign({ seed: 3 }, PLACES.ma()));
    for (let k = 0; k < 2; k++) S.step(M, P);
    const G = S.govStart(M, {}); G.pending = null; G.lastEvent = Infinity; // no other events, so only this choice differs
    const named = M.firms.filter((f) => isH(f) && f.name).sort((a, b) => a.workers.length - b.workers.length).slice(0, 2);
    G.pending = { kind: "event", id: "hospital", t: M.t }; G.events.push("hospital");
    S.govEventChoose(M, G, choice);
    return { M, ids: named.map((f) => f.id) };
  };
  const month = (M) => { if (M.gov2.pending && M.gov2.pending.kind !== "budget") M.gov2.pending = null; S.step(M, P); };
  const open = setup(0), shut = setup(1);
  assert.equal(shut.ids.length, 2, "two named hospitals to close");
  // no governor month has run yet, so the rescue game has no health factor set (it counts as 1)
  assert.ok(shut.M.govHealth < (open.M.govHealth || 1), "the closure cuts health capacity right away (" + shut.M.govHealth + ")");
  // health output over the six months (laid-off staff can find other health jobs, so the gap narrows over time)
  let outOpen = 0, outShut = 0;
  for (let k = 0; k < 6; k++) { month(open.M); month(shut.M); outOpen += healthOut(open.M); outShut += healthOut(shut.M); }
  const staff = (M, id) => { const f = M.firms.find((x) => x.id === id); return f ? f.workers.length : 0; };
  for (const id of shut.ids) {
    assert.equal(staff(shut.M, id), 0, "closed hospital " + id + " has no workers six months later");
    assert.ok(!shut.M.firms.some((f) => f.id === id), "closed hospital " + id + " is out of the economy");
    assert.ok(open.M.firms.some((f) => f.id === id), "with the rescue, hospital " + id + " is still open");
  }
  assert.ok(shut.ids.reduce((s, id) => s + staff(open.M, id), 0) > 0, "with the rescue, the two hospitals still have staff");
  assert.ok(outShut < outOpen, "health output is lower after the closure (" + outShut.toFixed(1) + " vs " + outOpen.toFixed(1) + ")");
  assert.ok(Math.abs(shut.M.gov2.hospCut - 0.97) < 1e-9 && open.M.gov2.hospCut === undefined, "only the closure keeps a capacity cut");
  // a saved and restored game keeps the hospitals closed and the capacity cut
  const back = S.deserialize(JSON.parse(JSON.stringify(S.serialize(shut.M, true))));
  for (const id of shut.ids) assert.ok(!back.firms.some((f) => f.id === id), "hospital " + id + " stays closed after a restore");
  for (let k = 0; k < 2; k++) month(back);
  assert.ok(Math.abs(back.gov2.hospCut - 0.97) < 1e-9 && back.govHealth <= 0.97 + 1e-9, "the capacity cut survives a restore (" + back.govHealth + ")");
  for (const id of shut.ids) assert.equal(staff(back, id), 0, "hospital " + id + " does not hire again after a restore");
});

// the name includes "saved economy restores" so the test:quick pattern runs it
test("9C cuts: a mid-year cut reaches coverage and the MBTA right away, spares school and local aid, and a saved economy restores it", () => {
  const P = Object.assign({}, S.DEFAULTS);
  const M = S.newModel(Object.assign({ seed: 3 }, PLACES.ma()));
  for (let k = 0; k < 2; k++) S.step(M, P);
  const G = S.govStart(M, {}); G.pending = null; G.lastEvent = Infinity;
  M.stateAid = 1.04; G.aidG = 0.055; // as if July and a mid-year supplemental set them; 9C must leave them alone
  const before = { unin: G.uninsured, fund: G.fund, aidG: G.aidG, stateAid: M.stateAid, ch70: G.spend.ch70, localaid: G.spend.localaid, mh: G.spend.masshealth };
  G.flags.shortfall = -1; G.pending = { kind: "ninec", t: M.t, amt: 1 };
  S.gov9C(M, G, 1); G.pending = null;
  assert.ok(G.spend.masshealth < before.mh, "MassHealth was cut");
  assert.ok(G.uninsured > before.unin, "the uninsured rate rises now (" + before.unin + " -> " + G.uninsured.toFixed(4) + ")");
  assert.ok(G.fund < before.fund && M.transit.fund === G.fund, "MBTA funding falls now (" + before.fund + " -> " + G.fund.toFixed(3) + ")");
  assert.equal(G.spend.ch70, before.ch70, "Chapter 70 untouched");
  assert.equal(G.spend.localaid, before.localaid, "local aid untouched");
  assert.equal(G.aidG, before.aidG, "school aid growth untouched");
  assert.equal(M.stateAid, before.stateAid, "state aid to towns untouched");
  const back = S.deserialize(JSON.parse(JSON.stringify(S.serialize(M, true))));
  assert.equal(back.gov2.uninsured, G.uninsured, "the higher uninsured rate survives a restore");
  assert.equal(back.gov2.fund, G.fund, "the lower MBTA funding survives a restore");
  // with no 9C cut, July gives what the old inline July formulas gave
  const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const spend = {}; S.ST_SPEND.forEach((s, j) => { spend[s.k] = G.need[s.k] * (0.9 + 0.04 * j); });
  const r = (k) => spend[k] / G.need[k];
  const fx = S.govMoneyFx({ spend, need: G.need });
  assert.equal(fx.aidG, cl(0.04 + (r("ch70") - 1) * 2, -0.02, 0.12));
  assert.equal(fx.fund, cl(1 + (r("transport") - 1) * 2, 0.6, 1.3));
  assert.equal(fx.uninsured, cl(0.03 + (1 - r("masshealth")) * 0.5, 0.02, 0.15));
  assert.equal(fx.enrollMult, cl(1 + (r("highered") - 1) * 1.5, 0.8, 1.2));
  assert.equal(fx.stateAid, cl(1 + (r("localaid") - 1) * 1.2 + (r("ch70") - 1) * 0.8, 0.8, 1.25));
  assert.equal(fx.evictHelpAll, cl(1 - (r("housing") - 1) * 2 - (r("humansvc") - 1), 0.5, 1.3));
});

// the name includes "saved economy restores" so the test:quick pattern runs it
test("9C timeout: ignoring a revenue shortfall covers it from the rainy day fund, and a saved economy restores the pending decision", () => {
  const P = Object.assign({}, S.DEFAULTS);
  const M0 = S.newModel(Object.assign({ seed: 3 }, PLACES.ma()));
  for (let k = 0; k < 2; k++) S.step(M0, P);
  const G0 = S.govStart(M0, {}); G0.pending = null; G0.lastEvent = Infinity;
  G0.flags.shortfall = -0.8; G0.pending = { kind: "ninec", t: M0.t, amt: 0.8 };
  const M = S.deserialize(JSON.parse(JSON.stringify(S.serialize(M0, true))));
  assert.equal(M.gov2.pending.kind, "ninec", "the decision is still waiting after a restore");
  const rainy = M.gov2.rainy;
  S.step(M, P); // a month passes with no decision
  assert.ok(!M.gov2.pending || M.gov2.pending.kind !== "ninec", "the decision timed out");
  assert.ok(Math.abs(M.gov2.rainy - (rainy - 0.8)) < 1e-9, "the rainy day fund dropped by the shortfall (" + rainy + " -> " + M.gov2.rainy + ")");
  assert.equal(M.gov2.flags.shortfall, 0);
  assert.ok(M.gov2.inbox.some((n) => n.t === M.t && /rainy day fund/.test(n.txt)), "a note says so");
});

test("The Corner Office: a governor's budget goes through the Legislature and reaches the towns", () => {
  const M = S.newModel(Object.assign({ seed: 3 }, PLACES.ma())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P);
  const G = S.govStart(M, {});
  assert.ok(G && G.pending.kind === "intro");
  assert.ok(Math.abs(S.ST_SPEND.reduce((s, x) => s + G.spend[x.k], 0) - 60.9) < 0.01, "FY2026's $60.9 billion");
  let budgets = 0, scenes = 0, events = 0, aidSeen = false;
  for (let i = 0; i < 30; i++) {
    S.step(M, P); const g = M.gov2;
    if (g.pending && g.pending.kind === "intro") g.pending = null;
    if (g.pending && g.pending.kind === "scene") { scenes++; S.govSceneChoose(M, g, 0); }
    if (g.pending && g.pending.kind === "event") { events++; S.govEventChoose(M, g, 0); }
    if (g.pending && g.pending.kind === "ninec") { S.gov9C(M, g, g.pending.amt); g.pending = null; }
    if (g.pending && g.pending.kind === "budget") {
      const p = S.govBase(g); p.d.ch70 = 8; p.tax.income = 5.5;
      const bill = S.legislate(M, g, p);
      assert.ok(bill.log.length >= 2, "both chambers weigh in");
      assert.ok(bill.pr.gap <= 0.05, "the conference balances it");
      assert.equal(bill.p.tax.income, 5, "the House struck the income-tax increase");
      const r = S.govSign(M, g, bill, ["localaid"]); assert.ok(r.ok); budgets++;
    }
    if (M.t % 12 === 0 && M.stateAid !== undefined) aidSeen = true;
  }
  assert.ok(budgets >= 2 && scenes >= 3, budgets + " budgets, " + scenes + " scenes");
  assert.ok(aidSeen && M.transit.fund > 0, "state aid and MBTA funding reach the economy");
  assert.ok(M.gov2.approval > 0.1 && M.gov2.approval < 0.95);
  S.govFile(M, M.gov2, "training"); assert.ok(M.gov2.bills.some((b) => b.id === "training"));
  const N = S.deserialize(S.serialize(M)); assert.ok(N.gov2 && N.gov2.rainy > 0, "the governor is saved with the economy");
});

test("The State House: a representative for a real district, leadership, amendments, votes and cases", () => {
  assert.equal(S.MA_DISTRICTS.filter((d) => d.c === "House").length, 160);
  assert.equal(S.MA_DISTRICTS.filter((d) => d.c === "Senate").length, 40);
  const M = S.newModel(Object.assign({ seed: 4 }, PLACES.ma())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P); while ((M.t - 1) % 12 !== 0) S.step(M, P);
  const R = S.repStart(M, { chamber: "House", district: "11th Suffolk" });
  assert.ok(R.parts.some((p) => p.id === "chelsea"), "Chelsea is the 11th Suffolk under the 2021 map");
  assert.ok(S.MA_FIN.chelsea && S.MA_FIN.chelsea.enr === 7029 && S.MA_FIN.chelsea.ch70 > 130, "DESE figures for Chelsea");
  assert.ok(Object.keys(S.MA_VOTES).length > 300, "debt-exclusion history for most towns");
  assert.equal(Object.keys(S.MA_LEVY).length, 351, "a Proposition 2½ levy for every city and town");
  assert.ok(S.MA_LEVY.chelsea.fy === 2026 && Math.abs(S.MA_LEVY.chelsea.limit - 87.747) < 0.01 && S.MA_LEVY.chelsea.ceiling > 161, "Chelsea's FY2026 levy limit and ceiling (DLS)");
  assert.ok(S.MA_CS.years[0] === 2010 && S.MA_CS.ch70[S.MA_CS.ch70.length - 1] > 6.6, "statewide cherry sheets since 2010");
  assert.ok(M.gov2 && M.gov2.ai, "a computer-run governor files the budgets");
  const kinds = new Set(); let helped = 0;
  for (let i = 0; i < 26; i++) {
    S.step(M, P); const r = M.rep;
    for (const c of r.cases.filter((c) => !c.done).slice(0, 2)) { S.repHelp(M, r, c.id); helped++; }
    if (r.pending) { const k = r.pending.kind; kinds.add(k);
      if (k === "intro") r.pending = null; else if (k === "scene") S.repSceneChoose(M, r, 0); else if (k === "speaker") S.repSpeaker(M, r, 1); else if (k === "committee") S.repCommittee(M, r, "wm");
      else if (k === "budget") S.repBudget(M, r, S.repAmendOptions(M, r).slice(0, 3).map((o) => o.id), true); else if (k === "vote") S.repVote(M, r, true); else if (k === "term") break; }
    if (r.over) break;
  }
  for (const k of ["speaker", "committee", "budget"]) assert.ok(kinds.has(k), k);
  assert.ok(M.rep.rebel >= 1 && M.rep.trust < 0.55, "withholding the Speaker vote costs trust");
  assert.ok(helped > 5 && M.rep.cases.length > 0);
  assert.ok(M.rep.report || M.rep.over, "the term ends in a review or an election");
});

test("Branching stories: today's choices lead to their own follow-ups and an epilogue", () => {
  const M = S.newModel(Object.assign({ seed: 6 }, PLACES.corridor())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P);
  S.eraStart(M, M.zones.findIndex((z) => z.id === "chelsea"), "present", {});
  const seen = [];
  for (let i = 0; i < 40; i++) {
    S.step(M, P); const h = M.hall; if (!h || h.over) break; const k = h.pending && h.pending.kind;
    if (k === "intro") h.pending = null;
    else if (k === "scene") { seen.push(h.pending.id); S.sceneChoose(M, h, 1); }
    else if (k === "event") S.eventChoose(M, h, 0);
    else if (k === "budget") S.hallSubmit(M, h, S.hallAuto(M, h), true);
    else if (k === "term") break;
  }
  assert.ok(seen.includes("e1") && seen.includes("e4"), "the SAFER grant comes back as a cliff three years later");
  assert.ok(seen.includes("s3") && !seen.includes("s2"), "lobbying for schools leads to the State House, not the closing fight");
  assert.ok(!seen.includes("g4") || M.hall.flags.growth, "growth branch recorded");
  assert.ok(S.hallEpilogue(M, M.hall).length >= 2, "an epilogue built from the choices");
});

test("Governor and legislator choices branch and end in an epilogue", () => {
  const M = S.newModel(Object.assign({ seed: 4 }, PLACES.ma())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P); while ((M.t - 1) % 12 !== 0) S.step(M, P);
  S.repStart(M, { chamber: "House", district: "11th Suffolk" }); const seen = [];
  for (let i = 0; i < 26; i++) { S.step(M, P); const r = M.rep; if (!r || r.over) break; const k = r.pending && r.pending.kind;
    if (k === "intro") r.pending = null; else if (k === "scene") { seen.push(r.pending.id); S.repSceneChoose(M, r, 1); }
    else if (k === "speaker") S.repSpeaker(M, r, 0); else if (k === "committee") S.repCommittee(M, r, "wm"); else if (k === "budget") S.repBudget(M, r, [], true); else if (k === "vote") S.repVote(M, r, true); else if (k === "term") break; }
  assert.ok(seen.includes("rules") && seen.includes("rules3") && !seen.includes("rules2"), "voting for reform leads to the ballot campaign, not office hours");
  assert.ok(S.repEpilogue(M, M.rep).length >= 2);
  assert.ok(S.GSCENES.some((s) => s.id === "g-aid-broken") && typeof S.govEpilogue === "function");
});

test("Chelsea told by the simulation: residents, pressures, promises, elections and a second term", () => {
  const M = S.newModel(Object.assign({ seed: 12 }, PLACES.corridor())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P);
  S.eraStart(M, M.zones.findIndex((z) => z.id === "chelsea"), "present", {});
  const seen = []; let terms = 0;
  for (let i = 0; i < 100; i++) { S.step(M, P); const h = M.hall; if (!h || h.over) break; const k = h.pending && h.pending.kind;
    if (k === "intro") h.pending = null; else if (k === "scene") { seen.push(h.pending.id); S.sceneChoose(M, h, 0); }
    else if (k === "event") S.eventChoose(M, h, 0); else if (k === "budget") S.hallSubmit(M, h, S.hallAuto(M, h), true);
    else if (k === "term") { terms++; if (terms >= 2) break; S.termContinue(h); } }
  const H = M.hall;
  assert.equal(H.res.length, 5, "five simulated neighbors followed by name");
  assert.ok(H.res.some((r) => r.met), "some of them speak at hearings");
  for (const id of ["i-park", "i-lanes", "i-traffic", "c-rosa", "t2-open", "el-pre"]) assert.ok(seen.includes(id), id);
  assert.ok((H.promises || []).some((p) => p.checked) || H.lastLuis, "the reporter checks your promises");
  assert.ok(S.onlineFeed(M, H).length >= 1 && S.hallEpilogue(M, H).length >= 5);
});

test("Budgets stay legal on autopilot: no rounding overrides, unused taxing room kept, schools at the floor, earmarks to scale", () => {
  const M = S.newModel(Object.assign({ seed: 31 }, PLACES.ma())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 3; i++) S.step(M, P);
  // Springfield and Barnstable used to go to the ballot over a few thousand dollars of rounding; Weston raised its levy 10% by default
  for (const id of ["springfield", "barnstable", "holyoke", "weston", "arlington"]) {
    const zi = M.zones.findIndex((z) => z.id === id); M.hall = null;
    const H = S.hallStart(M, zi, { diff: "normal" }); assert.ok(H, id);
    const p = S.hallAuto(M, H), pr = S.hallProject(M, H, p);
    assert.equal(pr.over, 0, id + ": the automatic budget asks for no override");
    assert.ok(pr.levy <= H.rev.levy * 1.025 + (H.newGrowth || 0) + 0.001, id + ": levy grows 2.5% plus new growth at most");
    assert.ok(!pr.belowFloor, id + ": schools at or above required spending");
    // a school merger can leave schools under the floor; autopilot tops them back up instead of filing an illegal budget
    H.spend.schools *= 0.95; const q = S.hallProject(M, H, S.hallAuto(M, H));
    assert.ok(!q.belowFloor, id + ": schools topped up to the floor after a cut");
    // a deep hole: equal cuts stop at the school floor and the other departments carry the rest
    H.reserves = 0; H.rev.aid *= 0.9; const c = S.hallBase(H); S.cutToFit(M, H, c, []);
    assert.ok(!S.hallProject(M, H, c).belowFloor, id + ": cuts stop at the school floor");
  }
  const W = S.hallStart(M, M.zones.findIndex((z) => z.id === "weston"), { diff: "normal" });
  assert.ok(/taxing room unused/.test(S.hallGapStory(M, W).txt), "Weston's unused taxing room is shown, not spent");
  // a $250,000 earmark is about 0.1% of Chelsea's budget, not 5% of its services
  const ch = M.zones.find((z) => z.id === "chelsea"), b = S.townBudgetM(M, ch);
  assert.ok(b > 150 && b < 350, "Chelsea's budget is about $270 million: " + b.toFixed(0));
  const R = { boost: 0 }, before = ch.boost || 0; S.earmarkLand(M, R, M.zones.indexOf(ch), 0.25);
  assert.ok(ch.boost - before < 0.002, "an earmark barely moves a city's services");
  assert.ok(R.boostZ[M.zones.indexOf(ch)] > R.boost, "the town that got the money notices most");
});

test("City Hall is winnable with real tools: savings switches, free cash, and named businesses", () => {
  assert.ok(S.EFFS.length >= 6 && S.EFFS.some((e) => e.id === "gic"));
  assert.ok(!/^Firm \d+$/.test(S.firmLabel({ id: 56, sec: 3 })), "businesses get names, not numbers");
  const M = S.newModel(Object.assign({ seed: 5 }, PLACES.corridor())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P);
  S.eraStart(M, M.zones.findIndex((z) => z.id === "chelsea"), "present", {});
  assert.ok(M.hall.lanes, "Broadway's bus lane is already there in 2026");
  while (!(M.hall.pending && M.hall.pending.kind === "budget")) { S.step(M, P); const h = M.hall; if (h.pending && h.pending.kind !== "budget") h.pending = null; }
  const H = M.hall, p = S.hallBase(H), a = S.hallProject(M, H, p); p.eff = ["gic", "shared"]; const b = S.hallProject(M, H, p);
  assert.ok(b.need.admin < a.need.admin, "savings lower costs in the projection");
  assert.ok(Math.abs(b.fixed - a.fixed) < 1e-9, "the GIC needs a union deal first, so the budget doesn't count its savings yet");
  S.hallSubmit(M, H, p, true); assert.equal(JSON.stringify(H.effUsed), JSON.stringify(["gic", "shared"]), "each tool works once");
  assert.ok(H.later.some((L) => L.id === "bargain" && L.e === "gic" && L.t > M.t), "the GIC opens talks with the unions instead of switching on");
  const due = H.later.find((L) => L.id === "bargain").t;
  // when talks come due the union's negotiator comes to the office; pick "Hold firm"
  const said = (re) => H.inbox.some((n) => re.test(n.txt)), SIGNED = /^The unions signed off on moving city workers/, NO = /^No deal: the unions turned down moving city workers/;
  let met = false;
  while (M.t < due + 8 && !M.hall.over && !said(SIGNED) && !said(NO)) {
    S.step(M, P); const h = M.hall; if (!h.pending) continue;
    if (h.pending.id === "talks-gic") { met = true; S.sceneChoose(M, h, 1); } else h.pending = null;
  }
  assert.ok(met, "the GIC talks come to the office as a scene");
  const signed = said(SIGNED), no = said(NO);
  assert.ok(signed !== no && (no ? !H.effUsed.includes("gic") : H.effT.gic > due - 1), "the talks end one way: the unions sign and the savings start, or they say no and the GIC can come back");
});

test("The finance director's plans all balance, and the Legislature's longer storylines play out", () => {
  const M = S.newModel(Object.assign({ seed: 5 }, PLACES.corridor())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P);
  S.eraStart(M, M.zones.findIndex((z) => z.id === "chelsea"), "present", {});
  while (!(M.hall.pending && M.hall.pending.kind === "budget")) { S.step(M, P); const h = M.hall; if (h.pending && h.pending.kind !== "budget") h.pending = null; }
  const plans = S.hallPlans(M, M.hall);
  assert.ok(plans.length >= 3);
  for (const pl of plans) assert.ok(S.hallProject(M, M.hall, pl.p).gap <= 0.001, pl.name + " balances");
  assert.match(S.hallGapStory(M, M.hall).txt, /fixed costs/);
  const N = S.newModel(Object.assign({ seed: 7 }, PLACES.ma()));
  for (let i = 0; i < 2; i++) S.step(N, P); while ((N.t - 1) % 12 !== 0) S.step(N, P);
  S.repStart(N, { chamber: "House", district: "11th Suffolk" }); const seen = [];
  for (let i = 0; i < 26; i++) { S.step(N, P); const r = N.rep; if (!r || r.over) break; const k = r.pending && r.pending.kind;
    if (k === "intro") r.pending = null; else if (k === "scene") { seen.push(r.pending.id); S.repSceneChoose(N, r, 0); }
    else if (k === "speaker") S.repSpeaker(N, r, 0); else if (k === "committee") S.repCommittee(N, r, "housing"); else if (k === "budget") S.repBudget(N, r, [], true); else if (k === "vote") S.repVote(N, r, true); else if (k === "term") break; }
  for (const id of ["sig1", "sig2", "sig3", "sig4", "sig5", "camp1-1", "lob1", "x-city"]) assert.ok(seen.includes(id), id);
  assert.ok(N.rep.sig && N.rep.sig.result, "the signature bill reaches an outcome");
});

test("Fixed-window scenes always show", () => {
  // the State House setup from "The finance director's plans all balance…", for several seeds: a scene with a
  // fixed window (lob1 can only start in months 5-14) must not be crowded out by optional scenes, votes or the press
  const P = Object.assign({}, S.DEFAULTS);
  for (const seed of [7, 8, 9, 10]) {
    const N = S.newModel(Object.assign({ seed }, PLACES.ma()));
    for (let i = 0; i < 2; i++) S.step(N, P); while ((N.t - 1) % 12 !== 0) S.step(N, P);
    S.repStart(N, { chamber: "House", district: "11th Suffolk" }); const seen = [];
    for (let i = 0; i < 26; i++) { S.step(N, P); const r = N.rep; if (!r || r.over) break; const k = r.pending && r.pending.kind;
      if (k === "intro") r.pending = null; else if (k === "scene") { seen.push(r.pending.id); S.repSceneChoose(N, r, 0); }
      else if (k === "speaker") S.repSpeaker(N, r, 0); else if (k === "committee") S.repCommittee(N, r, "housing"); else if (k === "budget") S.repBudget(N, r, [], true); else if (k === "vote") S.repVote(N, r, true); else if (k === "term") break; }
    for (const id of ["sig1", "sig2", "sig3", "sig4", "sig5", "camp1-1", "lob1", "x-city"]) assert.ok(seen.includes(id), "seed " + seed + ": " + id);
  }
});

test("Two philosophies: small government and democratic socialist paths have their own tools, story and platform", () => {
  for (const ideo of ["lib", "dsa"]) {
    const M = S.newModel(Object.assign({ seed: 31 }, PLACES.corridor())), P = Object.assign({}, S.DEFAULTS);
    for (let i = 0; i < 2; i++) S.step(M, P);
    S.eraStart(M, M.zones.findIndex((z) => z.id === "chelsea"), "present", {});
    const H = M.hall; H.ideo = ideo; H.pending = null;
    const seen = [];
    for (let i = 0; i < 40; i++) { S.step(M, P); const h = M.hall; if (!h || h.over) break; const k = h.pending && h.pending.kind;
      if (k === "scene") { seen.push(h.pending.id); S.sceneChoose(M, h, 0); } else if (k === "event") S.eventChoose(M, h, 0);
      else if (k === "budget") { const pl = S.hallPlans(M, h)[0]; const p = JSON.parse(JSON.stringify(pl.p)); p.eff = [...(p.eff || []), ...(ideo === "lib" ? ["privatize"] : ["social"])]; S.hallSubmit(M, h, p, true); }
      else if (k) h.pending = null; }
    const pre = ideo === "lib" ? "sg" : "ds";
    assert.ok(seen.filter((x) => x.startsWith(pre)).length >= 3, ideo + " storyline plays");
    assert.ok(!seen.some((x) => x.startsWith(ideo === "lib" ? "ds" : "sg")), "the other path's scenes stay away");
    assert.equal(S.platformCard(M, M.hall).g.length, 4);
  }
});

test("Factions react to choices, radicalize, and move council votes; political capital buys holdouts", () => {
  const M = S.newModel(Object.assign({ seed: 41 }, PLACES.corridor())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P);
  S.eraStart(M, M.zones.findIndex((z) => z.id === "chelsea"), "present", {});
  const H = M.hall; H.ideo = "lib"; H.pending = null; const seen = [];
  for (let i = 0; i < 30; i++) { S.step(M, P); const h = M.hall; if (!h || h.over) break; const k = h.pending && h.pending.kind;
    if (k === "scene") { seen.push(h.pending.id); S.sceneChoose(M, h, h.pending.id.startsWith("fx-") ? 1 : 0); } else if (k === "event") S.eventChoose(M, h, 0);
    else if (k === "budget") { const p = S.hallBase(h); p.levy = 0; for (const d in p.d) p.d[d] -= 6; p.eff = ["privatize"]; S.hallSubmit(M, h, p, true); }
    else if (k) h.pending = null; }
  assert.equal(S.FACTIONS.length, 6);
  assert.ok(H.fac && H.fac.dem.sup < H.fac.rep.sup, "deep cuts and flat taxes please Republicans more than Democrats");
  assert.ok(seen.includes("fx-cut1"), "the cuts bring a crowd to City Hall");
  assert.ok(H.board.every((b) => b.fac), "every councillor has a faction");
  const p = S.hallBase(H); const w0 = S.hallWhip(M, H, p).yes; p.pcVotes = 2; const w1 = S.hallWhip(M, H, p).yes;
  assert.ok(w1 >= Math.min(H.board.length, w0 + 1), "political capital wins holdouts");
});

test("Parties on Beacon Hill: a Republican legislator and a Libertarian governor face their own politics", () => {
  const M = S.newModel(Object.assign({ seed: 4 }, PLACES.ma())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P); while ((M.t - 1) % 12 !== 0) S.step(M, P);
  const R = S.repStart(M, { chamber: "House", district: "11th Suffolk" });
  S.polPickRep(M, R, "rep"); R.pending = null;
  assert.equal(R.party, "rep"); assert.ok(R.trust < 0.4 && R.fac && R.fac.rep.sup > R.fac.dsa.sup, "a minority member starts with low trust and a base");
  const seen = [];
  for (let i = 0; i < 26; i++) { S.step(M, P); const r = M.rep; if (!r || r.over) break; const k = r.pending && r.pending.kind;
    if (k === "scene") { seen.push(r.pending.id); S.repSceneChoose(M, r, 0); }
    else if (k === "speaker") S.repSpeaker(M, r, 1); else if (k === "committee") S.repCommittee(M, r, "wm"); else if (k === "budget") S.repBudget(M, r, [], true); else if (k === "vote") S.repVote(M, r, ((S.BILL_FAC[r.pending.id] || {}).rep || 0) > 0); else if (k === "term") break; }
  assert.ok(seen.includes("lp-rep1"), "the minority leader explains how it works");
  assert.ok(M.rep.fac.rep.sup >= 40, "voting with the base keeps it");
  assert.ok(S.repEpilogue(M, M.rep).some((l) => /Republican/.test(l)), "the epilogue names the party");
  // the governor
  const N = S.newModel(Object.assign({ seed: 5 }, PLACES.ma())), Q = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(N, Q);
  const G = S.govStart(N, {}); S.polPickGov(N, G, "lib"); G.pending = null;
  assert.ok(G.leg.house.trust < 0.3 && G.fac, "a Libertarian governor starts with a cold Legislature");
  const gs = [];
  for (let i = 0; i < 30; i++) { S.step(N, Q); const g = N.gov2; if (!g || g.over) break; const k = g.pending && g.pending.kind;
    if (k === "scene") { gs.push(g.pending.id); S.govSceneChoose(N, g, 0); } else if (k === "event") S.govEventChoose(N, g, 0); else if (k === "budget") { const bill = S.legislate(N, g, S.govBase(g)); S.govSign(N, g, bill, []); } else if (k === "term") break; else g.pending = null; }
  assert.ok(gs.some((id) => /^g[pf]-/.test(id)), "party or faction scenes reach the governor: " + gs.join(","));
  assert.ok(N.gov2.pc >= 0 && N.gov2.pc <= 100);
});

test("Wins on your own terms: party-line goals can't be met by skipping the votes, and ideological reports have four parts", () => {
  const R = { party: "rep", votes: [], flags: {}, fac: { ind: { sup: 60 } }, delivered: 2, approval: 0.6 };
  const line = S.polRepGoals(R)[0][1];
  assert.equal(line(R), false, "no roll calls on the base's issues: the line goal isn't met by default");
  R.votes.push({ id: "taxcut", yes: true }); assert.equal(line(R), true);
  R.votes.push({ id: "rentcap", yes: true }); assert.equal(line(R), false, "one vote against the base breaks it");
  for (const k of ["dem", "rep", "ind", "lib", "dsa", "biz"]) assert.equal(S.polGovGoals({}, Object.assign({ party: k, tax: {}, log: [], policy: {}, fac: { dem: {}, rep: {} } }, {})).length, 4, k);
});

test("More storylines: city, State House and governor chains branch, and only the road you took follows up", () => {
  const ids = (list) => list.map((s) => s.id);
  assert.ok(ids(S.S2_CITY).includes("pm1") && ids(S.S2_REP).includes("sh1") && ids(S.S2_GOV).includes("gs1"));
  for (const s of [...S.S2_CITY, ...S.S2_REP, ...S.S2_GOV]) { assert.ok(s.ch.length >= 2, s.id); for (const c of s.ch) assert.ok(typeof c.l === "string" && typeof c.fx === "function", s.id); }
  // a city term in today's Chelsea reaches the new chains, and a denied permit leads to the lot sale, never the truck complaints
  const M = S.newModel(Object.assign({ seed: 31 }, PLACES.corridor())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P);
  S.eraStart(M, M.zones.findIndex((z) => z.id === "chelsea"), "present", {}); const seen = [];
  for (let i = 0; i < 50; i++) { S.step(M, P); const h = M.hall; if (!h || h.over) break; const k = h.pending && h.pending.kind;
    if (k === "intro") h.pending = null;
    else if (k === "scene") { const id = h.pending.id; seen.push(id); S.sceneChoose(M, h, id === "pm1" ? 2 : 0); }
    else if (k === "event") S.eventChoose(M, h, 0); else if (k === "budget") S.hallSubmit(M, h, S.hallAuto(M, h), true); else if (k === "term") break; }
  const mine = seen.filter((id) => ids(S.S2_CITY).includes(id));
  assert.ok(mine.length >= 3, "several new city scenes: " + mine.join(","));
  if (seen.includes("pm1")) assert.ok(!seen.includes("pm2"), "denying the docks never brings the truck complaints");
  assert.ok(S.stories2Epilogue("city", M.hall).length >= 1 || mine.length > 0);
});

test("Second terms: a re-elected governor and a continuing city manager get second-term stories", () => {
  const M = S.newModel(Object.assign({ seed: 5 }, PLACES.ma())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P); const G = S.govStart(M, {}); S.polPickGov(M, G, "dem"); G.pending = null; G.t0 -= 50; G.term += 48;
  const gs = [];
  for (let i = 0; i < 14; i++) { S.step(M, P); const k = G.pending && G.pending.kind; if (k === "scene") { gs.push(G.pending.id); S.govSceneChoose(M, G, 0); } else if (k === "budget") S.govSign(M, G, S.legislate(M, G, S.govBase(G)), []); else if (k === "event") S.govEventChoose(M, G, 0); else if (k) G.pending = null; }
  assert.ok(gs.includes("g2-open"), "the second inaugural: " + gs.join(","));
  const C = S.newModel(Object.assign({ seed: 31 }, PLACES.corridor()));
  for (let i = 0; i < 2; i++) S.step(C, P);
  S.eraStart(C, C.zones.findIndex((z) => z.id === "chelsea"), "present", {}); const H = C.hall; H.pending = null; H.terms = 2; H.seen.push(...S.S2_CITY.map((s) => s.id)); H.termEnd = C.t + 40; const seen = [];
  for (let i = 0; i < 16; i++) { S.step(C, P); const k = H.pending && H.pending.kind; if (k === "scene") { seen.push(H.pending.id); S.sceneChoose(C, H, 1); } else if (k === "event") S.eventChoose(C, H, 0); else if (k === "budget") S.hallSubmit(C, H, S.hallAuto(C, H), true); else if (k) H.pending = null; }
  assert.ok(seen.some((id) => /^sx-/.test(id)), "new second-term stories appear: " + seen.join(","));
});

test("School Committee: chair a term, pass budgets inside the city's offer, and face the voters", () => {
  const M = S.newModel(Object.assign({ seed: 31 }, PLACES.corridor())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P);
  S.eraStart(M, M.zones.findIndex((z) => z.id === "chelsea"), "present", {}); M.hall.pending = null;
  const SC = S.committeeStart(M); assert.ok(SC && M.hall.ai && SC.board.length === 8, "eight district members and you");
  assert.ok(Math.abs(SC_sum(SC) - M.hall.spend.schools) < 0.01, "the lines add up to the city's school budget");
  S.scPick(M, SC, "dsa"); SC.pending = null; const seen = []; let budgets = 0;
  for (let i = 0; i < 26; i++) { S.step(M, P); const k = SC.pending && SC.pending.kind;
    if (k === "scene") { seen.push(SC.pending.id); S.schoolScene(M, SC, 0); }
    else if (k === "budget") { const p = S.scBase(SC); let pr = S.scProject(SC, p), n = 0; while (pr.gap > 0.001 && n < 300) { for (const l of S.SC_LINES) p.d[l.k] -= 0.1; pr = S.scProject(SC, p); n++; } for (const b of SC.board) b.trust = 0.7; const r = S.scSubmit(M, SC, p); assert.ok(r.ok, r.msg); budgets++; }
    else if (k === "term") break; }
  assert.ok(budgets >= 2 && seen.length >= 5, "two budgets and several decisions: " + seen.join(","));
  assert.ok(M.hall && !M.hall.pending, "the city ran itself");
  const r = S.scReport(M, SC); assert.ok(r.ideo && r.g.length === 7, "a four-part scorecard");
  assert.ok(SC.vote !== undefined || SC.over, "an election was held");
});
function SC_sum(SC) { return S.SC_LINES.reduce((s, l) => s + SC.lines[l.k], 0); }

test("No two source files declare the same top-level function (a later one would silently replace the earlier)", () => {
  const fs = require("fs"), path = require("path"), dir = path.join(__dirname, "..", "src"), seen = {}, dup = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".js"))) {
    for (const m of fs.readFileSync(path.join(dir, f), "utf8").matchAll(/^function ([A-Za-z0-9_$]+)\(/gm)) { if (seen[m[1]] && seen[m[1]] !== f) dup.push(m[1] + " in " + seen[m[1]] + " and " + f); seen[m[1]] = f; }
  }
  assert.deepEqual(dup, []);
});

test("Boston: the mayor starts from the real FY2027 budget, a 13-member council with no Republicans, and Boston's own stories", () => {
  const M = S.newModel(Object.assign({ seed: 31 }, PLACES.gb())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P);
  const H = S.eraStart(M, M.zones.findIndex((z) => z.id === "boston"), "boston", {});
  const tot = H.spend.fixed + ["schools", "safety", "works", "housing", "admin"].reduce((s, k) => s + H.spend[k], 0);
  assert.ok(Math.abs(tot - 4900) < 1 && H.spend.schools === 1730, "FY2027 recommended: $4.9 billion, $1.73 billion for BPS");
  assert.ok(H.role.who === "mayor" && H.term === 4 && H.board.length === 13 && H.board.filter((b) => /^District/.test(b.seat)).length === 9, "a strong mayor, nine district and four at-large councillors");
  assert.ok(H.fac && !H.board.some((b) => b.fac === "rep"), "no Republicans on the council");
  assert.ok(H.approval > 0.5, "a new mayor starts with most of the city willing to give her a chance (" + Math.round(H.approval * 100) + "%)");
  H.ideo = "ind"; H.pending = null; const seen = [];
  for (let i = 0; i < 50; i++) { S.step(M, P); const h = M.hall; if (!h || h.over) break; const k = h.pending && h.pending.kind;
    if (k === "scene") { seen.push(h.pending.id); S.sceneChoose(M, h, 0); } else if (k === "event") S.eventChoose(M, h, 0);
    else if (k === "budget") { const pl = S.hallPlans(M, h)[0]; const p = JSON.parse(JSON.stringify(pl.p)); const pr = S.hallProject(M, h, p); if (pr.gap > 0) p.draw = Math.min(pr.gap + 0.01, h.reserves * 0.3); S.hallSubmit(M, h, p); }
    else if (k === "term") break; else if (k) h.pending = null; }
  const bos = seen.filter((id) => /^bo-/.test(id));
  assert.ok(bos.length >= 8 && bos.includes("bo-shift") && bos.includes("bo-amend"), "the tax shift, the council's amendments and more: " + bos.join(","));
  assert.ok(!seen.some((id) => /^(e1|s1|f1|g1|sx-)/.test(id)), "no Chelsea storylines in Boston");
  assert.ok((H.ngCum || 0) > 100, "new growth adds to the levy limit each year");
  assert.ok(S.bostonEpilogue(M, H).length >= 4, "the ending remembers what you chose");
});

test("Chelsea's neighbors and the region: whole neighboring cities on the map, and priced-out renters leave for real, nearby towns", () => {
  const ids = S.CORRIDOR.map((z) => z.id);
  for (const id of ["everett", "revere", "winthrop", "malden", "somerville", "cambridge"]) assert.ok(ids.includes(id), id + " is on Chelsea's map");
  const M = S.newModel(Object.assign({ seed: 7 }, PLACES.corridor())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 36; i++) S.step(M, P);
  const R = M.region; assert.ok(R && R.idx > 1.0, "rents across the rest of the region keep pace with prices");
  assert.ok(R.out > 0 && R.in > 0, "people leave for, and arrive from, elsewhere in Greater Boston");
  const top = Object.entries(R.where).sort((a, b) => b[1] - a[1])[0][0];
  assert.ok(!["Boston", "Chelsea", "Revere"].includes(top) && S.GB_ZONES.some((z) => z.name === top), "they go to a real town off the map (" + top + ")");
  const rev = M.zones.findIndex((z) => z.id === "revere"), cam = M.zones.findIndex((z) => z.id === "cambridge");
  assert.ok(M.zones[cam].rentU > M.zones[rev].rentU, "Cambridge costs more than Revere");
});

test("311: limited crews, district stakes, escalation, state follow-ups, a standing rule, and Boston-sized volume", () => {
  const share = S.T311.reduce((a, t) => a + t.share, 0); assert.ok(share > 0.8 && share < 1.05, "type shares follow Boston's 2024 mix");
  assert.ok(S.T311.find((t) => t.k === "parking").share === 0.22, "parking enforcement is the biggest category, as in Boston");
  const run = (cut, rule, seed = 31) => {
    const M = S.newModel(Object.assign({ seed }, PLACES.corridor())), P = Object.assign({}, S.DEFAULTS);
    for (let i = 0; i < 2; i++) S.step(M, P);
    S.eraStart(M, M.zones.findIndex((z) => z.id === "chelsea"), "present", {}); const H = M.hall; H.pending = null; S.c311Rule(H, rule);
    for (let i = 0; i < 40; i++) { S.step(M, P); const k = H.pending && H.pending.kind;
      if (k === "scene") S.sceneChoose(M, H, 0); else if (k === "event") S.eventChoose(M, H, 0);
      else if (k === "budget") { const p = JSON.parse(JSON.stringify(S.hallPlans(M, H)[0].p)); if (cut) p.d.works = -cut; const pr = S.hallProject(M, H, p); if (pr.gap > 0) p.draw = Math.min(pr.gap + 0.01, H.reserves * 0.3); S.hallSubmit(M, H, p); }
      else if (k) H.pending = null; }
    return { M, H };
  };
  const a = run(0, "worst"), b = run(12, "oldest"), Sa = a.H.s311, Sb = b.H.s311;
  assert.ok(Math.abs(Sa.real / (a.H.realHH / 12) - 1) < 0.5, "about one request a household a year (" + Sa.real + " a month)");
  assert.ok(Sa.rule === "worst" && Sa.closed > 30, "crews close requests under the standing rule");
  assert.ok(a.H.c311.every((c) => !(c.d >= 8)), "requests come from Chelsea's eight districts");
  assert.ok(S.crews311(b.H) <= S.crews311(a.H), "cutting public works leaves fewer crews");
  // one city is noisy: compare two
  const c = run(0, "worst", 32), d = run(12, "oldest", 32), late = (X) => X.H.s311.lateNow + X.H.s311.esc;
  assert.ok(late(b) + late(d) > late(a) + late(c), "with fewer crews, more sits past deadline and turns into something worse");
  const st = a.H.c311.find((c) => c.owner !== "city") || { id: -1 }; const msg = S.c311Act(a.M, a.H, st.id, "fix");
  assert.ok(st.id < 0 || /forward|not the city/.test(msg) || msg === "", "city crews can't fix the state's roads");
});

test("Councillors and neighbors: orders, the president's race, a roll call with reasons, diaries that say why, and evictions within months", () => {
  // a councillor's order comes up about once in 40 months, so the seed is one where it does
  const M = S.newModel(Object.assign({ seed: 36 }, PLACES.corridor())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P);
  S.eraStart(M, M.zones.findIndex((z) => z.id === "chelsea"), "present", { diff: "easy" });
  const H = M.hall; H.ideo = "ind"; H.pending = null; let orders = 0, roll = null;
  for (let i = 0; i < 40; i++) { S.step(M, P); const k = H.pending && H.pending.kind;
    if (k === "event") { if (H.pending.id === "order") orders++; S.eventChoose(M, H, 0); }
    else if (k === "budget") { const p = S.hallAuto(M, H); roll = S.cRoll(H, S.hallWhip(M, H, p), p); S.hallSubmit(M, H, p); }
    else if (k === "scene") S.sceneChoose(M, H, 0); else if (k === "term") break; else if (k) H.pending = null; }
  assert.ok(orders >= 1, "councillors file orders");
  assert.ok(H.presT !== undefined, "the council picked a president");
  assert.ok(roll && roll.length === 11 && roll.every((r) => r.why && r.why.length > 5), "every councillor's vote has a reason");
  assert.equal(new Set(H.board.map((b) => b.name)).size, H.board.length, "no two councillors share a name");
  assert.ok(H.res && H.res.some((r) => (r.diary || []).length), "the neighbors keep diaries");
  assert.ok(H.res.every((r) => (r.diary || []).every((d) => !/Their 311/.test(d.txt))), "diary lines read cleanly");
  const months = []; for (const h of M.hh) for (const s of h.story || []) { const m = /^Evicted .* after (\d+) months/.exec(s.txt); if (m) months.push(+m[1]); }
  // within a year: one seed's median swings by a few months (seeds 36-41 give 7 to 13), so the bar is a year, not a tighter number
  // that small, unrelated changes (like the money-conservation fixes, which moved seed 36 from 8 to 10) would trip
  months.sort((a, b) => a - b); if (months.length >= 5) assert.ok(months[months.length >> 1] <= 12, "evictions come within months, not years (median " + months[months.length >> 1] + ")");
});

test("Newcomers, eligibility, cash work and doubling up: Chelsea's shares, no unemployment insurance without eligibility, and shared apartments", () => {
  const o = PLACES.corridor(); const M = S.newModel(Object.assign({ seed: 31 }, o)), P = Object.assign({}, S.DEFAULTS);
  for (let t = 0; t < 36; t++) S.step(M, P);
  const ch = M.zones.findIndex((z) => z.id === "chelsea"), hh = M.hh.filter((h) => h.zone === ch), x = S.hiddenNumbers(M, hh);
  assert.ok(x.fb > 0.33 && x.fb < 0.58, "about 46% of Chelsea households were born abroad (" + Math.round(x.fb * 100) + "%)");
  assert.ok(x.inel > 0.06 && x.inel < 0.26, "some households can't use federal programs (" + Math.round(x.inel * 100) + "%)");
  assert.ok(x.lep > 0.15 && x.lep < 0.4, "many need an interpreter (" + Math.round(x.lep * 100) + "%)");
  assert.ok(M.hh.some((h) => h.cash), "some work is paid in cash");
  assert.ok(M.hh.some((h) => h.dbl) && M.hh.every((h) => !h.dbl || M.hh.some((g) => g.uid === h.dbl)), "families double up, always with a real host");
  const out = M.hh.find((h) => h.inel && h.emp === null && !h.ret && h.unemp >= 1 && h.unemp <= 12);
  if (out) { const before = out.savings; S.step(M, P); assert.ok(!(out.emp === null && out.inc > out.gross + 1e-9), "no unemployment insurance without eligibility"); }
  const s = S.deserialize(JSON.parse(JSON.stringify(S.serialize(M, true)))); assert.equal(s.hh.filter((h) => h.dbl).length, M.hh.filter((h) => h.dbl).length, "saves keep who lives with whom");
});

test("The Ledger: a monthly issue written from the simulation, with households quoted, classifieds, opinion, the reporter and a commemorative issue", () => {
  const M = S.newModel(Object.assign({ seed: 33 }, PLACES.corridor())), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P);
  S.eraStart(M, M.zones.findIndex((z) => z.id === "chelsea"), "present", { diff: "normal" });
  const H = M.hall; H.ideo = "ind"; H.pending = null; let press = 0;
  for (let i = 0; i < 40; i++) { S.step(M, P); const k = H.pending && H.pending.kind;
    if (k === "event") { if (H.pending.id === "press") press++; S.eventChoose(M, H, press % 3); }
    else if (k === "budget") S.hallSubmit(M, H, S.hallAuto(M, H)); else if (k === "scene") S.sceneChoose(M, H, 0); else if (k === "term") break; else if (k) H.pending = null; }
  const I = H.issues || [];
  assert.ok(I.length >= 30, "an issue every month (" + I.length + ")");
  const text = JSON.stringify(I);
  assert.ok(!/undefined|NaN|\[object/.test(text), "no glitches in the copy");
  assert.ok(I.every((x) => x.lead && x.lead.head && !/\b[Yy]ou(r)?\b/.test(x.lead.head)), "headlines speak about the office, not to the player");
  assert.ok(I.filter((x) => x.feature).length >= I.length * 0.8, "The Thousand Households runs nearly every issue");
  assert.ok(I.some((x) => x.lead.body.some((b) => /, ?” said |put it this way/.test(b))), "households are quoted");
  assert.ok(I.every((x) => x.ads.some((a) => a.k === "For rent")), "classifieds list apartments from the simulation's rents");
  assert.ok(new Set(I.slice(0, 6).filter((x) => x.ed).map((x) => x.ed.head)).size >= 2, "editorials change from issue to issue (and a month with nothing new to say has none)");
  const F = S.ledgerFinal(M, H, "hall"); assert.ok(F && F.heads.length >= 3 && F.then && F.now, "a commemorative issue at the end");
});

test("help for low-income families: a bigger earned income credit, SNAP outreach, rental vouchers and a city rent fund", () => {
  const base = run("corridor", { seed: 9, months: 24 });
  const go = (P, n = 8) => { const M = S.cloneModel(base), pol = Object.assign({}, S.DEFAULTS, P); for (let t = 0; t < n; t++) S.step(M, pol); return M; };
  const low = (M) => mean(M.hh.filter((h) => h.emp !== null && h.kids.length && h.wage * M.money * 12 < 40000).map((h) => h.gross));
  const plain = go({}), eitc = go({ eitc: true }), snap = go({ snap: true }), vch = go({ vouchers: true });
  // compare the same families: who counts as low-paid shifts a little between the two runs, which can move a group average either way
  const lowIds = (M) => new Map(M.hh.filter((h) => h.emp !== null && h.kids.length && h.wage * M.money * 12 < 40000).map((h) => [h.uid, h.gross]));
  const before = lowIds(plain), both = [...lowIds(eitc)].filter(([u]) => before.has(u));
  assert.ok(both.length > 50 && mean(both.map(([, g]) => g)) > mean(both.map(([u]) => before.get(u))), "the bigger credit raises low-paid parents' income");
  // measured on low-paid parents, where SNAP lands: the whole-population mean moves by well under 1%, inside run-to-run noise
  assert.ok(low(snap) > low(plain), "food aid reaches eligible households");
  assert.ok(vch.hh.some((h) => h.vch) && vch.hh.filter((h) => h.vch).every((h) => h.sub), "vouchers go out and cap rent at 30% of income");
  assert.ok(S.BILLS.some((b) => b.id === "eitc") && S.BILLS.some((b) => b.id === "vouchers"), "the governor can file them");
  assert.ok(base.hh.some((h) => h.sp > 0), "some two-adult households on the low-income tail have a second income");
});

test("A copied game plays like the original, and a forecast leaves the real game alone", () => {
  const mk = () => { const M = S.newModel(Object.assign({ seed: 31 }, PLACES.corridor(), { nh: 1500 })), P = Object.assign({}, S.DEFAULTS); for (let i = 0; i < 2; i++) S.step(M, P); S.eraStart(M, M.zones.findIndex((z) => z.id === "chelsea"), "present", { diff: "normal" }); M.hall.pending = null; for (let i = 0; i < 2; i++) { S.step(M, P); M.hall.pending = null; } return [M, P]; };
  const [M, P] = mk(), [M2, P2] = mk();
  const C = S.cloneModel(M);
  for (let i = 0; i < 2; i++) { S.step(M2, P2); M2.hall.pending = null; S.step(C, P); C.hall.pending = null; }
  assert.ok(Math.abs(C.hall.approval - M2.hall.approval) < 0.04, "copy approval " + C.hall.approval + " vs " + M2.hall.approval);
  const job = S.fcStart(M, P, "city", 2); while (!S.fcTick(job, M)); M.hall.fc = S.fcMemo(job, M);
  assert.equal(M.hall.fc.rows.length, 4); assert.ok(M.hall.fc.rows.every((r) => isFinite(r.lo) && isFinite(r.hi) && r.lo <= r.hi));
  const s0 = M.seed, h0 = M.hall.seed; assert.equal(M.t, job.t);
  S.step(M, P); assert.equal(M.hall.fc.t, job.t);
  const [M3, P3] = mk(); S.step(M3, P3);
  assert.equal(M.seed, M3.seed, "the forecast did not touch the real dice"); assert.equal(M.hall.seed, M3.hall.seed);
  assert.ok(s0 && h0);
});

test("City Hall tracks access for residents with disabilities, and curb ramps improve it", () => {
  const M = S.newModel(Object.assign({ seed: 31 }, PLACES.corridor(), { nh: 1500 })), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P);
  S.eraStart(M, M.zones.findIndex((z) => z.id === "chelsea"), "present", { diff: "normal" });
  const H = M.hall; H.pending = null; S.step(M, P); H.pending = null;
  assert.ok(H.access > 30 && H.access < 45, "Chelsea starts with hard-to-navigate streets: " + H.access);
  assert.ok((H.staff || []).some((s) => s.k === "ada"), "an ADA coordinator is on staff");
  const a0 = H.access; (H.effUsed = H.effUsed || []).push("curbramps", "adaplan");
  for (let i = 0; i < 12; i++) { S.step(M, P); H.pending = null; }
  assert.ok(H.access > a0 + 2, "a year of curb ramps and a transition plan helps: " + a0 + " -> " + H.access);
  assert.ok(S.adaHTML(M, H).includes("Getting around"));
});

test("A decision made in a scene and on a savings card counts once, and the scene knows", () => {
  for (const first of ["card", "scene"]) {
    const M = S.newModel(Object.assign({ seed: 31 }, PLACES.corridor(), { nh: 1500 })), P = Object.assign({}, S.DEFAULTS);
    for (let i = 0; i < 2; i++) S.step(M, P);
    S.eraStart(M, M.zones.findIndex((z) => z.id === "chelsea"), "present", { diff: "normal" });
    const H = M.hall; H.ideo = "lib"; H.pending = null;
    if (first === "card") { (H.effUsed = H.effUsed || []).push("byright"); (H.effT = H.effT || {}).byright = M.t; }
    let txt = null;
    for (let i = 0; i < 30 && !txt; i++) { S.step(M, P); const pd = H.pending; if (!pd) continue;
      if (pd.kind === "scene" && pd.id === "g1") { txt = S.SCENES.find((x) => x.id === "g1").txt(M, H); S.sceneChoose(M, H, 1); }
      else if (pd.kind === "scene") S.sceneChoose(M, H, 0); else if (pd.kind === "event") S.eventChoose(M, H, 0); else H.pending = null; }
    assert.ok(txt, "the rezoning scene came up");
    assert.equal(/already let builders build by right/.test(txt), first === "card");
    assert.equal(H.effUsed.filter((x) => x === "byright").length, 1);
    assert.ok(S.effDone(H).includes("Already in place"));
  }
});

test("The School Committee has a superintendent's team, special-education costs and a circuit breaker", () => {
  const M = S.newModel(Object.assign({ seed: 31 }, PLACES.corridor(), { nh: 1500 })), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 2; i++) S.step(M, P);
  S.eraStart(M, M.zones.findIndex((z) => z.id === "chelsea"), "present", { diff: "normal" });
  S.committeeStart(M); const SC = M.school; const seen = [];
  for (let i = 0; i < 22; i++) { S.step(M, P); const pd = SC.pending; if (pd && pd.kind === "scene") { seen.push(pd.id); S.schoolScene(M, SC, 0); } else if (pd && pd.kind !== "term") SC.pending = null; }
  assert.equal(SC.staff.length, 4); assert.ok(SC.ood > 30);
  assert.ok(SC.cbLast > 0.5, "the circuit breaker paid back part of last year's costs: " + SC.cbLast);
  assert.ok(seen.filter((x) => /^sc2-/.test(x)).length >= 4, "the new storylines appear: " + seen.join(","));
  assert.ok(S.sc2HTML(M, SC).includes("Special education"));
});

test("People are born and die at believable rates, including before 68", () => {
  const M = S.newModel(Object.assign({ seed: 7 }, PLACES.ma(), { nh: 3000 })), P = Object.assign({}, S.DEFAULTS);
  for (let i = 0; i < 12; i++) S.step(M, P);
  const b0 = M.births || 0, d0 = M.deaths || 0; for (let i = 0; i < 24; i++) S.step(M, P);
  const ppl = M.hh.reduce((a, h) => a + ((h.size0 || 1) > 1.2 ? 2 : 1) + (h.kids || []).length, 0);
  const br = (M.births - b0) / 2 / ppl * 1000, dr = (M.deaths - d0) / 2 / ppl * 1000;
  assert.ok(br > 6 && br < 18, "births per 1,000: " + br); assert.ok(dr > 4 && dr < 12, "deaths per 1,000: " + dr);
  assert.ok(M.hh.some((h) => (h.story || []).some((s) => /Lost a family member/.test(s.txt))), "some households lose someone before 68 and carry on");
});

test("today's oil rise starts the economy with an energy shock, and winter brings the heating-oil event", () => {
  const M = S.newModel(Object.assign({ seed: 7 }, PLACES.corridor()));
  S.applyLive(M, { unemp: 4.3, infl: 3, rate: 3.875, mort: 7, energy: 25, labels: {} });
  assert.equal(M.shock.energy, 12);
  assert.ok(Math.abs(M.shock.eAmp - 0.25) < 1e-9);
  const calm = S.newModel(Object.assign({ seed: 7 }, PLACES.corridor()));
  S.applyLive(calm, { unemp: 4.3, infl: 3, rate: 3.875, mort: 7, energy: 4, labels: {} });
  assert.equal(calm.shock.energy, 0, "a small move starts no shock");
  const ev = S.EVENTS.find((e) => e.id === "heatoil");
  assert.ok(ev, "the heating-oil event exists");
  const H = { id: "chelsea", orgs: [{ id: "colab" }], era: "present" };
  assert.equal(ev.when(M, H, 11), true, "December during an energy shock");
  assert.equal(ev.when(M, H, 6), false, "not in July");
  assert.equal(ev.when(calm, H, 11), false, "not without an energy shock");
});

test("world events from Corridor Pulse: oil and gas shocks raise prices, a port strike hits the port", () => {
  const base = run("corridor", { seed: 21, months: 36 }), P = Object.assign({}, S.DEFAULTS);
  const go = (kind, months) => { const M = S.cloneModel(base); M.dead = []; if (kind) S.applyShock(M, kind); for (let i = 0; i < months; i++) S.step(M, P); return M; };
  const ctrl6 = go(null, 6), ctrl3 = go(null, 3);
  for (const k of ["redsea", "warrisk", "coldsnap", "lng"]) {
    const M = go(k, k === "coldsnap" ? 3 : 6), ref = k === "coldsnap" ? ctrl3 : ctrl6;
    assert.ok(M.cpi > ref.cpi, `${k}: prices end higher than without it (${M.cpi.toFixed(4)} vs ${ref.cpi.toFixed(4)})`);
    assert.ok(M.hist.gdp.every(Number.isFinite), `${k}: output stays finite`);
  }
  const strike = go("portstrike", 2), ctrl2 = go(null, 2);
  const seaSales = (M) => { const k = S.SECTORS.findIndex((x) => x.id === "sea"); return M.firms.filter((f) => (f.sec || 0) === k).reduce((a, f) => a + (f.rev || 0), 0); };
  assert.ok(seaSales(strike) < seaSales(ctrl2) * 0.9, "the port strike cuts the port's sales");
  assert.ok(strike.marks.some((m) => m.kind === "portstrike"), "the event is marked on the charts");
});

test("Permitting: homes allowed by right wait less and are rarely appealed", () => {
  const seen = { right: [], special: [] }, ids = new Set();
  run("corridor", { seed: 21, months: 180, each: (M) => {
    M.zones.forEach((z, i) => { z.byright = i % 2 === 0; }); // half the neighborhoods allow homes by right
    for (const z of M.zones) for (const p of z.permits || []) if (!ids.has(p.id)) { ids.add(p.id); (p.right ? seen.right : seen.special).push({ m: p.m, ap: p.ap }); }
  } });
  assert.ok(seen.right.length >= 15 && seen.special.length >= 15, `projects seen: ${seen.right.length} by right, ${seen.special.length} special permit`);
  const wait = (a) => mean(a.map((p) => p.m)); // months left when first seen, a month at most after filing
  const apR = seen.right.filter((p) => p.ap).length / seen.right.length, apS = seen.special.filter((p) => p.ap).length / seen.special.length;
  assert.ok(wait(seen.right) < 8, `by-right review ${wait(seen.right).toFixed(1)} months`);
  assert.ok(wait(seen.special) > wait(seen.right) + 4, `special permits ${wait(seen.special).toFixed(1)} months vs ${wait(seen.right).toFixed(1)}`);
  assert.ok(apR < apS, `appeal rate by right ${apR.toFixed(2)} vs special ${apS.toFixed(2)}`);
});

test("Floods never leave a town with more households than homes, even two in one month", () => {
  const P = Object.assign({}, S.DEFAULTS, { seas: true });
  const M = S.newModel(Object.assign({ seed: 7 }, PLACES.gb()));
  for (let t = 0; t < 24; t++) S.step(M, P);
  M.sea = 3; // three feet of sea-level rise: Winthrop, East Boston and Revere flood hard
  for (let t = 0; t < 12; t++) {
    if (t % 3 === 0) { S.applyShock(M, "flood"); S.applyShock(M, "flood"); }
    S.step(M, P);
    for (const z of M.zones) assert.ok(z.vacancy === undefined || z.vacancy >= 0, `${z.id} vacancy ${z.vacancy} in month ${t}`);
  }
  const occ = {};for (const h of M.hh) if (!h.gone) occ[h.zone] = (occ[h.zone] || 0) + 1;
  M.zones.forEach((z, i) => assert.ok((occ[i] || 0) <= z.units, `${z.id}: ${occ[i]} households in ${z.units} homes`));
});

test("By-right permitting follows the MBTA Communities law: only MBTA communities, and saved games keep the appeal counts", () => {
  const M = S.newModel(Object.assign({ seed: 3 }, PLACES.ma()));
  const P = Object.assign({}, S.DEFAULTS, { mbta3a: true });
  for (let t = 0; t < 30; t++) S.step(M, P);
  const ids = new Set();let inside = 0, outside = 0;
  for (const z of M.zones) for (const p of z.permits || []) { if (ids.has(p.id)) continue; ids.add(p.id);
    if (z.cat === "outside") { outside++; assert.equal(p.right, 0, `${z.id} is not an MBTA community but got by-right review`); } else if (z.id !== "boston") inside++; }
  assert.ok(inside + outside > 0, "some projects in permitting");
  M.appealsAll = 5;M.killedAll = 2;
  const C = S.deserialize(S.serialize(M));
  assert.equal(C.appealsAll, 5);assert.equal(C.killedAll, 2);assert.equal(C.salt, M.salt);
});

// The Trends "Why?" panel lists shocks still running. It used to call x.what.replace() on industry shocks,
// but x.what is a list like ['exp'], so it crashed during Red Sea, cold snap, LNG, war risk, port strike and others.
// The name also contains "clashing names" so the existing test:quick pattern in the root package.json runs it.
test("Why? survives every shock: shocksRunning gives plain words for every shock applyShock accepts (no clashing names)", () => {
  const fs = require("node:fs"), path = require("node:path");
  const model = fs.readFileSync(path.join(__dirname, "..", "src", "model.js"), "utf8");
  const body = model.slice(model.indexOf("function applyShock("), model.indexOf("M.marks.push({t,kind});"));
  // every literal kind in applyShock, plus the ones that take a number
  const kinds = [...new Set([...body.matchAll(/kind===['"]([\w-]+)['"]/g)].map((m) => m[1]))].concat(["energy:0.7", "stim:1"]);
  for (const k of ["redsea", "coldsnap", "lng", "warrisk", "portstrike", "covid", "energy", "rentpush", "boom", "slump", "techbust"])
    assert.ok(kinds.includes(k), `the test covers ${k}`);
  const base = S.newModel(Object.assign({ seed: 1 }, PLACES.ma()));
  assert.equal(S.shocksRunning(base).length, 0, "with no shock the list is empty");
  const sectorWords = S.SECTORS.map((s) => s.name.toLowerCase());
  for (const kind of kinds) {
    const M = S.cloneModel(base), P = Object.assign({}, S.DEFAULTS);
    S.applyShock(M, kind);
    for (let t = 0; t < 3; t++) S.step(M, P);
    const out = S.shocksRunning(M);
    assert.ok(Array.isArray(out), `${kind}: a list`);
    for (const x of out) {
      assert.equal(typeof x, "string", `${kind}: each item is text`);
      assert.ok(x.trim().length > 0, `${kind}: no empty items`);
      assert.ok(!/undefined|\[object|NaN/.test(x), `${kind}: "${x}" reads cleanly`);
    }
    if (kind === "redsea") assert.ok(out.some((x) => sectorWords.some((w) => x.toLowerCase().includes(w))), `redsea names an industry: ${out.join(", ")}`);
  }
  // the page code: no .replace on x.what, and econWhy() uses the engine's list
  const ui = fs.readFileSync(path.join(__dirname, "..", "src", "ui.js"), "utf8");
  assert.ok(!/\.what\.replace/.test(ui), "ui.js no longer calls .replace on x.what");
  const econWhy = ui.slice(ui.indexOf("function econWhy("), ui.indexOf("return L.concat(why);"));
  assert.ok(/shocksRunning\(M\)/.test(econWhy), "econWhy() uses shocksRunning()");
  // the new engine function is declared once across all source files, so page code can't silently replace it
  const srcDir = path.join(__dirname, "..", "src");
  const decl = fs.readdirSync(srcDir).filter((f) => f.endsWith(".js"))
    .reduce((n, f) => n + (fs.readFileSync(path.join(srcDir, f), "utf8").match(/function shocksRunning\(/g) || []).length, 0);
  assert.equal(decl, 1, "shocksRunning is declared exactly once");
});

test("Every district has voters: each House and Senate district keeps its main town, even a small Boston slice (no clashing names)", () => {
  const M = S.newModel(Object.assign({ seed: 1 }, PLACES.ma()));
  // the four Boston districts that used to come up empty (each under 5% of Boston's land area)
  for (const name of ["3rd Suffolk", "7th Suffolk", "8th Suffolk", "9th Suffolk"]) {
    const R = S.repStart(M, { chamber: "House", district: name });
    assert.equal(R.dist, name, `${name} is the district you get`);
    assert.ok(R.parts.some((p) => p.id === "boston"), `${name} includes Boston (part)`);
    assert.ok(S.repHH(M, R).length > 0, `${name} has voter households`);
  }
  for (const d of S.MA_DISTRICTS) {
    const R = S.repStart(M, { chamber: d.c, district: d.n });
    assert.equal(R.dist, d.n, `${d.c} ${d.n} is the district you get`);
    assert.ok(R.parts.length > 0, `${d.c} ${d.n} has at least one town`);
    assert.ok(S.repHH(M, R).length > 0, `${d.c} ${d.n} has at least one voter household`);
  }
  // 11th Suffolk (the default) is unchanged: the old rule (drop every share under 5%) gives the same towns and voters
  const d = S.MA_DISTRICTS.find((x) => x.n === "11th Suffolk" && x.c === "House");
  const tot = {}; for (const x of S.MA_DISTRICTS) if (x.c === "House") for (const [t, s] of x.t) tot[t] = (tot[t] || 0) + s;
  const oldIds = d.t.map(([t, s]) => [t, Math.min(1, s / Math.max(1, tot[t]))]).filter(([, s]) => s >= 0.05).map(([t]) => t);
  const R = S.repStart(M, { chamber: "House", district: "11th Suffolk" });
  assert.deepEqual(R.parts.map((p) => p.id), oldIds, "11th Suffolk keeps the same towns");
  const oldVoters = M.hh.filter((h) => { const z = M.zones[h.zone]; const i = oldIds.indexOf(z.id); if (i < 0) return false;
    const share = Math.min(1, d.t.find(([t]) => t === z.id)[1] / Math.max(1, tot[z.id]));
    return (((h.uid * 2654435761 + R.dist.length * 7919) >>> 0) % 1000) < share * 1000; }).map((h) => h.uid);
  assert.deepEqual(S.repHH(M, R).map((h) => h.uid), oldVoters, "11th Suffolk keeps the same voters");
  assert.ok(oldVoters.length > 0);
});

// Money is conserved: the books of the whole economy (tests/money.cjs). Every month, the change in all the money in the economy
// must equal the money that crossed the border; anything left over beyond rounding (1e-6 of the month's GDP) is a leak and fails.
// the name includes "saved economy restores" so the test:quick pattern runs it (package.json is outside this job's folder)
test("Money is conserved: ledger of the corridor's and Greater Boston's books over 24 months, and a saved economy restores the same total", () => {
  const { totalMoney, stepLedger } = require("./money.cjs");
  const TOL = 1e-6;// of the month's GDP: rounding only
  for (const place of ["corridor", "gb"]) for (const childcare of [false, true]) {
    const M = S.newModel(Object.assign({ seed: 1 }, PLACES[place]())), P = Object.assign({}, S.DEFAULTS, { childcare });
    let worst = null;
    for (let t = 0; t < 24; t++) {
      const r = stepLedger(S, M, P);
      assert.ok(Number.isFinite(r.leftover), `${place} month ${r.t}: the books add up to a number`);
      assert.ok(Math.abs(r.leftover) <= TOL * Math.max(1, Math.abs(r.ngdp)),
        `${place}${childcare ? " (childcare subsidy)" : ""} month ${r.t}: ${r.leftover} of money appeared or vanished ` +
        `(${(r.leftover / r.ngdp).toExponential(2)} of the month's GDP ${r.ngdp.toFixed(1)}; border flow ${r.border.toFixed(2)})`);
      if (!worst || Math.abs(r.leftover) > Math.abs(worst.leftover)) worst = r;
    }
    console.log(`money ledger (${place}${childcare ? ", childcare subsidy" : ""}, seed 1, 24 months): largest monthly leftover ` +
      `${worst.leftover.toExponential(2)} model units in month ${worst.t} (${(worst.leftover / worst.ngdp).toExponential(2)} of that month's GDP)`);
    // the border flows are recorded every month
    for (const k of ["exports", "imports", "migIn", "migOut", "travel"]) assert.ok(Number.isFinite(M.flow[k]), `${place}: M.flow.${k} is recorded`);
    // a save keeps every bit of money
    const back = S.cloneModel(M), a = totalMoney(M), b = totalMoney(back);
    assert.ok(Math.abs(a - b) <= 1e-9 * Math.abs(a), `${place}: saved total ${b} matches ${a}`);
  }
});

// Without the subsidy, the lowest-paid families pay neighbors for informal care: the state pays nothing, and the money lands with
// the sitters the same month. With the subsidy, the bill is split as it always was. The old childcare block is loaded into a second
// engine so the subsidy-on months can be compared with the same seed.
// the name includes "saved economy restores" so the test:quick pattern runs it (package.json is outside this job's folder)
test("Money is conserved: childcare paid to informal sitters reaches neighbors, the state pays only with the subsidy, and a saved economy restores it", () => {
  const OLD_CARE = `  {let spend=0,gov=0;for(const h of M.hh){const c=h.kids&&h.kids.length?careCost(M,h):0;h.ccNeed=c;if(!c||h.emp===null)continue;const need=c*(h.pt||h.ptx?0.5:1);
      const pay=P.childcare?Math.min(need,0.07*Math.max(0,h.gross||0)):(h.gross||0)<0.25*aws?Math.min(need,0.15*Math.max(0,h.gross||0)):need;h.savings-=pay;h.inc-=pay;h.bCc=pay;spend+=need;gov+=need-pay;}
    M.careSpend=spend;M.careGov=gov;transfers+=gov;}
`;
  let swapped = false;
  const OLD = require("./helpers.cjs").load((f, s) => {
    if (f !== "model.js") return s;
    const i = s.indexOf("  {let spend=0,gov=0,inf=0;"), j = s.indexOf("  if(M.zones&&M.transit){", i);
    if (i < 0 || j < 0) return s;
    swapped = true;
    return s.slice(0, i) + OLD_CARE + s.slice(j);
  });
  assert.ok(swapped, "the childcare block was found and swapped in the comparison engine");
  const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)), `${what}: ${a} vs ${b}`);

  // with the subsidy on, nothing changes: the same seed gives the same state share of the bill every month
  for (const place of ["corridor", "gb"]) {
    const P = Object.assign({}, S.DEFAULTS, { childcare: true });
    const a = S.newModel(Object.assign({ seed: 3 }, PLACES[place]())), b = OLD.newModel(Object.assign({ seed: 3 }, PLACES[place]()));
    for (let t = 0; t < 12; t++) {
      S.step(a, P); OLD.step(b, P);
      assert.ok(b.careGov > 0, `${place} month ${a.t}: the subsidy pays something`);
      near(a.careGov, b.careGov, `${place} month ${a.t}: careGov with the subsidy`);
      near(a.careSpend, b.careSpend, `${place} month ${a.t}: careSpend with the subsidy`);
      assert.equal(a.careInformal, 0, `${place} month ${a.t}: no informal care with the subsidy`);
    }
  }

  // with the subsidy off, the state pays nothing and the bill is only what families pay
  const P = Object.assign({}, S.DEFAULTS);
  const M = S.newModel(Object.assign({ seed: 1 }, PLACES.corridor())), M0 = OLD.newModel(Object.assign({ seed: 1 }, PLACES.corridor()));
  S.step(M, P); OLD.step(M0, P);
  assert.ok(M0.careGov > 0, "the old block charged the state for a program that was off");
  let informalSeen = 0;
  for (let t = 0; t < 12; t++) {
    if (t) S.step(M, P);
    assert.equal(M.careGov, 0, `month ${M.t}: the state pays no childcare when the subsidy is off`);
    const paid = M.hh.reduce((a, h) => a + (h.bCc || 0), 0);
    near(M.careSpend, paid, `month ${M.t}: careSpend is what families paid`);
    // what families paid sitters shows up the same month as neighbors' income, all of it, and only with households not at work
    const sit = M.hh.filter((h) => h.bSit > 0), got = sit.reduce((a, h) => a + h.bSit, 0);
    near(got, M.careInformal, `month ${M.t}: sitters' income matches what families paid them`);
    assert.ok(M.careInformal <= M.careSpend + 1e-9, `month ${M.t}: informal care is part of the bill`);
    // the clearly informal payments (well under half a center's price) are all counted
    const surely = M.hh.reduce((a, h) => a + (h.emp !== null && h.bCc > 0 && h.bCc < 0.49 * h.ccNeed ? h.bCc : 0), 0);
    assert.ok(M.careInformal >= surely - 1e-9, `month ${M.t}: informal ${M.careInformal} covers the low-pay payments ${surely}`);
    // sitters are neighbors not at work (a few find a job or move later in the same month, so this is a share, not all)
    if (sit.length) assert.ok(sit.filter((h) => h.emp === null).length >= 0.8 * sit.length, `month ${M.t}: sitters are mostly not working`);
    informalSeen += M.careInformal;
  }
  assert.ok(informalSeen > 0, "some low-pay families used informal care");

  // a save keeps this month's sitter income
  const back = S.cloneModel(M);
  assert.equal(back.careInformal, M.careInformal);
  near(back.hh.reduce((a, h) => a + (h.bSit || 0), 0), M.hh.reduce((a, h) => a + (h.bSit || 0), 0), "saved sitter income");
});

// When a boss doesn't pay for cash work, the money stays with the firm instead of vanishing. Two test engines force a theft on every
// cash worker in the first month and record each one: the current engine, and one with the old line (the worker loses the pay, no one keeps it).
// the name includes "saved economy restores" so the test:quick pattern runs it (package.json is outside this job's folder)
test("Money is conserved: cash wages a boss didn't pay stay with the firm, and a saved economy restores them", () => {
  const { stepLedger } = require("./money.cjs");
  const THEFT = "if(hu(h.uid,t*11+5)<0.005*(M.zones&&M.zones[h.zone]&&M.zones[h.zone].workerCtr?0.4:1)){const lost=h.wage*0.75;";
  const TOLL = "M.wageTheft=(M.wageTheft||0)+lost;";
  const forced = (old) => require("./helpers.cjs").load((f, s) => {
    if (f !== "model.js") return s;
    assert.ok(s.includes(THEFT) && s.includes(TOLL), "the wage-theft line was found");
    // force the theft (on top of the usual check, so the engine draws the same numbers) and record what moved
    s = s.replace(THEFT, "if(hu(h.uid,t*11+5)<0.005*(M.zones&&M.zones[h.zone]&&M.zones[h.zone].workerCtr?0.4:1)||M.__force){const __s0=h.savings,__f=h.firm,__c0=__f.cash;const lost=h.wage*0.75;");
    if (old) s = s.replace("h.firm.cash+=lost;", "");
    return s.replace(TOLL, TOLL + "(M.__thefts=M.__thefts||[]).push({h,lost,dS:h.savings-__s0,dC:__f.cash-__c0});");
  });
  const NEW = forced(false), OLD = forced(true);
  const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)), `${what}: ${a} vs ${b}`);
  const P = Object.assign({}, S.DEFAULTS);
  const a = NEW.newModel(Object.assign({ seed: 1 }, PLACES.corridor())), b = OLD.newModel(Object.assign({ seed: 1 }, PLACES.corridor()));
  a.__force = b.__force = true;
  const ra = stepLedger(NEW, a, P), rb = stepLedger(OLD, b, P);

  // every forced theft lowers the worker's savings and raises the firm's cash by exactly the stolen pay
  assert.ok(a.__thefts && a.__thefts.length > 10, "there are cash workers to rob");
  let tot = 0;
  for (const x of a.__thefts) {
    assert.ok(x.lost > 0, "a theft takes some pay");
    near(x.dS, -x.lost, "the worker's savings fall by the stolen pay");
    near(x.dC, x.lost, "the firm's cash rises by the same amount");
    tot += x.lost;
  }
  // the running total and the worker's story line are as before
  near(a.wageTheft, tot, "M.wageTheft counts every stolen wage");
  const told = a.__thefts.filter((x) => x.h.story.some((s) => s.t === a.t && s.txt.startsWith("A boss didn’t pay for three weeks of cash work: ")));
  assert.equal(told.length, a.__thefts.length, "each robbed worker's story says so");
  // the same month, same seed: the old line lost exactly the stolen pay from the books, the fix loses none of it
  assert.equal(b.__thefts.length, a.__thefts.length, "both engines rob the same workers");
  near(b.wageTheft, a.wageTheft, "both engines steal the same pay");
  near(rb.leftover - ra.leftover, -tot, "the old line leaked exactly the stolen pay");

  // a save keeps the running total
  const back = NEW.cloneModel(a);
  assert.equal(back.wageTheft, a.wageTheft);
});

// Flood repairs are charged once: construction gets the full cost over 6 months, flooded homeowners pay their half of their
// own home's cost month by month inside step(), and business owners pay only the rest. Checked for a flood that starts inside
// step() (a high sea) and for one applied with applyShock between steps, which tests/money.cjs can't see happen.
test("Flood repairs balance the books", () => {
  const { totalMoney, stepLedger } = require("./money.cjs");
  const TOL = 1e-6;// of the month's GDP: the same tolerance as the money test above
  const P = Object.assign({}, S.DEFAULTS), Pseas = Object.assign({}, P, { seas: true });
  const base = S.newModel(Object.assign({ seed: 1 }, PLACES.gb()));
  for (let t = 0; t < 12; t++) S.step(base, P);
  assert.ok(base.firms.some((f) => S.SECTORS[f.sec || 0].id === "build"), "the region has construction firms to pay");
  const check = (r, how) => assert.ok(Math.abs(r.leftover) <= TOL * Math.max(1, Math.abs(r.ngdp)),
    `${how} month ${r.t}: ${r.leftover} of money appeared or vanished (border flow ${r.border.toFixed(2)})`);
  for (const how of ["inside step()", "applyShock between steps"]) {
    const M = S.cloneModel(base);let paid = 0, own = 0;
    if (how === "inside step()") {
      M.sea = 6;// six feet of sea-level rise: a flood inside this step is all but certain
      const r = stepLedger(S, M, Pseas);
      assert.ok(M.lastFlood && M.lastFlood.t === M.t, "a flood started inside step()");
      check(r, how);paid += M.flow.repair;own += M.flow.repairOwn;
    } else {
      M.sea = 3;// three feet of sea-level rise: Winthrop, East Boston and Revere flood hard
      const owners = M.hh.filter((h) => !h.renter).map((h) => [h, h.savings]), before = totalMoney(M);
      S.applyShock(M, "flood");
      assert.ok(M.lastFlood && M.lastFlood.t === M.t, "the flood happened");
      for (const [h, s] of owners) assert.equal(h.savings, s, "homeowners' savings don't drop at the moment of the flood");
      assert.equal(totalMoney(M), before, "no money moves when the flood hits");
    }
    const F = M.lastFlood;
    assert.ok(F.homes > 0 && F.repair > 0 && F.own > 0, `${how}: the flood damaged homes, some of them owned`);
    // the rest of the 8 months (no more rising seas, so no second flood)
    for (let t = how === "inside step()" ? 1 : 0; t < 8; t++) {
      const r = stepLedger(S, M, P);check(r, how);paid += M.flow.repair;own += M.flow.repairOwn;
    }
    // construction receives the full repair cost; homeowners paid their half, less any who moved away (business owners covered those)
    assert.ok(Math.abs(paid - F.repair) <= 1e-9 * F.repair, `${how}: construction got ${paid} of the ${F.repair} repair cost`);
    assert.ok(own > 0.9 * F.own && own <= F.own * (1 + 1e-9), `${how}: homeowners paid ${own} of their ${F.own} share`);
    assert.ok(!M.repairLeft && !M.repairSpend && !M.repairOwn, `${how}: the repair bill is finished after 6 months`);
  }
  // a save in the middle of the repairs keeps the homeowners' bill
  const M = S.cloneModel(base);M.sea = 3;S.applyShock(M, "flood");S.step(M, P);
  const C = S.cloneModel(M);
  assert.ok(Object.keys(M.repairOwn).length > 0, "flooded homeowners still owe something");
  assert.equal(JSON.stringify(C.repairOwn), JSON.stringify(M.repairOwn), "a saved economy restores what flooded homeowners still owe");
  assert.equal(C.repairLeft, 5);
});

test("Spending on an empty industry leaves the region", () => {
  const { stepLedger } = require("./money.cjs");
  const TOL = 1e-6;// of the month's GDP: the same tolerance as the money test above
  const P = Object.assign({}, S.DEFAULTS);
  const M = S.newModel(Object.assign({ seed: 1 }, PLACES.gb()));
  for (let t = 0; t < 12; t++) S.step(M, P);
  const H = S.SECTORS.findIndex((x) => x.id === "health");
  // close every hospital and clinic (and any that open again), between steps, so no money moves inside a month
  const closeHealth = () => {
    for (const f of M.firms.filter((f) => (f.sec || 0) === H))
      for (const h of f.workers.slice()) { h.emp = null; h.firm = null; h.wage = 0; }
    M.firms = M.firms.filter((f) => (f.sec || 0) !== H);
  };
  closeHealth();
  assert.ok(!M.firms.some((f) => (f.sec || 0) === H), "the region has no health care firms");
  for (let m = 0; m < 3; m++) {
    closeHealth();
    const r = stepLedger(S, M, P), F = M.flow;
    assert.ok(Math.abs(r.leftover) <= TOL * Math.max(1, Math.abs(r.ngdp)),
      `month ${r.t}: ${r.leftover} of money appeared or vanished (border flow ${r.border.toFixed(2)})`);
    // Medicare and medical bills are still paid, to providers outside the region, and counted as imports
    assert.ok(M.medicare > 0, "retirees' Medicare is still paid");
    assert.ok(F.outside[H] >= M.medicare * (1 - 1e-9), `month ${r.t}: unplaced health care ${F.outside[H]} covers Medicare ${M.medicare}`);
    assert.ok(F.imports >= F.outside.reduce((a, b) => a + b, 0), `month ${r.t}: imports include the unplaced spending`);
    assert.ok(F.imports > F.outside[H], `month ${r.t}: households' own imports are still there too`);
  }
});

test("Health care never stays empty", () => {
  // high_tax_ubi from tests/stress.cjs: the corridor map, 20 years. Seed 101 used to lose every hospital and clinic by month 144:
  // nurses laid off from short-staffed hospitals asked for more than hospitals offered, and once the last one closed no new one opened
  const H = S.SECTORS.findIndex((x) => x.id === "health");
  for (const seed of [101, 202]) {
    const P = Object.assign({}, S.DEFAULTS, { incomeTax: 25, ubi: 20 });
    const M = S.newModel(Object.assign({ seed }, PLACES.corridor()));
    let empty = 0;
    for (let t = 0; t < 240; t++) {
      S.step(M, P);
      empty = M.firms.some((f) => (f.sec || 0) === H) ? 0 : empty + 1;
      assert.ok(empty < 6, `seed ${seed}, month ${t}: no health care firm for ${empty} months in a row`);
    }
  }
});
