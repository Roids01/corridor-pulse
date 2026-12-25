// Who goes where, when and how. Builds each person's round trip for the day
// (work, school or an errand) and picks a way to travel by weighing time,
// money and habit. The habit part is fitted so each tract matches the census.
import { draw, gumbel, shuffle, makeRng, portion, expand } from './rng.js';
import { SCHOOL } from './residents.js';

export const WAYS = ['drive', 'carpool', 'transit', 'walk', 'bike', 'other'];
export const [DRIVE, CARPOOL, TRANSIT, WALK, BIKE, OTHER] = [0, 1, 2, 3, 4, 5];
export const KIND = { work: 0, school: 1, college: 2, errand: 3, inbound: 4 };
const WAYS_N = WAYS.length;
const LEAVE_BINS = [0, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 10, 11, 12, 16, 24]; // hours, table B08302
const ERRAND_HOURS = [[9, 7], [10, 10], [11, 11], [12, 11], [13, 9], [14, 8], [15, 9], [16, 10], [17, 11], [18, 8], [19, 4], [20, 2]];
const H = 3600;

// Tours are kept in flat arrays so they move quickly between threads.
export function makeTours(world, residents, model, seed) {
  const { jobs, tracts, anchors, places } = world;
  const rows = [];
  const rand = makeRng(seed * 7919 + 3);
  const { people, households } = residents;
  const homeNode = (p) => world.homeNodes[households[p.household].home];
  const stay = (id) => draw(seed, id, 91);
  const byTract = tracts.map(() => []);
  people.forEach((p, i) => { if (p.works) byTract[p.tract].push(i); });

  byTract.forEach((list, tract) => {
    shuffle(list, rand);
    const t = world.census.tracts[tracts[tract]];
    // Working from home: exact count, adults only, a little likelier with a higher income.
    const ranked = list.filter((i) => people[i].household >= 0 && people[i].age >= 22)
      .map((i) => [rand() * (0.5 + Math.min(2, households[people[i].household].income / 90000)), i]).sort((a, b) => b[0] - a[0]);
    for (const [, i] of ranked.slice(0, t.commute.home)) { people[i].remote = true; }
    const going = list.filter((i) => !people[i].remote);
    // Workplaces dealt out in the shares LODES reports for this tract.
    const flows = jobs.out[tract];
    const deck = shuffle(expand(portion(going.length, flows.map((f) => f[1]))), rand);
    const leave = shuffle(expand(portion(going.length, t.leave)), rand);
    going.forEach((i, k) => {
      const p = people[i];
      if (p.household < 0) return;
      const to = flows[deck[k]][0];
      const bin = leave[k];
      const lo = LEAVE_BINS[bin] || 3.5;
      const hi = bin === 13 ? 20 : LEAVE_BINS[bin + 1];
      const out = (lo + rand() * (hi - lo)) * H;
      const hours = rand() < model.work.partDayShare ? 4 + rand() * 2 : model.work.fullDayHours + (rand() - 0.5) * 1.6;
      rows.push({ person: i, kind: KIND.work, tract, a: homeNode(p), anchor: to < 0 ? -1 - to : -1, place: to < 0 ? -1 : to, out, stay: hours * H, on: stay(i) < model.work.attendance });
    });
  });

  // School and college.
  const schoolFor = { [SCHOOL.nursery]: ['elc'], [SCHOOL.k]: ['elc'], [SCHOOL.g1]: ['burke'], [SCHOOL.g5]: ['clark', 'williams'], [SCHOOL.g9]: ['chs'] };
  people.forEach((p, i) => {
    if (!p.school || p.household < 0) return;
    if (p.school === SCHOOL.college) {
      if (p.works && rand() < 0.6) return; // their work trip is the one that counts
      let u = rand();
      const c = Math.max(0, world.colleges.findIndex((x) => (u -= x.share) < 0));
      const col = world.colleges[c];
      const out = (8 + rand() * 4.5) * H;
      rows.push({ person: i, kind: KIND.college, tract: p.tract, a: homeNode(p), anchor: col.anchor, place: col.anchor >= 0 ? -1 : places.length + c, out, stay: (3 + rand() * 3) * H, on: stay(i) < 0.7 });
      return;
    }
    const a = homeNode(p);
    const options = schoolFor[p.school].map((id) => world.schools[id]);
    const s = options.sort((x, y) => anchors[x].tree.dist[a] - anchors[y].tree.dist[a])[0];
    const start = p.school === SCHOOL.g9 ? 7.55 : 7.95;
    rows.push({ person: i, kind: KIND.school, tract: p.tract, a, anchor: s, place: -1, out: (start - 0.35 + rand() * 0.3) * H, stay: (6.6 + rand() * 0.6) * H, on: stay(i) < model.school.attendance });
  });

  // Errands: shops, clinics, food, visits. Pull falls off with distance.
  const pulls = tracts.map((_, tract) => {
    const [cx, cy] = world.tractXY[tract];
    const f = (x, y, w) => w * Math.exp(-Math.hypot(x - cx, y - cy) / 1000 / model.errands.distanceDecayKm);
    const w = [...world.blockXY.map(([x, y], i) => f(x, y, jobs.blocks[i][4])), ...places.map((p, i) => f(world.placeXY[i][0], world.placeXY[i][1], p[5]))];
    let sum = 0;
    return Float64Array.from(w, (v) => (sum += v));
  });
  const hours = Float64Array.from(ERRAND_HOURS, ((s) => ([, w]) => (s += w))(0));
  const pick = (cum) => {
    const u = rand() * cum[cum.length - 1];
    let lo = 0;
    let hi = cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] > u) hi = m; else lo = m + 1; }
    return lo;
  };
  people.forEach((p, i) => {
    if (p.age < 16 || p.household < 0) return;
    // People who already leave for work or school run fewer errands.
    const busy = (p.works && !p.remote) || p.school > 0;
    const chance = model.errands.toursPerAdult * (busy ? 0.6 : 1.45) * (p.age > 80 ? 0.6 : 1);
    if (rand() >= chance) return;
    const d = pick(pulls[p.tract]);
    const local = d < jobs.blocks.length;
    let out = (ERRAND_HOURS[pick(hours)][0] + rand()) * H;
    if (busy) out = Math.max(out, (17.2 + rand() * 2.5) * H);
    rows.push({ person: i, kind: KIND.errand, tract: p.tract, a: homeNode(p), anchor: local ? d : -1, place: local ? -1 : d - jobs.blocks.length, out, stay: (0.4 + rand() * 1.6) * H, on: true });
  });

  // People who work in Chelsea and live somewhere else.
  const deck = [];
  jobs.in.forEach(([place, block, n]) => { for (let k = 0; k < n; k++) deck.push([place, block]); });
  const leaveAll = tracts.map((g) => world.census.tracts[g].leave).reduce((s, l) => s.map((v, k) => v + l[k]));
  const leave = shuffle(expand(portion(deck.length, leaveAll)), rand);
  deck.forEach(([place, block], k) => {
    const lo = LEAVE_BINS[leave[k]] || 3.5;
    const hi = leave[k] === 13 ? 20 : LEAVE_BINS[leave[k] + 1];
    const hoursIn = rand() < model.work.partDayShare ? 4 + rand() * 2 : model.work.fullDayHours + (rand() - 0.5) * 1.6;
    // `a` is always the Chelsea end, so these trips run place -> a -> place.
    rows.push({ person: -1, kind: KIND.inbound, tract: jobs.blocks[block][0], a: anchors[block].node, anchor: -1, place, out: (lo + rand() * (hi - lo)) * H, stay: hoursIn * H, on: draw(seed, k, 92) < model.work.attendance });
  });

  const n = rows.length;
  const T = {
    n,
    person: Int32Array.from(rows, (r) => r.person), kind: Uint8Array.from(rows, (r) => r.kind), tract: Uint8Array.from(rows, (r) => r.tract),
    a: Uint16Array.from(rows, (r) => r.a), anchor: Int16Array.from(rows, (r) => r.anchor), place: Int16Array.from(rows, (r) => r.place),
    out: Int32Array.from(rows, (r) => r.out), stay: Int32Array.from(rows, (r) => r.stay), on: Uint8Array.from(rows, (r) => (r.on ? 1 : 0)),
  };
  return T;
}

