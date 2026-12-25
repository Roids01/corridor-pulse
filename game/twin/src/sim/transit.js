// The timetable and the trip planner. One weekday of real MBTA trips, with
// what-if changes applied (faster segments, a detour, thinner service), and a
// round-based search (RAPTOR) for the quickest way with up to two buses.

// `lanes` says how much of each stop-to-stop hop runs along a street that gains
// or loses a bus lane: [{ cut, hours, share }], share[pattern][stop].
export function makeTimetable(schedule, model, change = {}, lanes = []) {
  const V = model.vehicles;
  const routeInfo = schedule.routes.map((r) => ({
    ...r,
    kind: V.articulated.routes.includes(r.id) ? 'articulated' : V.train.routes.includes(r.id) ? 'train' : 'bus',
  }));
  const lane = change.busLane && change.busLane.cut > 0 ? change.busLane : null;
  const detour = change.tobinClosed ? model.scenario.tobinDetourMinutes * 60 : 0;
  const patterns = schedule.patterns.map((p, pi) => {
    const route = routeInfo[p.route];
    const n = p.stops.length;
    // Seconds taken off or added at each stop, compared with the timetable.
    const shift = new Float64Array(n);
    let ratio = 1;
    const laneOn = lane && lane.routes.includes(route.id);
    const scale = new Float64Array(n).fill(1);
    let bridge = -1;
    for (let i = 1; i < n; i++) {
      const a = schedule.stops[p.stops[i - 1]];
      const b = schedule.stops[p.stops[i]];
      if (laneOn && a[4] && b[4]) scale[i] = 1 - lane.cut;
      if (detour && crossesTobin(a, b)) { shift[i] = detour; bridge = i; }
      else if (change.stateLane && crossesTobin(a, b)) scale[i] *= 1 - model.scenario.stateLaneSaves;
    }
    const street = lanes.filter((l) => l.share[pi].some((x) => x > 0));
    let trips = p.trips;
    if (bridge > 0) {
      // The same buses and drivers, each trip taking longer, means fewer trips.
      const run = p.runs[p.trips[0][1]][n - 1] + 480;
      ratio = run / (run + detour);
      trips = trips.filter((_, i) => Math.floor((i + 1) * ratio) > Math.floor(i * ratio));
    }
    const extra = change.moreBuses?.routes.includes(route.id) ? change.moreBuses.extra : 0;
    if (extra > 0) trips = addTrips(trips, extra);
    if (extra < 0) trips = trips.filter((_, i) => Math.floor((i + 1) * (1 + extra)) > Math.floor(i * (1 + extra))); // a service cut
    const dep = new Int32Array(trips.length * n);
    trips.forEach(([start, r], k) => {
      const off = p.runs[r];
      let t = start;
      for (let i = 0; i < n; i++) {
        if (i) {
          let f = scale[i];
          for (const l of street) if (l.hours !== 'rush' || isRush(t)) f *= 1 - l.cut * l.share[pi][i];
          t += (off[i] - off[i - 1]) * f + shift[i];
        }
        dep[k * n + i] = Math.round(t);
      }
    });
    return { route: p.route, dir: p.dir, head: p.head, stops: Int16Array.from(p.stops), along: p.along, n, trips: trips.length, dep, cap: V[route.kind], bridge };
  });
  const S = schedule.stops.length;
  const at = Array.from({ length: S }, () => []);
  patterns.forEach((p, pi) => p.stops.forEach((s, i) => { if (i < p.n - 1) at[s].push(pi, i); }));
  // Where each pattern stops, for "does this bus also go to my stop?"
  const place = patterns.map((p) => { const m = new Int16Array(S).fill(-1); p.stops.forEach((s, i) => { m[s] = i; }); return m; });
  return { routes: routeInfo, patterns, at: at.map((a) => Int16Array.from(a)), place, stopCount: S };
}

// Rush-hour lanes: 6 to 10 AM and 3 to 7 PM.
const isRush = (t) => (t >= 6 * 3600 && t < 10 * 3600) || (t >= 15 * 3600 && t < 19 * 3600);

// Slips extra trips halfway between existing ones, spread through the day.
function addTrips(trips, extra) {
  const out = [];
  trips.forEach(([start, run], k) => {
    out.push([start, run]);
    if (k + 1 < trips.length && Math.floor((k + 1) * extra) > Math.floor(k * extra)) out.push([Math.round((start + trips[k + 1][0]) / 2), run]);
  });
  return out;
}

// The Tobin Bridge hop: a Chelsea stop followed by one in Charlestown or downtown.
function crossesTobin(a, b) {
  if (a[4] === b[4]) return false;
  const out = a[4] ? b : a;
  return out[3] < 42.3775 && out[2] < -71.05 && out[2] > -71.075;
}

