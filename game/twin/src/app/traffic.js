// People, cars and buses in motion, and the lights in the windows after dark.
// Every dot is one simulated trip following the streets; every bus follows
// its timetable, with the riders the model put on it.
import { map, state, useWorldTransform, requestDraw } from '../map.js';
import { worldToScreen } from '../geo.js';
import { FONT } from '../map-style.js';
import { clock } from './dom.js';

export const WAY_COLORS = { car: '#2f6fb5', transit: '#c8452b', foot: '#0f8f6f' };
const NIGHT_COLORS = { car: '#a9cdf7', transit: '#ff9a80', foot: '#7de3c3' };
const LONGEST = 80 * 60; // no leg lasts longer than this
// Boston in late December, the week the timetable is from.
const DAWN = [6.6 * 3600, 7.4 * 3600];
const DUSK = [15.9 * 3600, 16.9 * 3600];

const ramp = (t, [a, b]) => Math.min(1, Math.max(0, (t - a) / (b - a)));
export const nightAt = (t) => 1 - ramp(t, DAWN) + ramp(t, DUSK);
// How likely someone at home has the lights on.
const awakeAt = (t) => (t < 5 * 3600 ? 0.12 : t < 7 * 3600 ? 0.12 + 0.88 * ramp(t, [5 * 3600, 7 * 3600]) : 1 - 0.85 * ramp(t, [21.75 * 3600, 24 * 3600]));