// Travel times for every tour and every way to go. Only depends on the
// timetable and the roads, so a fare or rent change can reuse them.
export function measure(world, tours, planner, model, onProgress = () => {}) {
  const n = tours.n;
  const M = {
    transit: new Float32Array(n).fill(Infinity), // door to door, minutes
    transitCost: new Float32Array(n).fill(Infinity), // weighted minutes, without the fare
    drive: new Float32Array(n), driveKm: new Float32Array(n), gate: new Int16Array(n).fill(-1), walk: new Float32Array(n).fill(Infinity),
    plan: new Int16Array(n * 7).fill(-1), // board, alight, board, alight, walk in, change, walk out
    rapid: new Uint8Array(n), // 1 when the trip needs a subway fare
  };
  const W = model.choice;
  for (let i = 0; i < n; i++) {
    if (i % 4000 === 0) onProgress(i / n);
    const inbound = tours.kind[i] === KIND.inbound;
    const near = world.nodeStops(tours.a[i]);
    const a = tours.a[i];
    let far;
    if (tours.anchor[i] >= 0) {
      const { tree, node } = world.anchors[tours.anchor[i]];
      const d = tree.dist[a];
      M.walk[i] = d / model.walk.metersPerMinute;
      M.driveKm[i] = (d * 1.15) / 1000;
      M.drive[i] = 3.5 + (M.driveKm[i] / 19) * 60;
      far = world.nodeStops(node);
    } else {
      const place = tours.place[i];
      const best = world.driveOut(a, place);
      M.drive[i] = best.minutes; M.driveKm[i] = best.km; M.gate[i] = best.gate;
      const crow = world.crowKm(a, place);
      if (crow < 6) M.walk[i] = (crow * 1300) / model.walk.metersPerMinute;
      far = world.placeStops(place);
    }
    // A short walk always beats a bus, so skip the search.
    if (M.walk[i] < 7 || !near.length || !far.length) continue;
    const r = inbound ? planner.plan(far, tours.out[i], near) : planner.plan(near, tours.out[i], far);
    if (!r) continue;
    const total = (r.end - tours.out[i]) / 60;
    if (total > 210) continue;
    M.transit[i] = total;
    // Past a hub the last leg is mostly a train ride, so only part of it is walking.
    const outside = inbound ? r.walkIn : r.walkOut;
    const inside = inbound ? r.walkOut : r.walkIn;
    const walkMin = (inside + r.change + (tours.anchor[i] >= 0 ? outside : Math.min(outside, 480))) / 60;
    M.transitCost[i] = total + walkMin * (W.walkWeight - 1) + (r.legs - 1) * W.transferMinutes;
    const hubStop = inbound ? r.board[0] : r.alight[r.legs - 1];
    M.rapid[i] = tours.anchor[i] < 0 && outside > 900 && world.isHub(hubStop) ? 1 : 0;
    for (let k = 0; k < r.legs; k++) if (world.rapidRouteOnly(r.board[k], r.alight[k])) M.rapid[i] = 1;
    M.plan.set([r.board[0], r.alight[0], r.board[1], r.alight[1], Math.min(32000, r.walkIn), Math.min(32000, r.change), Math.min(32000, r.walkOut)], i * 7);
  }
  return M;
}

