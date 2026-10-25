// Builds src/data/routes.js: every MBTA bus route (and the Silver Line), with a simplified shape for the map
// and the hops it makes between Greater Boston towns and between the corridor's neighbourhoods.
//   cd simulator/tools && sh fetch_inputs.sh && node 4_routes.mjs
// Input: input/bus_lines.geojson (MassGIS MBTA bus routes, via xixierin/mbta-typologies). The shapes predate
// the 2024-26 Bus Network Redesign, so a few routes have since been renumbered or rerouted.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const here = dirname(fileURLToPath(import.meta.url));
const src = (f) => readFileSync(join(here, "..", "src", f), "utf8");
const ctx = {};
vm.createContext(ctx);
vm.runInContext(src("data/greater-boston.js") + "\n" + src("data/corridor-geo.js") + "\n;this.GEO_GB=GEO_GB;this.GEO=GEO;", ctx);
const { GEO_GB, GEO } = ctx;

const km = (a, b) => Math.hypot((a[0] - b[0]) * 81.9, (a[1] - b[1]) * 111.2);
function inPoly(x, y, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c; } return c; }
function prep(geo) { return geo.map((g) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of g.polys) for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { id: g.id, polys: g.polys, bb: [x0, x1, y0, y1] }; }); }
const ZG = { gb: prep(GEO_GB), cor: prep(GEO) };
const zoneOf = (Z, [x, y]) => { for (const z of Z) { const b = z.bb; if (x < b[0] || x > b[1] || y < b[2] || y > b[3]) continue; if (z.polys.some((p) => inPoly(x, y, p))) return z.id; } return null; };

function simplify(pts, tol) { // Douglas-Peucker
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let md = 0, mi = -1; const [ax, ay] = pts[a], [bx, by] = pts[b], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1e-12;
    for (let i = a + 1; i < b; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / L; if (d > md) { md = d; mi = i; } }
    if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); } }
  return pts.filter((_, i) => keep[i]);
}

// public names, kinds, typical wait to board (minutes) and average speed including stops (km/h)
const SL = { 741: "SL1", 742: "SL2", 743: "SL3", 746: "SLW", 749: "SL5", 751: "SL4" }, CT = { 701: "CT1", 747: "CT2", 708: "CT3" };
const KEY = new Set(["1", "15", "22", "23", "28", "32", "39", "57", "66", "71", "73", "77", "111", "116", "117"]);
function kindOf(id) {
  if (SL[id]) return { id: SL[id], name: "Silver Line " + SL[id], kind: "sl", wait: 6, kmh: ["SL1", "SL2", "SL3", "SLW"].includes(SL[id]) ? 17 : 12 };
  if (CT[id]) return { id: CT[id], name: "Crosstown " + CT[id], kind: "ct", wait: 10, kmh: 14 };
  const n = String(+id.replace(/[A-Z]$/, "")) + (/[A-Z]$/.test(id) ? id.slice(-1) : "");
  const num = +id.replace(/[A-Z]$/, "");
  const express = (num >= 300 && num < 600 && ![411, 424, 426, 428, 429, 430, 435, 436, 439, 441, 442, 450, 451, 455, 456, 465].includes(num)) || [424, 426, 428, 434, 448, 449, 459].includes(num) || n === "34E";
  if (KEY.has(n)) return { id: n, name: "Route " + n, kind: "key", wait: 6, kmh: 12 };
  if (express) return { id: n, name: "Express " + n, kind: "express", wait: 20, kmh: 22 };
  return { id: n, name: "Route " + n, kind: "local", wait: 12, kmh: 12 };
}
// stretches where a route crosses a neighbourhood without stopping (the Tobin Bridge over Charlestown)
const NO_STOP = { cor: { charlestown: new Set(["111", "426", "428", "450", "455", "459", "424", "434", "448", "449"]) } };

const raw = JSON.parse(readFileSync(join(here, "input", "bus_lines.geojson"), "utf8")).features;
const byRoute = new Map();
for (const f of raw) {
  const pre = f.properties.ROUTE.slice(0, -4); if (/^97/.test(pre)) continue; // 9701-9703 were short-lived variants
  const pts = f.geometry.coordinates; let L = 0; for (let i = 1; i < pts.length; i++) L += km(pts[i - 1], pts[i]);
  const cur = byRoute.get(pre); if (!cur || L > cur.L) byRoute.set(pre, { pts, L });
}

function hops(geoKey, pts, info) {
  const Z = ZG[geoKey], skip = NO_STOP[geoKey] || {};
  const runs = []; let d = 0, last = null;
  for (let i = 0; i < pts.length; i++) {
    if (i) d += km(pts[i - 1], pts[i]);
    if (i % 3 && i !== pts.length - 1) continue; // every third vertex is plenty
    let z = zoneOf(Z, pts[i]); if (z && skip[z] && skip[z].has(info.id)) z = null;
    if (!z) { last = null; continue; }
    if (last && last.z === z) last.d1 = d; else { last = { z, d0: d, d1: d }; runs.push(last); }
  }
  // drop brief clips of a town's corner, then merge neighbours that are now the same town
  const kept = runs.filter((r, i) => r.d1 - r.d0 >= 0.35 || i === 0 || i === runs.length - 1);
  const merged = []; for (const r of kept) { const p = merged[merged.length - 1]; if (p && p.z === r.z) p.d1 = r.d1; else merged.push({ ...r }); }
  const out = [], seen = new Set();
  for (let i = 1; i < merged.length; i++) {
    const a = merged[i - 1], b = merged[i]; const k = a.z < b.z ? a.z + "|" + b.z : b.z + "|" + a.z; if (seen.has(k)) continue; seen.add(k);
    const dist = Math.max(0.4, (b.d0 + b.d1) / 2 - (a.d0 + a.d1) / 2);
    out.push([a.z, b.z, Math.round(dist / info.kmh * 60 * 10) / 10]);
  }
  return out;
}

const routes = [];
for (const [pre, { pts, L }] of [...byRoute].sort((a, b) => a[0].localeCompare(b[0], "en", { numeric: true }))) {
  const info = kindOf(pre);
  const shape = simplify(pts, 0.0005).map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)]);
  routes.push({ ...info, km: +L.toFixed(1), pts: shape, gb: info.id === "SL3" ? [] : hops("gb", pts, info), cor: info.id === "SL3" ? [] : hops("cor", pts, info) });
}
const order = { key: 0, sl: 1, ct: 2, local: 3, express: 4 };
routes.sort((a, b) => order[a.kind] - order[b.kind] || a.id.localeCompare(b.id, "en", { numeric: true }));
const body = routes.map((r) => JSON.stringify(r)).join(",\n");
writeFileSync(join(here, "..", "src", "data", "routes.js"),
  "// ===== MBTA bus routes and the Silver Line (generated by tools/4_routes.mjs from MassGIS shapes; before the 2024-26 Bus Network Redesign) =====\n" +
  "// id, name, kind (key/sl/ct/local/express), wait to board (min), speed (km/h), length (km), a simplified shape, and hops [from, to, minutes]\n" +
  "// between Greater Boston towns (gb) and corridor neighbourhoods (cor).\nconst BUS_ROUTES=[\n" + body + "\n];\n");
const pts = routes.reduce((a, r) => a + r.pts.length, 0);
console.log(routes.length, "routes,", pts, "shape points,", routes.reduce((a, r) => a + r.gb.length, 0), "town hops,", routes.reduce((a, r) => a + r.cor.length, 0), "neighbourhood hops");
