// Everything that stays the same between runs: streets, stops, workplaces,
// schools, and how to get from any corner of Chelsea to a stop or a highway.
import { makeProjection, bufferedBox, boxRing } from '../geo.js';
import { buildNetwork, nearestNode, pathTree, findGateways } from './network.js';
import { measuredLine } from './polyline.js';

const WALK_FACTOR = 1.25; // streets are longer than straight lines

export function buildWorld(data, model, onProgress = () => {}) {
  const { area, streets, buildings, tracts, homes, jobs, schedule, census, places: config } = data;
  const b = area.bbox;
  const proj = makeProjection((b.west + b.east) / 2, (b.south + b.north) / 2);
  const ring = boxRing(bufferedBox(b, area.bufferMeters)).map((p) => proj.project(...p));
  const box = { minX: ring[0][0], minY: ring[0][1], maxX: ring[1][0], maxY: ring[2][1] };
  const lines = streets.map((s) => ({ ...s, line: s.line.map((p) => proj.project(...p)) }));
  const net = buildNetwork(lines);
  const inBox = ([x, y]) => x >= box.minX && x <= box.maxX && y >= box.minY && y <= box.maxY;
  const nodeAt = (x, y) => nearestNode(net, x, y, net.walkPart);

  // ---- Homes ----
  const outline = new Map(buildings.map((x) => [x.id, x.outline]));
  const homeXY = homes.map(([id]) => {
    const pts = outline.get(id).map((p) => proj.project(...p));
    return [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length];
  });
  const homeNodes = Uint16Array.from(homeXY, ([x, y]) => nodeAt(x, y)[0]);

  // ---- Stops ----
  const stopXY = schedule.stops.map((s) => proj.project(s[2], s[3]));
  const stopTrees = new Map();
  schedule.stops.forEach((s, i) => {
    if (!inBox(stopXY[i])) return;
    const [node, off] = nodeAt(...stopXY[i]);
    if (off < 200) stopTrees.set(i, { ...pathTree(net, node), node, off });
  });
  onProgress(0.4);

  // ---- Places people go inside Chelsea ----
  const anchors = [];
  const treeOf = new Map(); // nearby workplaces share a corner, so share a tree
  const addAnchor = (x, y, info) => {
    const [node] = nodeAt(x, y);
    if (!treeOf.has(node)) treeOf.set(node, pathTree(net, node));
    anchors.push({ ...info, x, y, node, tree: treeOf.get(node) });
    return anchors.length - 1;
  };
  const blockXY = jobs.blocks.map((x) => proj.project(x[1], x[2]));
  blockXY.forEach(([x, y], i) => addAnchor(x, y, { kind: 'work', jobs: jobs.blocks[i][3] }));
  const schools = {};
  for (const s of config.schools) schools[s.id] = addAnchor(...proj.project(...s.position), { kind: 'school', name: s.name });
  const colleges = config.colleges.map((c) => {
    const at = proj.project(...c.position);
    return { ...c, at, anchor: inBox(at) ? addAnchor(...at, { kind: 'college', name: c.name }) : -1 };
  });
  onProgress(0.8);

  // ---- Places outside, and the roads out ----
  const placeXY = [...jobs.places.map((p) => proj.project(p[2], p[3])), ...colleges.map((c) => c.at)];
  const allGates = findGateways(net, lines, box);
  // East Boston sits across the harbor: trips between there and the rest of
  // the region go through a tunnel, which the straight line doesn't know.
  const HARBOR_X = proj.project(-71.046, 42.37)[0];
  const eastSide = (x, y) => x > HARBOR_X && y < -1300;
  const gates = allGates.map((g) => ({ ...g, tobin: /Tobin/.test(g.name), east: eastSide(g.x, g.y), tree: pathTree(net, g.node, { drive: true }) }));
  const beyond = gates.map((g) => Float32Array.from(placeXY, ([x, y]) => {
    const km = (Math.hypot(x - g.x, y - g.y) * 1.3) / 1000;
    const slow = Math.min(km, 3) / 21 + Math.min(Math.max(km - 3, 0), 8) / 34 + Math.max(km - 11, 0) / 66;
    return slow * 60 + (g.east !== eastSide(x, y) ? (g.east ? 9 : 5) : 0);
  }));
  onProgress(1);

  const stopLists = new Map();
  const placeLists = new Map();
  const legKinds = new Map();
  const rapid = new Set([...model.fares.rapidRoutes, ...model.fares.railRoutes]);
  const W = model.walk;

  const patternLines = schedule.patterns.map((p) => measuredLine(p.line.map((q) => proj.project(...q))));
  const linked = new Map();

  const world = {
    area, proj, box, net, tracts: area.areaTracts, census, jobs, places: jobs.places, schedule,
    homes, homeXY, homeNodes, stopXY, stopTrees, anchors, blockXY, schools, colleges, placeXY, gates,
    tractXY: area.areaTracts.map((id) => proj.project(...tracts.find((t) => t.geoid === id).center)),

    // Stops within a walk of a street corner: [stop, seconds, ...].
    nodeStops(node) {
      let list = stopLists.get(node);
      if (!list) {
        list = [];
        for (const [i, t] of stopTrees) {
          const d = t.dist[node] + t.off;
          if (d <= W.maxAccessMeters) list.push(i, Math.round((d / W.metersPerMinute) * 60) + 20);
        }
        list = Int32Array.from(list);
        stopLists.set(node, list);
      }
      return list;
    },

    // Stops useful for a place outside Chelsea: hubs, plus the subway or bus
    // ride from there, and any stop close enough to walk.
    placeStops(place) {
      let list = placeLists.get(place);
      if (!list) {
        const [x, y] = placeXY[place];
        const found = [];
        schedule.stops.forEach((s, i) => {
          const walk = (Math.hypot(stopXY[i][0] - x, stopXY[i][1] - y) * WALK_FACTOR) / W.metersPerMinute;
          const minutes = Math.min(walk <= 15 ? walk : Infinity, s[5] >= 0 ? schedule.reach[s[5]][place] : Infinity);
          if (minutes < 120) found.push([minutes, i]);
        });
        const least = Math.min(...found.map((f) => f[0]), Infinity);
        list = Int32Array.from(found.filter((f) => f[0] <= least + 25).flatMap(([m, i]) => [i, Math.round(m * 60)]));
        placeLists.set(place, list);
      }
      return list;
    },

    // The quickest way out by car. `closed` skips the Tobin Bridge.
    driveOut(node, place, closed = false) {
      let gate = -1;
      let best = Infinity;
      gates.forEach((g, i) => {
        if (closed && g.tobin) return;
        const m = g.tree.dist[node] / 60 + beyond[i][place];
        if (m < best) { best = m; gate = i; }
      });
      if (gate < 0 || !Number.isFinite(best)) return { minutes: 240, km: 60, gate: -1 };
      const g = gates[gate];
      const km = (g.tree.dist[node] / 3600) * 24 + (Math.hypot(placeXY[place][0] - g.x, placeXY[place][1] - g.y) * 1.3) / 1000;
      return { minutes: best + 3, km, gate };
    },

    crowKm(node, place) {
      return Math.hypot(net.x[node] - placeXY[place][0], net.y[node] - placeXY[place][1]) / 1000;
    },

    // Dollars a day, by how many jobs crowd into the tract.
    parking(place) {
      if (place >= jobs.places.length) return 10;
      const p = jobs.places[place];
      return p[4] < 6000 ? 0 : Math.min(model.choice.parkingMax, (p[4] / 1000) * model.choice.parkingPerThousandJobs + 3);
    },

    isHub: (stop) => schedule.stops[stop][5] >= 0,

    // For each pattern, the share of every hop inside Chelsea that runs along
    // the named streets.
    alongStreets(names) {
      const want = new Set(names);
      const segs = lines.filter((s) => want.has(s.name)).flatMap((s) => s.line.slice(1).map((q, i) => [s.line[i], q]));
      const on = ([x, y]) => segs.some(([a, b]) => {
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy) < 16;
      });
      return schedule.patterns.map((p, pi) => Float64Array.from(p.stops, (s, i) => {
        if (!i || !segs.length || !schedule.stops[s][4] || !schedule.stops[p.stops[i - 1]][4]) return 0;
        const from = p.along[i - 1];
        const length = p.along[i] - from;
        const n = Math.max(1, Math.round(length / 15));
        let hits = 0;
        for (let k = 0; k < n; k++) if (on(patternLines[pi].at(from + ((k + 0.5) / n) * length))) hits++;
        return (hits / n) * length < 60 ? 0 : hits / n; // just crossing the street doesn't count
      }));
    },

    // Ids of the routes that go from one stop to another without a change.
    routesLinking(from, to) {
      const key = from * 10000 + to;
      if (!linked.has(key)) {
        linked.set(key, new Set(schedule.patterns.filter((p) => { const i = p.stops.indexOf(from); return i >= 0 && p.stops.indexOf(to, i) > i; }).map((p) => schedule.routes[p.route].id)));
      }
      return linked.get(key);
    },

    // The street corner nearest a spot, for new buildings.
    cornerAt: (x, y) => nodeAt(x, y)[0],

    // True when only the Silver Line or commuter rail links two stops.
    rapidRouteOnly(from, to) {
      const key = from * 10000 + to;
      if (!legKinds.has(key)) {
        const linked = schedule.patterns.filter((p) => { const i = p.stops.indexOf(from); return i >= 0 && p.stops.indexOf(to, i) > i; });
        legKinds.set(key, linked.length > 0 && linked.every((p) => rapid.has(schedule.routes[p.route].id)));
      }
      return legKinds.get(key);
    },
  };
  return world;
}
