// Turns a finished day into something the map can play back: short legs (on
// foot, by car, waiting at a stop) that follow the streets, who is home when,
// and where every bus is with how many people aboard.
import { KIND, TRANSIT, WALK, BIKE } from './travel.js';

export const LEG = { walk: 0, car: 1, wait: 2, bike: 3 };
export const DAY_START = 4 * 3600;
export const DAY_END = 25.5 * 3600;
const BIN = 300; // seconds per step of the "people on the move" chart

// The street trees legs refer to, by index: gates, then stops, then the
// corners where workplaces and schools are.
export function movieTrees(world) {
  const trees = [];
  const gate = world.gates.map((g) => trees.push(g.tree) - 1);
  const stop = new Map([...world.stopTrees].map(([i, t]) => [i, trees.push(t) - 1]));
  const seen = new Map();
  const anchor = world.anchors.map((a) => {
    if (!seen.has(a.node)) seen.set(a.node, trees.push(a.tree) - 1);
    return seen.get(a.node);
  });
  return { list: trees.map((t) => ({ source: t.source, parent: t.parent })), gate, stop, anchor };
}

export function makeMovie(model, run, trees) {
  const { world } = model;
  const { tours, residents, way, M, day, minutes } = run;
  const legs = [];
  const away = [];
  // `node` is one end; the tree's source is the other. `out` = 1 when moving
  // from the source to the node.
  const leg = (type, from, to, tree, node, out) => {
    const t0 = Math.round(from);
    const t1 = Math.round(to);
    if (t1 > t0 && tree >= 0) legs.push([type, t0, t1, tree, node, out]);
  };
  const homeOf = (p) => residents.households[residents.people[p].household].home;

  for (let i = 0; i < tours.n; i++) {
    if (!tours.on[i] || way[i] === TRANSIT) continue;
    const inbound = tours.kind[i] === KIND.inbound;
    const there = minutes.there[i] * 60;
    const back = minutes.back[i] * 60;
    const t0 = tours.out[i];
    const t1 = t0 + there + tours.stay[i];
    const type = way[i] === WALK ? LEG.walk : way[i] === BIKE ? LEG.bike : LEG.car;
    const a = tours.a[i];
    if (tours.anchor[i] >= 0) {
      const tree = trees.anchor[tours.anchor[i]];
      leg(type, t0, t0 + there, tree, a, 0);
      leg(type, t1, t1 + back, tree, a, 1);
    } else {
      const g = M.gate[i];
      if (g >= 0) {
        // Only the part on this map: from the door to the edge, or back in.
        const local = Math.min(there, (world.gates[g].tree.dist[a] || 0) * (type === LEG.car ? 1.2 : 4) + 40);
        if (inbound) { leg(type, t0 + there - local, t0 + there, trees.gate[g], a, 1); leg(type, t1, t1 + local, trees.gate[g], a, 0); }
        else { leg(type, t0, t0 + local, trees.gate[g], a, 0); leg(type, t1 + back - local, t1 + back, trees.gate[g], a, 1); }
      }
    }
    if (!inbound) away.push([t0, t1 + back, homeOf(tours.person[i])]);
  }

  const R = day.riders;
  const gone = new Map();
  for (let r = 0; r < R.n; r++) {
    const tour = R.tour[r];
    const first = R.stops[r * 4];
    const two = R.stops[r * 4 + 2] >= 0;
    for (let l = 0; l < (two ? 2 : 1); l++) {
      const from = R.ready[r * 2 + l];
      const to = R.on[r * 2 + l];
      const s = R.stops[r * 4 + l * 2];
      if (to >= 0 && from >= 0 && trees.stop.has(s)) leg(LEG.wait, from, to, s, 0, 0);
    }
    if (tour < 0) continue;
    const inbound = tours.kind[tour] === KIND.inbound;
    // The Chelsea end of the trip is on foot along the streets.
    const startsHere = inbound ? R.back[r] === 1 : R.back[r] === 0;
    const last = R.stops[r * 4 + (two ? 3 : 1)];
    const far = tours.anchor[tour] >= 0 ? world.anchors[tours.anchor[tour]].node : -1;
    const near = tours.a[tour];
    const n0 = startsHere ? near : far;
    const n1 = startsHere ? far : near;
    if (n0 >= 0 && trees.stop.has(first)) leg(LEG.walk, R.start[r], R.start[r] + R.walkIn[r], trees.stop.get(first), n0, 0);
    if (n1 >= 0 && R.end[r] >= 0 && trees.stop.has(last)) leg(LEG.walk, R.end[r] - R.walkOut[r], R.end[r], trees.stop.get(last), n1, 1);
    if (!inbound) {
      if (!R.back[r]) gone.set(tour, [R.start[r], DAY_END]);
      else if (R.end[r] >= 0 && gone.has(tour)) gone.get(tour)[1] = R.end[r];
    }
  }
  for (const [tour, [a, b]] of gone) away.push([a, b, homeOf(tours.person[tour])]);

  legs.sort((x, y) => x[1] - y[1]);
  away.sort((x, y) => x[0] - y[0]);
  const { timetable: tt } = run;
  return {
    legs: {
      n: legs.length, type: Uint8Array.from(legs, (l) => l[0]), t0: Int32Array.from(legs, (l) => l[1]), t1: Int32Array.from(legs, (l) => l[2]),
      tree: Uint16Array.from(legs, (l) => l[3]), node: Uint16Array.from(legs, (l) => l[4]), out: Uint8Array.from(legs, (l) => l[5]),
    },
    away: { t0: Int32Array.from(away, (a) => a[0]), t1: Int32Array.from(away, (a) => a[1]), home: Uint16Array.from(away, (a) => a[2]) },
    buses: tt.patterns.map((p, i) => ({ route: p.route, dir: p.dir, head: p.head, n: p.n, trips: p.trips, dep: p.dep, load: day.load[i], stops: p.stops, along: p.along, cap: p.cap, bridge: p.bridge })),
    moving: movingByTime(run),
    built: run.added?.built || [],
  };
}

