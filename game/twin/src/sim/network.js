// The street network for walking and driving, built from data/streets.json.
// Streets were simplified for drawing, so side streets are snapped back onto
// the roads they meet, and roads that cross at street level are joined.
const NO_WALK = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link', 'busway']);
const NO_DRIVE = new Set(['pedestrian', 'busway']);
const RAISED = new Set(['motorway', 'motorway_link', 'trunk', 'trunk_link']); // cross over, don't meet
const KPH = {
  motorway: 60, motorway_link: 35, trunk: 50, trunk_link: 32, primary: 26, primary_link: 24, secondary: 24,
  secondary_link: 22, tertiary: 21, residential: 17, unclassified: 18, living_street: 10, service: 12,
};
const SNAP = 2.5; // meters
const CELL = 60;

export function buildNetwork(streets) {
  const xs = [];
  const ys = [];
  const at = new Map();
  const node = (x, y) => {
    const key = `${Math.round(x * 2)},${Math.round(y * 2)}`; // half a meter
    if (!at.has(key)) { at.set(key, xs.length); xs.push(x); ys.push(y); }
    return at.get(key);
  };
  const segs = [];
  streets.forEach((st, si) => {
    for (let i = 0; i + 1 < st.line.length; i++) segs.push({ a: st.line[i], b: st.line[i + 1], st, si, cuts: [] });
  });
  const grid = new Map();
  segs.forEach((s, i) => {
    s.box = [Math.min(s.a[0], s.b[0]) - SNAP, Math.min(s.a[1], s.b[1]) - SNAP, Math.max(s.a[0], s.b[0]) + SNAP, Math.max(s.a[1], s.b[1]) + SNAP];
    for (let gx = Math.floor(s.box[0] / CELL); gx <= Math.floor(s.box[2] / CELL); gx++) {
      for (let gy = Math.floor(s.box[1] / CELL); gy <= Math.floor(s.box[3] / CELL); gy++) {
        const k = `${gx},${gy}`;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(i);
      }
    }
  });
  // T junctions: the end of one street on the middle of another.
  for (const st of streets) {
    for (const p of [st.line[0], st.line[st.line.length - 1]]) {
      for (const i of grid.get(`${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)}`) || []) {
        const s = segs[i];
        if (s.st === st) continue;
        const t = along(p, s.a, s.b);
        if (t > 0 && t < 1 && Math.hypot(s.a[0] + t * (s.b[0] - s.a[0]) - p[0], s.a[1] + t * (s.b[1] - s.a[1]) - p[1]) < SNAP) s.cuts.push([t, p]);
      }
    }
  }
  // Crossings at street level.
  for (const list of grid.values()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const s = segs[list[i]];
        const o = segs[list[j]];
        if (s.si === o.si || RAISED.has(s.st.class) || RAISED.has(o.st.class)) continue;
        const hit = cross(s.a, s.b, o.a, o.b);
        if (hit) { s.cuts.push([hit[0], hit[2]]); o.cuts.push([hit[1], hit[2]]); }
      }
    }
  }
  const from = [];
  const to = [];
  const kind = []; // 1 walk, 2 drive, 3 both
  const kph = [];
  for (const s of segs) {
    const k = (NO_WALK.has(s.st.class) ? 0 : 1) + (NO_DRIVE.has(s.st.class) ? 0 : 2);
    if (!k) continue;
    const pts = [s.a, ...s.cuts.sort((a, b) => a[0] - b[0]).map((c) => c[1]), s.b];
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = node(...pts[i]);
      const b = node(...pts[i + 1]);
      if (a === b) continue;
      from.push(a, b); to.push(b, a); kind.push(k, k); kph.push(KPH[s.st.class] || 18, KPH[s.st.class] || 18);
    }
  }
  const net = pack(xs, ys, from, to, kind, kph);
  net.walkPart = mainPart(net, 1);
  net.drivePart = mainPart(net, 2);
  return net;
}

function along(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  return l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : -1;
}

function cross(a, b, c, d) {
  const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1];
  const den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den;
  const u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return [t, u, [a[0] + t * rx, a[1] + t * ry]];
}

