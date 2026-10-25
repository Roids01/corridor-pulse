// Builds src/data/routes.js from the MBTA's GTFS schedule: every subway, commuter rail, bus and ferry route that runs
// on a weekday morning, with its shape for the map, how often it comes, and its scheduled hops between
// Greater Boston towns and between the corridor's neighbourhoods.
//   1. Download https://cdn.mbta.com/MBTA_GTFS.zip and unzip it into simulator/tools/input/gtfs/
//   2. cd simulator/tools && node 4_routes.mjs [YYYYMMDD]   (a weekday inside the feed; defaults to the second Wednesday)
import { readFileSync, writeFileSync, createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const here = dirname(fileURLToPath(import.meta.url)), G = join(here, "input", "gtfs");
const src = (f) => readFileSync(join(here, "..", "src", f), "utf8");

// ---- CSV ----
function parseLine(l) { const out = []; let cur = "", q = false; for (let i = 0; i < l.length; i++) { const c = l[i]; if (q) { if (c === '"') { if (l[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; } else if (c === '"') q = true; else if (c === ",") { out.push(cur); cur = ""; } else cur += c; } out.push(cur); return out; }
function table(f) { const lines = readFileSync(join(G, f), "utf8").replace(/^﻿/, "").split(/\r?\n/).filter(Boolean); const h = parseLine(lines[0]); return lines.slice(1).map((l) => { const v = parseLine(l), o = {}; h.forEach((k, i) => (o[k] = v[i])); return o; }); }
const secs = (t) => { const [h, m, s] = t.split(":").map(Number); return h * 3600 + m * 60 + s; };

// ---- zones: towns and corridor neighbourhoods ----
const ctx = {}; vm.createContext(ctx);
vm.runInContext(src("data/greater-boston.js") + "\n" + src("data/corridor-geo.js") + "\n" + src("data/massachusetts.js") + "\n;this.GEO_GB=GEO_GB;this.GEO=GEO;this.GEO_MA=GEO_MA;", ctx);
function inPoly(x, y, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c; } return c; }
const prep = (geo) => geo.map((g) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of g.polys) for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { id: g.id, polys: g.polys, bb: [x0, x1, y0, y1] }; });
const ZG = { gb: prep(ctx.GEO_GB), cor: prep(ctx.GEO), ma: prep(ctx.GEO_MA) };
// the zone a stop is in; piers and terminals just off the coast count for the nearest zone within about 600 m
// about 60 points spread evenly over each zone, where people might live
const SAMPLES = {};
for (const key of ["gb", "cor", "ma"]) { SAMPLES[key] = {}; for (const z of ZG[key]) { const [x0, x1, y0, y1] = z.bb; let n = 10, pts = [];
  for (let tries = 0; tries < 6 && pts.length < 50; tries++, n = Math.round(n * 1.6)) { pts = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = x0 + (i + 0.5) / n * (x1 - x0), y = y0 + (j + 0.5) / n * (y1 - y0); if (z.polys.some((p) => inPoly(x, y, p))) pts.push([x, y]); } }
  SAMPLES[key][z.id] = pts.length ? pts : [[(x0 + x1) / 2, (y0 + y1) / 2]]; } }
const zoneOf = (Z, x, y) => { for (const z of Z) { const b = z.bb; if (x < b[0] || x > b[1] || y < b[2] || y > b[3]) continue; if (z.polys.some((p) => inPoly(x, y, p))) return z.id; }
  let best = null, bd = 0.6; for (const z of Z) { const b = z.bb; if (x < b[0] - 0.01 || x > b[1] + 0.01 || y < b[2] - 0.01 || y > b[3] + 0.01) continue; for (const p of z.polys) for (const [px, py] of p) { const d = Math.hypot((px - x) * 81.9, (py - y) * 111.2); if (d < bd) { bd = d; best = z.id; } } } return best; };

function simplify(pts, tol) { if (pts.length < 3) return pts; const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let md = 0, mi = -1; const [ax, ay] = pts[a], [bx, by] = pts[b], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1e-12;
    for (let i = a + 1; i < b; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / L; if (d > md) { md = d; mi = i; } } if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); } }
  return pts.filter((_, i) => keep[i]); }

// ---- the reference weekday ----
const feed = table("feed_info.txt")[0];
const cal = table("calendar.txt"), calx = table("calendar_dates.txt");
let day = process.argv[2];
if (!day) { // the second Wednesday in the feed
  let d = new Date(Date.UTC(+feed.feed_start_date.slice(0, 4), +feed.feed_start_date.slice(4, 6) - 1, +feed.feed_start_date.slice(6, 8))), n = 0;
  for (;;) { if (d.getUTCDay() === 3 && ++n === 2) break; d = new Date(d.getTime() + 864e5); }
  day = d.toISOString().slice(0, 10).replace(/-/g, "");
}
const dow = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][new Date(day.slice(0, 4) + "-" + day.slice(4, 6) + "-" + day.slice(6) + "T12:00:00Z").getUTCDay()];
const active = new Set(cal.filter((c) => c[dow] === "1" && c.start_date <= day && c.end_date >= day).map((c) => c.service_id));
for (const x of calx) if (x.date === day) { if (x.exception_type === "1") active.add(x.service_id); else active.delete(x.service_id); }