// Weighted minutes for each way to travel; lower is better.
function costs(i, tours, M, who, world, model, fares, out) {
  const W = model.choice;
  const F = model.fares;
  const kind = tours.kind[i];
  const vot = who.vot; // dollars an hour
  const minutes = (dollars) => (dollars / vot) * 60;
  const student = kind === KIND.school;
  const listed = M.rapid[i] ? fares.rapid : fares.freeRoutes && ridesFree(i, M, world, fares.freeRoutes) ? 0 : fares.bus;
  const fare = listed * (student ? F.studentShare : F.paidShare);
  const park = tours.place[i] >= 0 && kind !== KIND.inbound ? world.parking(tours.place[i]) * (kind === KIND.work ? 0.5 : 0.35) : 0;
  const peak = kind === KIND.work || kind === KIND.inbound ? 1.2 : 1;
  const drive = M.drive[i] * peak + minutes(M.driveKm[i] * W.carCostPerKm + park);
  const noCar = who.cars === 0;
  const short = who.cars > 0 && who.cars < who.adults ? 6 : 0;
  out[DRIVE] = noCar ? Infinity : drive + short;
  out[CARPOOL] = M.drive[i] * peak + 6 + minutes((M.driveKm[i] * W.carCostPerKm + park) / 2) + (noCar ? 8 : 0);
  out[TRANSIT] = M.transitCost[i] + minutes(fare);
  // The first 20 minutes on foot are fine; after that each one feels longer.
  out[WALK] = M.walk[i] < 75 ? M.walk[i] * W.walkWeight + Math.max(0, M.walk[i] - 20) * W.longWalkExtra : Infinity;
  const bike = (M.walk[i] * 80 * 60) / 1000 / 14; // minutes at 14 km/h
  out[BIKE] = bike < 45 ? bike * 1.8 : Infinity;
  out[OTHER] = M.drive[i] + 5 + minutes(4 + M.driveKm[i] * 1.6);
}