// Neighbor lists in flat arrays: edges of node n are first[n] .. first[n+1].
function pack(xs, ys, from, to, kind, kph) {
  const n = xs.length;
  const first = new Int32Array(n + 1);
  for (const f of from) first[f + 1]++;
  for (let i = 0; i < n; i++) first[i + 1] += first[i];
  const next = first.slice();
  const m = from.length;
  const end = new Uint16Array(m);
  const len = new Float32Array(m);
  const sec = new Float32Array(m);
  const kinds = new Uint8Array(m);
  from.forEach((f, i) => {
    const e = next[f]++;
    end[e] = to[i];
    len[e] = Math.hypot(xs[f] - xs[to[i]], ys[f] - ys[to[i]]);
    sec[e] = len[e] / (kph[i] / 3.6);
    kinds[e] = kind[i];
  });
  return { n, x: Float32Array.from(xs), y: Float32Array.from(ys), first, end, len, sec, kinds };
}

// The biggest connected part for one way of travel; stray bits are ignored.
function mainPart(net, bit) {
  const part = new Int32Array(net.n).fill(-1);
  let best = 0;
  let bestSize = 0;
  let count = 0;
  for (let s = 0; s < net.n; s++) {
    if (part[s] >= 0) continue;
    const stack = [s];
    part[s] = count;
    let size = 0;
    while (stack.length) {
      const u = stack.pop();
      size++;
      for (let e = net.first[u]; e < net.first[u + 1]; e++) {
        if ((net.kinds[e] & bit) && part[net.end[e]] < 0) { part[net.end[e]] = count; stack.push(net.end[e]); }
      }
    }
    if (size > bestSize) { bestSize = size; best = count; }
    count++;
  }
  return part.map((p) => (p === best ? 1 : 0));
}

// The closest node that can be reached on foot (or by car), and how far it is.
export function nearestNode(net, x, y, part) {
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < net.n; i++) {
    if (!part[i]) continue;
    const d = (net.x[i] - x) ** 2 + (net.y[i] - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  return [best, Math.sqrt(bestD)];
}

// Shortest paths from one node to every other. `parent` leads back to the
// source, so any trip to or from it can be drawn along the streets.
export function pathTree(net, source, { drive = false, limit = Infinity } = {}) {
  const cost = drive ? net.sec : net.len;
  const bit = drive ? 2 : 1;
  const dist = new Float32Array(net.n).fill(Infinity);
  const parent = new Uint16Array(net.n).fill(65535);
  const heap = [source];
  const pos = new Int32Array(net.n).fill(-1);
  dist[source] = 0;
  pos[source] = 0;
  const up = (i) => {
    const v = heap[i];
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (dist[heap[p]] <= dist[v]) break;
      heap[i] = heap[p]; pos[heap[i]] = i; i = p;
    }
    heap[i] = v; pos[v] = i;
  };
  while (heap.length) {
    const u = heap[0];
    const last = heap.pop();
    pos[u] = -2;
    if (heap.length) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= heap.length) break;
        if (c + 1 < heap.length && dist[heap[c + 1]] < dist[heap[c]]) c++;
        if (dist[heap[c]] >= dist[last]) break;
        heap[i] = heap[c]; pos[heap[i]] = i; i = c;
      }
      heap[i] = last; pos[last] = i;
    }
    const du = dist[u];
    if (du > limit) break;
    for (let e = net.first[u]; e < net.first[u + 1]; e++) {
      if (!(net.kinds[e] & bit)) continue;
      const v = net.end[e];
      const d = du + cost[e];
      if (d < dist[v]) {
        dist[v] = d; parent[v] = u;
        if (pos[v] < 0) { heap.push(v); up(heap.length - 1); } else up(pos[v]);
      }
    }
  }
  return { source, dist, parent };
}

// Ways out of the map for cars: where main roads cross the edge of the box.
export function findGateways(net, streets, box) {
  const MAIN = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'motorway_link', 'trunk_link']);
  const out = [];
  for (const st of streets) {
    if (!MAIN.has(st.class)) continue;
    for (const p of [st.line[0], st.line[st.line.length - 1]]) {
      const edge = Math.min(p[0] - box.minX, box.maxX - p[0], p[1] - box.minY, box.maxY - p[1]);
      if (edge > 6) continue;
      const [n, d] = nearestNode(net, p[0], p[1], net.drivePart);
      if (n < 0 || d > 5) continue;
      const near = out.find((g) => Math.hypot(g.x - p[0], g.y - p[1]) < 45);
      if (near) continue;
      out.push({ node: n, x: p[0], y: p[1], name: st.name || '', cls: st.class });
    }
  }
  return out;
}