// ---- routes we model ----
const KEEP = new Set(["Rapid Transit", "Regional Rail", "Ferry", "Frequent Bus", "Local Bus", "Coverage Bus", "Commuter Bus"]);
const routes = table("routes.txt").filter((r) => KEEP.has(r.route_desc) && !/^Shuttle/.test(r.route_id));
const RT = new Map(routes.map((r) => [r.route_id, r]));
const trips = table("trips.txt").filter((t) => RT.has(t.route_id) && active.has(t.service_id));
const tripInfo = new Map(trips.map((t) => [t.trip_id, t]));
const stops = new Map(table("stops.txt").map((s) => [s.stop_id, s]));

// ---- stop times for the day's trips (streamed: the file is large) ----
const ST = new Map();
const rl = createInterface({ input: createReadStream(join(G, "stop_times.txt")) }); let head = null;
for await (const line of rl) { if (!head) { head = parseLine(line.replace(/^﻿/, "")); continue; } const i = line.indexOf(","), tid = line.slice(0, i); if (!tripInfo.has(tid)) continue;
  const v = parseLine(line), o = {}; head.forEach((k, j) => (o[k] = v[j])); (ST.get(tid) || ST.set(tid, []).get(tid)).push([+o.stop_sequence, o.stop_id, secs(o.departure_time || o.arrival_time)]); }
for (const a of ST.values()) a.sort((x, y) => x[0] - y[0]);

// ---- per route: morning frequency, the patterns that run then, hops and shapes ----
const AM0 = 7 * 3600, AM1 = 9 * 3600;
const shapes = new Map(); for (const s of table("shapes.txt")) (shapes.get(s.shape_id) || shapes.set(s.shape_id, []).get(s.shape_id)).push([+s.shape_pt_sequence, +s.shape_pt_lon, +s.shape_pt_lat]);
const byRoute = new Map(); for (const t of trips) { const st = ST.get(t.trip_id); if (!st || !st.length) continue; (byRoute.get(t.route_id) || byRoute.set(t.route_id, []).get(t.route_id)).push({ t, st, dep: st[0][2] }); }

function hops(geoKey, st) {
  const Z = ZG[geoKey], runs = [];
  for (const [, sid, tm] of st) { const s = stops.get(sid); if (!s) continue; const p = s.parent_station && stops.get(s.parent_station) || s; const z = zoneOf(Z, +p.stop_lon, +p.stop_lat); if (!z) continue;
    const r = runs[runs.length - 1]; if (r && r.z === z) { r.t1 = tm; r.n++; } else runs.push({ z, t0: tm, t1: tm, n: 1 }); }
  const out = [];
  for (let i = 1; i < runs.length; i++) { const a = runs[i - 1], b = runs[i]; out.push([a.z, b.z, Math.max(1, Math.round(((b.t0 + b.t1) / 2 - (a.t0 + a.t1) / 2) / 6) / 10)]); }
  return out;
}
const mergeHops = (lists) => { const m = new Map(); for (const l of lists) for (const [a, b, t] of l) { const k = a < b ? a + "|" + b : b + "|" + a; if (!m.has(k) || m.get(k)[2] > t) m.set(k, [a, b, t]); } return [...m.values()]; };