export function makeTransfers(schedule, xy, model) {
  const max = model.walk.maxTransferMeters;
  return xy.map(([x, y], i) => {
    const out = [];
    xy.forEach(([u, v], j) => {
      const d = Math.hypot(u - x, v - y) * 1.25;
      if (i !== j && d <= max) out.push(j, Math.round((d / model.walk.metersPerMinute) * 60) + 30);
    });
    return Int16Array.from(out);
  });
}

const ROUNDS = 2;

export class Planner {
  constructor(timetable, transfers, model) {
    this.tt = timetable;
    this.transfers = transfers;
    this.changeCost = model.choice.transferMinutes * 60;
    const n = timetable.stopCount;
    this.time = Array.from({ length: ROUNDS + 1 }, () => new Float64Array(n));
    this.ride = Array.from({ length: ROUNDS + 1 }, () => new Float64Array(n)); // by bus, before any walk
    this.board = Array.from({ length: ROUNDS + 1 }, () => new Int16Array(n));
    this.walked = Array.from({ length: ROUNDS + 1 }, () => new Int16Array(n));
    this.best = new Float64Array(n);
    this.first = new Int16Array(timetable.patterns.length);
  }

  // `access` and `egress` are flat [stop, seconds, ...] lists. Returns null
  // when no bus or train makes the trip.
  plan(access, start, egress) {
    const { tt, time, ride, board, walked, best, first } = this;
    for (let k = 0; k <= ROUNDS; k++) { time[k].fill(Infinity); ride[k].fill(Infinity); }
    best.fill(Infinity);
    let marked = [];
    for (let i = 0; i < access.length; i += 2) {
      const t = start + access[i + 1];
      if (t < time[0][access[i]]) { time[0][access[i]] = t; marked.push(access[i]); }
    }
    let goal = Infinity;
    let found = null;
    for (let k = 1; k <= ROUNDS && marked.length; k++) {
      const prev = time[k - 1];
      const now = ride[k];
      first.fill(-1);
      const queue = [];
      for (const s of marked) {
        const list = tt.at[s];
        for (let j = 0; j < list.length; j += 2) {
          const p = list[j];
          if (first[p] < 0) queue.push(p);
          if (first[p] < 0 || list[j + 1] < first[p]) first[p] = list[j + 1];
        }
      }
      const touched = [];
      for (const pi of queue) {
        const p = tt.patterns[pi];
        const { n, dep, stops } = p;
        let trip = -1;
        let from = -1;
        for (let i = first[pi]; i < n; i++) {
          const s = stops[i];
          if (trip >= 0) {
            const t = dep[trip * n + i];
            if (t < best[s] && t < goal) {
              if (now[s] === Infinity) touched.push(s);
              now[s] = t; best[s] = t; board[k][s] = from;
            }
          }
          const ready = prev[s];
          if (ready < Infinity && (trip < 0 || ready <= dep[trip * n + i])) {
            const next = nextTrip(dep, n, p.trips, i, ready);
            if (next >= 0 && (trip < 0 || next < trip)) { trip = next; from = s; }
          }
        }
      }
      for (let i = 0; i < egress.length; i += 2) {
        const t = now[egress[i]] + egress[i + 1] + (k - 1) * this.changeCost;
        if (t < goal) { goal = t; found = [k, egress[i], egress[i + 1]]; }
      }
      if (k === ROUNDS) break;
      marked = [];
      const here = time[k];
      for (const s of touched) {
        if (now[s] < here[s]) { if (here[s] === Infinity) marked.push(s); here[s] = now[s]; walked[k][s] = s; }
        const list = this.transfers[s];
        for (let j = 0; j < list.length; j += 2) {
          const t = now[s] + list[j + 1];
          if (t < here[list[j]]) { if (here[list[j]] === Infinity) marked.push(list[j]); here[list[j]] = t; walked[k][list[j]] = s; }
        }
      }
    }
    if (!found) return null;
    const [k, last, out] = found;
    if (k === 1) {
      const b = board[1][last];
      return { legs: 1, board: [b, -1], alight: [last, -1], walkIn: time[0][b] - start, walkOut: out, change: 0, end: ride[1][last] + out };
    }
    const b2 = board[2][last];
    const mid = walked[1][b2];
    const b1 = board[1][mid];
    return {
      legs: 2, board: [b1, b2], alight: [mid, last], walkIn: time[0][b1] - start, walkOut: out,
      change: mid === b2 ? 0 : time[1][b2] - ride[1][mid], end: ride[2][last] + out,
    };
  }
}

// The first trip leaving stop i at or after `t`, or -1.
function nextTrip(dep, n, trips, i, t) {
  let lo = 0;
  let hi = trips;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (dep[m * n + i] >= t) hi = m; else lo = m + 1;
  }
  return lo < trips ? lo : -1;
}