export function createTraffic({ net, trees, homeXY, homeIds, households, patternsLine, routes }) {
  const inHome = new Uint16Array(homeXY.length);
  for (const hh of households) if (hh.home >= 0) inHome[hh.home] += hh.people.length;
  const byId = new Map(state.buildings.map((b) => [b.id, b]));
  const outlines = homeIds.map((id) => byId.get(id)?.outline || []);

  let movie = null;
  let t = 7.5 * 3600;
  let on = false;
  let paths = new Map(); // leg -> its route along the streets
  let next = 0; // first leg that hasn't started
  let active = [];
  let windows = { at: -1e9, levels: [] };
  const counts = { walk: 0, car: 0, wait: 0, bike: 0, bus: 0 };
  let shown = []; // buses drawn in the last frame, for taps

  function pathOf(i) {
    let p = paths.get(i);
    if (p) return p;
    const { legs } = movie;
    const tree = trees[legs.tree[i]];
    const nodes = [legs.node[i]];
    while (nodes[nodes.length - 1] !== tree.source && nodes.length < 4000) {
      const up = tree.parent[nodes[nodes.length - 1]];
      if (up === 65535) break;
      nodes.push(up);
    }
    if (legs.out[i]) nodes.reverse();
    const n = nodes.length;
    p = { n, x: new Float32Array(n), y: new Float32Array(n), d: new Float32Array(n), k: 1 };
    // Keep to one side of the street so people don't walk in single file.
    const side = ((i * 7919) % 11) - 5;
    for (let k = 0; k < n; k++) {
      p.x[k] = net.x[nodes[k]] + side * 0.7; p.y[k] = net.y[nodes[k]] - side * 0.5;
      if (k) p.d[k] = p.d[k - 1] + Math.hypot(p.x[k] - p.x[k - 1], p.y[k] - p.y[k - 1]);
    }
    paths.set(i, p);
    return p;
  }

  function where(i) {
    const { legs } = movie;
    const p = pathOf(i);
    const d = ((t - legs.t0[i]) / (legs.t1[i] - legs.t0[i])) * p.d[p.n - 1];
    if (p.n < 2) return [p.x[0], p.y[0]];
    if (p.d[p.k - 1] > d) p.k = 1;
    while (p.k < p.n - 1 && p.d[p.k] < d) p.k++;
    const a = p.k - 1;
    const f = Math.min(1, Math.max(0, (d - p.d[a]) / Math.max(0.01, p.d[p.k] - p.d[a])));
    return [p.x[a] + (p.x[p.k] - p.x[a]) * f, p.y[a] + (p.y[p.k] - p.y[a]) * f];
  }

  // Finds the legs under way at time t. Moving forward only adds and drops a
  // few; a jump looks back over the last hour or so.
  function seek(to) {
    const { legs } = movie;
    if (to < t || to - t > 1800) {
      let lo = 0;
      let hi = legs.n;
      while (lo < hi) { const m = (lo + hi) >> 1; if (legs.t0[m] < to - LONGEST) lo = m + 1; else hi = m; }
      next = lo;
      active = [];
      paths = new Map();
    }
    t = to;
    while (next < legs.n && legs.t0[next] <= t) active.push(next++);
    active = active.filter((i) => { if (legs.t1[i] > t) return true; paths.delete(i); return false; });
  }

  // ---- Lit windows: brighter where more of the household is home ----
  function lightWindows() {
    if (Math.abs(t - windows.at) < 300) return;
    const { away } = movie;
    const home = Int32Array.from(inHome);
    for (let i = 0; i < away.t0.length && away.t0[i] <= t; i++) if (away.t1[i] > t) home[away.home[i]]--;
    const levels = Array.from({ length: 5 }, () => new Path2D());
    home.forEach((n, i) => {
      if (n <= 0 || !outlines[i].length) return;
      const share = n / inHome[i];
      const level = Math.min(4, Math.max(0, Math.round(share * 4 + ((i * 2654435761) % 5) / 5 - 0.4)));
      outlines[i].forEach(([x, y], k) => (k ? levels[level].lineTo(x, y) : levels[level].moveTo(x, y)));
      levels[level].closePath();
    });
    windows = { at: t, levels };
  }

  map.under.push((ctx) => {
    if (!on || !movie || map.night <= 0 || !state.layers.buildings) return;
    lightWindows();
    ctx.save();
    useWorldTransform();
    const glow = map.night * awakeAt(t);
    windows.levels.forEach((path, k) => { ctx.fillStyle = `rgba(255, 222, 158, ${(0.12 + k * 0.2) * glow})`; ctx.fill(path); });
    ctx.restore();
  });

  map.over.push((ctx, bounds) => {
    shown = [];
    if (!on || !movie) return;
    const { view, width: w, height: h } = state;
    const colors = map.night > 0.5 ? NIGHT_COLORS : WAY_COLORS;
    const size = Math.min(6, Math.max(1.7, 2.3 + Math.log2(view.scale / 0.25) * 0.8));
    const { legs } = movie;
    counts.walk = counts.car = counts.wait = counts.bike = 0;
    const waiting = new Map();
    const feet = new Path2D();
    const cars = new Path2D();
    for (const i of active) {
      const type = legs.type[i];
      if (type === 2) { counts.wait++; waiting.set(legs.tree[i], (waiting.get(legs.tree[i]) || 0) + 1); continue; }
      if (type === 1) counts.car++; else if (type === 3) counts.bike++; else counts.walk++;
      const [x, y] = where(i);
      if (x < bounds.minX || x > bounds.maxX || y < bounds.minY || y > bounds.maxY) continue;
      const [sx, sy] = worldToScreen(view, w, h, x, y);
      if (type === 1) cars.rect(sx - size * 0.65, sy - size * 0.65, size * 1.3, size * 1.3);
      else { feet.moveTo(sx + size * 0.6, sy); feet.arc(sx, sy, size * 0.6, 0, 7); }
    }
    ctx.fillStyle = colors.car; ctx.fill(cars);
    ctx.fillStyle = colors.foot; ctx.fill(feet);
    // Crowds at stops.
    ctx.save();
    for (const [stop, n] of waiting) {
      const pos = patternsLine.stops[stop];
      const [sx, sy] = worldToScreen(view, w, h, ...pos);
      if (sx < 0 || sy < 0 || sx > w || sy > h) continue;
      const r = 3 + Math.sqrt(n) * Math.min(3, 1.6 + view.scale);
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, 7);
      ctx.fillStyle = colors.transit;
      ctx.globalAlpha = 0.28;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = colors.transit;
      ctx.stroke();
    }
    ctx.restore();
    drawBuses(ctx, bounds);
  });

  function drawBuses(ctx, bounds) {
    const { view, width: w, height: h } = state;
    const big = view.scale > 0.2;
    counts.bus = 0;
    ctx.save();
    ctx.font = `800 ${big ? 11 : 9}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    movie.buses.forEach((p, pi) => {
      const line = patternsLine.lines[pi];
      const route = routes[p.route];
      for (let k = 0; k < p.trips; k++) {
        const at = k * p.n;
        if (p.dep[at] > t || p.dep[at + p.n - 1] <= t) continue;
        let i = 1;
        while (p.dep[at + i] <= t) i++;
        if (i === p.bridge) continue; // off the map, on the way around the closed bridge
        const a = p.dep[at + i - 1];
        const f = (t - a) / Math.max(1, p.dep[at + i] - a);
        const d = p.along[i - 1] + (p.along[i] - p.along[i - 1]) * f;
        const [x, y] = line.at(d);
        if (x < bounds.minX || x > bounds.maxX || y < bounds.minY || y > bounds.maxY) continue;
        const load = p.load[at + i - 1];
        counts.bus++;
        const [sx, sy] = worldToScreen(view, w, h, x, y);
        const full = load > p.cap.crowded;
        shown.push({ x, y, sx, sy, route, head: p.head, load, cap: p.cap, next: p.stops[i], due: p.dep[at + i] });
        const bw = big ? 30 : 9;
        const bh = big ? 17 : 9;
        ctx.beginPath();
        ctx.roundRect(sx - bw / 2, sy - bh / 2, bw, bh, big ? 4 : 2.5);
        ctx.fillStyle = route.color;
        ctx.fill();
        ctx.lineWidth = full ? 2.5 : 1.2;
        ctx.strokeStyle = full ? WAY_COLORS.transit : 'rgba(16, 32, 38, 0.85)';
        ctx.stroke();
        if (!big) continue;
        ctx.fillStyle = route.textColor;
        ctx.fillText(route.short, sx, sy - 1.5);
        // How full it is, along the bottom edge.
        ctx.fillStyle = 'rgba(16, 32, 38, 0.25)';
        ctx.fillRect(sx - bw / 2 + 3, sy + bh / 2 - 4, bw - 6, 2);
        ctx.fillStyle = route.textColor;
        ctx.fillRect(sx - bw / 2 + 3, sy + bh / 2 - 4, (bw - 6) * Math.min(1, load / p.cap.full), 2);
      }
    });
    ctx.restore();
  }

  map.pickers.push((p, metersPerPx, touch) => {
    if (!on || !shown.length) return null;
    let best = null;
    let bestD = (touch ? 22 : 14) * metersPerPx;
    for (const b of shown) { const d = Math.hypot(b.x - p[0], b.y - p[1]); if (d < bestD) { bestD = d; best = b; } }
    return best && { kind: 'bus', item: best, world: [best.x, best.y] };
  });

  return {
    counts,
    get time() { return t; },
    get buses() { return shown; },
    setMovie(m) { movie = m; const to = t; t = Infinity; windows.at = -1e9; seek(to); requestDraw(); },
    show(yes) { on = yes; map.night = yes && movie ? nightAt(t) : 0; map.quiet = yes; requestDraw(); },
    setTime(to) { if (movie) seek(to); else t = to; map.night = on ? nightAt(t) : 0; requestDraw(); },
    label: () => clock(t),
  };
}