// True when a fare-free route covers every bus on the trip.
function ridesFree(i, M, world, free) {
  for (let l = 0; l < 2; l++) {
    const from = M.plan[i * 7 + l * 2];
    if (from < 0) return l > 0;
    let covered = false;
    for (const id of world.routesLinking(from, M.plan[i * 7 + l * 2 + 1])) if (free.has(id)) covered = true;
    if (!covered) return false;
  }
  return true;
}

// Everything about a traveler that affects the choice.
function traveler(i, tours, residents, model) {
  const p = tours.person[i];
  const V = model.choice.valueOfTime;
  const rate = (income, workers) => Math.min(V.max, Math.max(V.min, (income / Math.max(1, workers) / 2000) * V.shareOfWage));
  if (p < 0) return { cars: draw(model.seed, i, 40) < 0.87 ? 2 : 0, adults: 2, vot: 11 };
  const q = residents.people[p];
  const h = residents.households[q.household];
  return { cars: q.age < 17 ? 0 : h.cars, adults: h.size - h.kids, vot: rate(h.income, h.workers) };
}

// Picks a way to travel for every tour. With `habit` missing, fits it so work
// trips match the census by tract, and errands match the shares in the config.
export function chooseWays(world, residents, tours, M, model, fares, habit = null) {
  const n = tours.n;
  const cost = new Float64Array(n * WAYS_N);
  const row = new Float64Array(WAYS_N);
  const group = new Uint8Array(n);
  const nTracts = world.tracts.length;
  const G_IN = nTracts;
  const G_ERRAND = nTracts + 1;
  const G_COLLEGE = nTracts + 2;
  const way = new Uint8Array(n);
  const beta = model.choice.perMinute;
  for (let i = 0; i < n; i++) {
    const kind = tours.kind[i];
    group[i] = kind === KIND.work ? tours.tract[i] : kind === KIND.inbound ? G_IN : kind === KIND.errand ? G_ERRAND : G_COLLEGE;
    if (kind === KIND.school) { way[i] = schoolWay(i, tours, M, residents, model); continue; }
    costs(i, tours, M, traveler(i, tours, residents, model), world, model, fares, row);
    for (let w = 0; w < WAYS_N; w++) cost[i * WAYS_N + w] = row[w] === Infinity ? -Infinity : -beta * row[w] + gumbel(draw(model.seed, i, w)) * 1;
  }
  const pick = (i, h) => {
    let best = OTHER;
    let top = -Infinity;
    for (let w = 0; w < WAYS_N; w++) { const u = cost[i * WAYS_N + w] + h[w]; if (u > top) { top = u; best = w; } }
    return best;
  };
  if (!habit) {
    habit = Array.from({ length: nTracts + 3 }, () => new Float64Array(WAYS_N));
    const members = Array.from({ length: nTracts + 3 }, () => []);
    for (let i = 0; i < n; i++) if (tours.kind[i] !== KIND.school) members[group[i]].push(i);
    const target = (c, total) => { const v = WAYS.map((w) => c[w] || 0); const s = v.reduce((a, b) => a + b, 0); return v.map((x) => (x * total) / s); };
    for (let g = 0; g < nTracts; g++) fit(members[g], habit[g], target(world.census.tracts[world.tracts[g]].commute, members[g].length), pick);
    // Commuters into Chelsea: the census count of everyone who works here,
    // less the residents who work here and are already matched above.
    const rest = { ...world.census.worksHere };
    for (let g = 0; g < nTracts; g++) for (const i of members[g]) if (tours.anchor[i] >= 0) rest[WAYS[pick(i, habit[g])]] -= 1;
    for (const w of WAYS) rest[w] = Math.max(0, rest[w]);
    fit(members[G_IN], habit[G_IN], target(rest, members[G_IN].length), pick);
    const e = model.errands.shares;
    fit(members[G_ERRAND], habit[G_ERRAND], target({ drive: e.drive * 0.62, carpool: e.drive * 0.33, transit: e.transit, walk: e.walk, bike: 0.012, other: e.drive * 0.05 }, members[G_ERRAND].length), pick);
    // Students lean on transit like the average commuter, a bit more.
    for (let w = 0; w < WAYS_N; w++) habit[G_COLLEGE][w] = habit.slice(0, nTracts).reduce((s, h) => s + h[w], 0) / nTracts + (w === TRANSIT ? 0.7 : 0);
  }
  for (let i = 0; i < n; i++) if (tours.kind[i] !== KIND.school) way[i] = pick(i, habit[group[i]]);
  return { way, habit };
}