const out = [], STN = new Map();
for (const [rid, list] of byRoute) {
  const r = RT.get(rid), am = list.filter((x) => x.dep >= AM0 && x.dep < AM1);
  if (!am.length) continue; // nothing in the morning rush: not a commuting route (CapeFLYER, event trains, seasonal boats)
  const perDir = [0, 1].map((d) => am.filter((x) => x.t.direction_id === String(d)).length), trips2h = Math.max(...perDir);
  const headway = 120 / Math.max(1, trips2h), wait = Math.round(Math.min(headway / 2, 15) * 10) / 10;
    const pats = new Map(); for (const x of am) (pats.get(x.t.route_pattern_id) || pats.set(x.t.route_pattern_id, []).get(x.t.route_pattern_id)).push(x);
  // every pattern that runs in the rush (branches, expresses, short trips), one middle-of-the-rush trip of each
  const reps = [...pats.values()].map((v) => v.sort((a, b) => a.dep - b.dep)[Math.floor(v.length / 2)]);
  const shapeIds = [...new Set(reps.map((x) => x.t.shape_id))].filter((s) => shapes.has(s));
  // one shape per direction is enough unless branches differ: keep shapes that add more than a little new ground
  const polys = []; const seen = new Set();
  for (const sid of shapeIds.sort((a, b) => shapes.get(b).length - shapes.get(a).length)) {
    const raw = shapes.get(sid).sort((a, b) => a[0] - b[0]).map(([, x, y]) => [x, y]);
    const cells = raw.map(([x, y]) => Math.round(x / 0.003) + ":" + Math.round(y / 0.003)), fresh = cells.filter((c) => !seen.has(c)).length;
    if (polys.length && fresh < cells.length * 0.15) continue; cells.forEach((c) => seen.add(c));
    polys.push(simplify(raw, r.route_type === "3" ? 0.0005 : 0.0003).map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)]));
  }
  const type = r.route_type, short = r.route_short_name;
  const mode = type === "2" ? "rail" : type === "4" ? "ferry" : type === "3" ? "bus" : "subway";
  const kind = mode === "bus" ? (/^SL/.test(short) ? "sl" : /^CT/.test(short) ? "ct" : r.route_desc === "Frequent Bus" ? "key" : r.route_desc === "Commuter Bus" ? "express" : "local") : mode === "subway" ? "rapid" : mode;
  const id = mode === "bus" ? short : rid;
  const name = mode === "bus" ? (kind === "sl" ? "Silver Line " + short : kind === "ct" ? "Crosstown " + short : "Route " + short) : r.route_long_name;
  // the stops each place has on this route, and the average walk to the nearest one from homes spread over the place
  // (capped: beyond about 12-15 minutes people take a bus, bike or drive to the station)
  const acc = {}, stn = [];
  for (const key of ["gb", "cor", "ma"]) { const byZ = {}; for (const x of reps) for (const [, sid] of x.st) { const s0 = stops.get(sid); if (!s0) continue; const p = s0.parent_station && stops.get(s0.parent_station) || s0; const z = zoneOf(ZG[key], +p.stop_lon, +p.stop_lat); if (!z) continue; (byZ[z] = byZ[z] || new Map()).set(p.stop_id, p); }
    acc[key] = {}; const cap = mode === "rail" || mode === "ferry" ? 12 : 15;
    for (const [z, m] of Object.entries(byZ)) { const ps = [...m.values()].map((p) => [+p.stop_lon, +p.stop_lat]); let tot = 0; const S = SAMPLES[key][z] || [];
      for (const q of S) { let d = 1e9; for (const p of ps) d = Math.min(d, Math.hypot((p[0] - q[0]) * 81.9, (p[1] - q[1]) * 111.2)); tot += Math.min(cap, d * 1.3 / 4.8 * 60); }
      acc[key][z] = Math.round((S.length ? tot / S.length : 5) * 10) / 10;
      if (mode !== "bus") for (const p of m.values()) stn.push(p); } }
  for (const p of stn) { const k = p.stop_id; const e = STN.get(k) || STN.set(k, { n: p.stop_name, x: +(+p.stop_lon).toFixed(5), y: +(+p.stop_lat).toFixed(5), l: [] }).get(k); if (!e.l.includes(id)) e.l.push(id); }
  out.push({ id, gid: rid, name, long: r.route_long_name, mode, kind, color: "#" + r.route_color, wait, peak: Math.round(trips2h / 2 * 10) / 10,
    pts: polys, gb: mergeHops(reps.map((x) => hops("gb", x.st))), cor: mergeHops(reps.map((x) => hops("cor", x.st))), ma: mergeHops(reps.map((x) => hops("ma", x.st))), acc });
}
const order = { rapid: 0, rail: 1, ferry: 2, key: 3, sl: 4, ct: 5, local: 6, express: 7 };
out.sort((a, b) => order[a.kind] - order[b.kind] || a.id.localeCompare(b.id, "en", { numeric: true }));
const label = feed.feed_version.split(",")[0] + " schedule";
writeFileSync(join(here, "..", "src", "data", "routes.js"),
  "// ===== MBTA routes (generated by tools/4_routes.mjs from the MBTA's GTFS: " + feed.feed_version.replace(/"/g, "") + "; weekday " + day + ") =====\n" +
  "// Every subway, commuter rail, bus and ferry route that runs between 7 and 9 on a weekday morning: id, the MBTA's route id (gid), names, mode, kind,\n" +
  "// average wait to board in the rush (half the headway, at most 15 min), trips an hour, simplified shapes, scheduled hops [from, to, minutes]\n" +
  "// between Greater Boston towns (gb) and corridor neighbourhoods (cor), and the average walk (minutes) to the route's nearest stop in each place (acc).\n" +
  "const TRANSIT_FEED=" + JSON.stringify({ label, version: feed.feed_version, day }) + ";\nconst TRANSIT_ROUTES=[\n" + out.map((r) => JSON.stringify(r)).join(",\n") + "\n];\n" +
  "// stations and piers on the subway, commuter rail and ferries: name, position, routes\nconst TRANSIT_STATIONS=" + JSON.stringify([...STN.values()]) + ";\n");
const n = (m) => out.filter((r) => r.mode === m).length;
console.log("weekday", day, "|", out.length, "routes:", n("subway"), "subway,", n("rail"), "commuter rail,", n("bus"), "bus,", n("ferry"), "ferry |", out.reduce((a, r) => a + r.pts.reduce((b, p) => b + p.length, 0), 0), "shape points |",
  out.reduce((a, r) => a + r.gb.length, 0), "town hops,", out.reduce((a, r) => a + r.cor.length, 0), "neighbourhood hops");