// People on the move every five minutes, by how they travel. Residents and
// people who work here; riders with no tie to Chelsea are left out.
function movingByTime(run) {
  const { tours, way, minutes, day } = run;
  const n = Math.ceil((DAY_END - DAY_START) / BIN);
  const out = { start: DAY_START, step: BIN, car: new Int32Array(n + 1), transit: new Int32Array(n + 1), foot: new Int32Array(n + 1) };
  const add = (list, a, b) => {
    const i = Math.max(0, Math.min(n, Math.floor((a - DAY_START) / BIN)));
    const j = Math.max(0, Math.min(n, Math.ceil((b - DAY_START) / BIN)));
    if (j > i) { list[i]++; list[j]--; }
  };
  for (let i = 0; i < tours.n; i++) {
    if (!tours.on[i] || way[i] === TRANSIT) continue;
    const list = way[i] === WALK || way[i] === BIKE ? out.foot : out.car;
    const t1 = tours.out[i] + minutes.there[i] * 60;
    add(list, tours.out[i], t1);
    add(list, t1 + tours.stay[i], t1 + tours.stay[i] + minutes.back[i] * 60);
  }
  const R = day.riders;
  for (let r = 0; r < R.n; r++) if (R.tour[r] >= 0 && R.end[r] >= 0) add(out.transit, R.start[r], R.end[r]);
  for (const k of ['car', 'transit', 'foot']) for (let i = 1; i <= n; i++) out[k][i] += out[k][i - 1];
  return out;
}

// The big arrays inside a movie, so a worker can hand them over without copying.
export function movieBuffers(m) {
  const { legs, away, buses, moving } = m;
  return [...new Set([legs.type, legs.t0, legs.t1, legs.tree, legs.node, legs.out, away.t0, away.t1, away.home, moving.car, moving.transit, moving.foot, ...buses.map((b) => b.load)].map((a) => a.buffer))];
}