// Nudges the habit terms until the counts match, using the fixed draws.
function fit(list, h, target, pick) {
  if (!list.length) return;
  let step = 1;
  let bestErr = Infinity;
  let best = h.slice();
  for (let round = 0; round < 70; round++) {
    const got = new Float64Array(h.length);
    for (const i of list) got[pick(i, h)]++;
    let err = 0;
    for (let w = 0; w < h.length; w++) err += Math.abs(got[w] - target[w]);
    if (err < bestErr) { bestErr = err; best = h.slice(); }
    if (err <= h.length) break;
    if (round > 25) step = 0.6;
    if (round > 45) step = 0.3;
    for (let w = 0; w < h.length; w++) h[w] = target[w] < 0.5 ? -30 : Math.max(-30, h[w] + step * Math.log((target[w] + 0.5) / (got[w] + 0.5)));
  }
  h.set(best);
}

function schoolWay(i, tours, M, residents, model) {
  const p = residents.people[tours.person[i]];
  const u = draw(model.seed, i, 50);
  const meters = M.walk[i] * model.walk.metersPerMinute;
  if (p.school === SCHOOL.g9) {
    if (meters > model.school.teenTransitBeyondMeters && M.transit[i] < 60 && u < model.school.teenTransitShare) return TRANSIT;
    return meters < model.school.walkUpToMeters * 1.4 && u < 0.85 ? WALK : CARPOOL;
  }
  return meters < model.school.walkUpToMeters && u < 0.72 ? WALK : CARPOOL;
}
