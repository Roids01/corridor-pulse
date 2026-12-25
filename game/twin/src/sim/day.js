// The simulated weekday: every rider walks to a stop, waits, boards the next
// bus that goes their way if there is room, and gets off where they planned.
import { KIND, TRANSIT } from './travel.js';
import { draw, portion } from './rng.js';

const GIVE_UP = 75 * 60; // seconds at a stop before a rider finds another way
// Share of weekday boardings by hour, for riders the census can't place.
const HOURS = [0.3, 0.1, 0.05, 0.05, 0.4, 2.2, 5.5, 8.6, 8, 5.6, 4.9, 5, 5.3, 5.6, 7.2, 8.8, 9, 8.4, 6, 4.2, 3, 2.2, 1.6, 1];

// Riders whose trip doesn't start or end with a Chelsea resident or job:
// Revere to Malden, East Boston to Wonderland, visitors. There are just enough
// to bring each route up to its MBTA count, spread by where people and jobs
// are along the route.
export function otherRiders(schedule, gaps, seed) {
  const out = [];
  schedule.routes.forEach((route, ri) => {
    const count = Math.max(0, Math.round(gaps[route.id] || 0));
    if (!count) return;
    // Riders turn up when buses run: each trip's share follows the hour.
    const trips = [];
    schedule.patterns.forEach((p) => { if (p.route === ri) for (const [start, run] of p.trips) trips.push([p, start, p.runs[run]]); });
    const perHour = new Map();
    for (const [, start] of trips) { const h = Math.floor(start / 3600) % 24; perHour.set(h, (perHour.get(h) || 0) + 1); }
    const each = portion(count, trips.map(([, start]) => { const h = Math.floor(start / 3600) % 24; return HOURS[h] / perHour.get(h); }));
    const pulls = new Map();
    let id = 0;
    trips.forEach(([p, start, run], k) => {
      if (!pulls.has(p)) {
        pulls.set(p, p.stops.map((s) => {
          const st = schedule.stops[s];
          return st[4] ? 260 : 40 + st[6] * (st[5] >= 0 ? 2.5 : 1);
        }));
      }
      const pull = pulls.get(p);
      for (let j = 0; j < each[k]; j++) {
        const key = ri * 100000 + id++;
        // At least one end is outside Chelsea, a few stops apart.
        let a = 0;
        let b = p.stops.length - 1;
        for (let t = 0; t < 12; t++) {
          let x = pickFrom(pull, draw(seed, key, 100 + t));
          let y = pickFrom(pull, draw(seed, key, 200 + t));
          if (x > y) [x, y] = [y, x];
          if (y - x >= 3 && !(schedule.stops[p.stops[x]][4] && schedule.stops[p.stops[y]][4])) { a = x; b = y; break; }
        }
        out.push({ route: ri, board: p.stops[a], alight: p.stops[b], start: Math.round(start + run[a] - draw(seed, key, 300) * 480) });
      }
    });
  });
  return out;
}

function pickFrom(weights, u) {
  let left = u * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weights.length; i++) { left -= weights[i]; if (left < 0) return i; }
  return weights.length - 1;
}

export function runDay({ world, timetable: tt, planner, tours, way, M, others, onProgress = () => {} }) {
  // ---- Riders: one row per one-way trip by bus or train ----
  const rows = [];
  let noWayBack = 0;
  for (let i = 0; i < tours.n; i++) {
    if (way[i] !== TRANSIT || !tours.on[i]) continue;
    const p = M.plan.subarray(i * 7, i * 7 + 7);
    rows.push({ tour: i, back: 0, route: -1, start: tours.out[i], b1: p[0], a1: p[1], b2: p[2], a2: p[3], walkIn: p[4], change: p[5], walkOut: p[6] });
    const near = world.nodeStops(tours.a[i]);
    const far = tours.anchor[i] >= 0 ? world.nodeStops(world.anchors[tours.anchor[i]].node) : world.placeStops(tours.place[i]);
    const leave = tours.out[i] + Math.round(M.transit[i] * 60) + tours.stay[i];
    const r = tours.kind[i] === KIND.inbound ? planner.plan(near, leave, far) : planner.plan(far, leave, near);
    if (r && r.end - leave < 4 * 3600) rows.push({ tour: i, back: 1, route: -1, start: leave, b1: r.board[0], a1: r.alight[0], b2: r.board[1], a2: r.alight[1], walkIn: r.walkIn, change: r.change, walkOut: r.walkOut });
    else noWayBack++;
  }
  onProgress(0.5);
  for (const o of others) rows.push({ tour: -1, back: 0, route: o.route, start: o.start, b1: o.board, a1: o.alight, b2: -1, a2: -1, walkIn: 0, change: 0, walkOut: 0 });

  const n = rows.length;
  const R = {
    n, tour: Int32Array.from(rows, (r) => r.tour), back: Uint8Array.from(rows, (r) => r.back), start: Int32Array.from(rows, (r) => r.start),
    walkIn: Int32Array.from(rows, (r) => r.walkIn), walkOut: Int32Array.from(rows, (r) => r.walkOut),
    stops: Int16Array.from(rows.flatMap((r) => [r.b1, r.a1, r.b2, r.a2])),
    on: new Int32Array(n * 2).fill(-1), off: new Int32Array(n * 2).fill(-1), // seconds
    pattern: new Int16Array(n * 2).fill(-1), trip: new Int16Array(n * 2).fill(-1),
    ready: new Int32Array(n * 2).fill(-1), end: new Int32Array(n).fill(-1), crowded: new Int32Array(n), passed: new Uint8Array(n),
  };
  const leg = new Uint8Array(n); // which bus of the trip each rider is on

  // ---- Every bus at every stop, in time order ----
  const total = tt.patterns.reduce((s, p) => s + p.dep.length, 0);
  const evP = new Int16Array(total);
  const evK = new Int32Array(total);
  const evT = new Int32Array(total);
  let e = 0;
  tt.patterns.forEach((p, pi) => { for (let k = 0; k < p.dep.length; k++) { evP[e] = pi; evK[e] = k; evT[e++] = p.dep[k]; } });
  const order = Uint32Array.from({ length: total }, (_, i) => i).sort((a, b) => evT[a] - evT[b] || a - b);

  const queue = Array.from({ length: tt.stopCount }, () => []);
  for (let r = 0; r < n; r++) {
    R.ready[r * 2] = R.start[r] + R.walkIn[r];
    queue[R.stops[r * 4]].push(r);
  }
  for (const q of queue) q.sort((a, b) => R.ready[a * 2] - R.ready[b * 2] || a - b);
  const aboard = tt.patterns.map((p) => new Array(p.trips));
  const load = tt.patterns.map((p) => new Uint16Array(p.dep.length));
  const boardings = new Int32Array(tt.routes.length);
  const boardingsHere = new Int32Array(tt.routes.length); // at stops in Chelsea
  let turnedAway = 0;
  let crowdedSeconds = 0;
  let rideSeconds = 0;

  for (let q = 0; q < total; q++) {
    const i = order[q];
    const pi = evP[i];
    const p = tt.patterns[pi];
    const k = Math.floor(evK[i] / p.n);
    const at = evK[i] % p.n;
    const stop = p.stops[at];
    const t = evT[i];
    const riders = aboard[pi][k] || (aboard[pi][k] = []);
    // Off first.
    if (at > 0 && riders.length) {
      let keep = 0;
      for (const r of riders) {
        const l = leg[r];
        if (R.stops[r * 4 + l * 2 + 1] !== stop) { riders[keep++] = r; continue; }
        R.off[r * 2 + l] = t;
        if (l === 0 && R.stops[r * 4 + 2] >= 0) {
          leg[r] = 1;
          R.ready[r * 2 + 1] = t + rows[r].change;
          queue[R.stops[r * 4 + 2]].push(r);
        } else R.end[r] = t + R.walkOut[r];
      }
      riders.length = keep;
    }
    if (at === p.n - 1) continue;
    // Then on, first come first served, until the bus is full.
    const wait = queue[stop];
    if (wait.length) {
      let keep = 0;
      for (let w = 0; w < wait.length; w++) {
        const r = wait[w];
        const l = leg[r];
        const ready = R.ready[r * 2 + l];
        if (ready > t) { wait[keep++] = r; continue; }
        if (t - ready > GIVE_UP) continue; // finds another way
        const goes = tt.place[pi][R.stops[r * 4 + l * 2 + 1]] > at && (rows[r].route < 0 || rows[r].route === p.route);
        if (!goes) { wait[keep++] = r; continue; }
        if (riders.length >= p.cap.full) { turnedAway++; if (R.passed[r] < 255) R.passed[r]++; wait[keep++] = r; continue; }
        riders.push(r);
        R.on[r * 2 + l] = t; R.pattern[r * 2 + l] = pi; R.trip[r * 2 + l] = k;
        boardings[p.route]++;
        if (world.schedule.stops[stop][4]) boardingsHere[p.route]++;
      }
      wait.length = keep;
    }
    load[pi][evK[i]] = riders.length;
    const next = p.dep[evK[i] + 1] - t;
    rideSeconds += next * riders.length;
    if (riders.length > p.cap.crowded) {
      crowdedSeconds += next * riders.length;
      for (const r of riders) R.crowded[r] += next;
    }
  }
  let stranded = noWayBack;
  for (let r = 0; r < n; r++) if (R.end[r] < 0 && R.tour[r] >= 0) stranded++;
  onProgress(1);
  return { riders: R, load, boardings, boardingsHere, turnedAway, stranded, crowdedSeconds, rideSeconds };
}
