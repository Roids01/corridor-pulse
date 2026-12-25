// The Chelsea map: loads the streets, buildings, census tracts, transit lines
// and town outlines and draws them on one canvas, with drag/pinch to pan and
// zoom and a Reset view button. main.js and the panels add to it through
// `map`: people and buses, tract shading, commute lines, cards and lighting.
import {
  bufferedBox, makeProjection, boxRing, worldToScreen, screenToWorld, fitView, panBy, zoomAt,
} from './geo.js';
import {
  STREET_STYLES, LABEL_MIN_SCALE, BUILDING_COLORS, TRACT_STYLE, TRANSIT_STYLE, GROUND, FONT, INK,
} from './map-style.js';
import { placeLabels } from './labels.js';
import { formatDate } from './app/dom.js';
import {
  bboxOf, intersects, viewBounds, buildGrid, chunkLine, nearestStop, nearestRoute,
} from './spatial.js';

const canvas = document.getElementById('map');
const screenCtx = canvas.getContext('2d');
let ctx = screenCtx; // the cached layers below borrow the drawing functions
const resetBtn = document.getElementById('reset-view');
const cardEl = document.getElementById('card');

const CELL_METERS = 400; // grid cell size for culling streets and buildings
const TAP_SLOP_PX = 6; // a press that moves less than this is a tap, not a drag
const HIT_PX = { mouse: 6, touch: 14 }; // how close a pointer must be to a route or stop

export const state = {
  // Which layers are on; the panel checkboxes write here.
  layers: { streets: true, buildings: true, tracts: true, routes: true, stops: true },
  hover: null, // { kind: 'stop' | 'route', item, world: [x, y] } shown in the card
  sources: [], // data/sources.json
  // Features drawn in the last frame, per layer (for the playtest and devtools).
  drawn: { streets: 0, buildings: 0, tracts: 0, routes: 0, stops: 0 },
  area: null, // config/area.json
  outline: [], // Chelsea box, world meters
  buffered: [], // box plus buffer, world meters
  home: null, // starting view
  // Screen edges covered by the panel, so views center on the map that shows.
  insets: { left: 0, right: 0, top: 0, bottom: 0 },
  view: { cx: 0, cy: 0, scale: 1 },
  width: 0, // canvas size in CSS pixels
  height: 0,
  dpr: 1,
  streets: [], // data/streets.json, with lines projected to world meters
  buildings: [], // data/buildings.json, outlines in world meters
  tracts: [], // data/tracts.json, outlines and centers in world meters
  routes: [], // data/transit.json routes, shapes in world meters, in drawing order
  stops: [], // data/transit.json stops, positions in world meters
  // Prebuilt Path2D shapes in world meters. Streets and buildings are split
  // into grid cells (one Path2D per style per cell), so a frame strokes only
  // the cells on screen with a handful of calls each.
  streetCells: [], // [{ box, count, paths: Map(style -> Path2D) }]
  buildingCells: [], // [{ box, count, paths: Map(type -> Path2D) }]
  tractShapes: [], // [{ tract, box, path }]
  routePaths: [], // [{ route, pieces: [{ box, path }] }] in drawing order
  routeById: new Map(),
  labels: [], // street name anchors: { name, cls, x, y, angle, len }
  towns: [], // data/towns.json, outlines in world meters
  water: [], // harbor, rivers and ponds from the same file
  project: null, // [lon, lat] -> world meters
};

// Expose a small handle for the playtest and for poking around in devtools.
window.ChelseaMap = {
  state,
  reset: resetView,
  pan: (dx, dy) => { state.view = panBy(state.view, dx, dy); requestDraw(); },
  zoom: (factor) => {
    state.view = zoomAt(state.view, state.width, state.height, state.width / 2, state.height / 2, factor);
    requestDraw();
  },
  // Street pieces whose name matches (case-insensitive), for the playtest.
  findTract: (label) => state.tracts.find((t) => t.label === label || t.geoid === label) || null,
  // Tract labels drawn in the last frame, for the playtest.
  shownTractLabels: [],
  // Transit routes by id or name ("SL3" or "743") and stops by name.
  findRoute: (key) => state.routes.find((r) => r.id === key || r.name === key) || null,
  findStops: (name) => state.stops.filter((st) => st.name.toLowerCase().includes(name.toLowerCase())),
  findStreets: (name) => state.streets.filter((st) => (st.name || '').toLowerCase().includes(name.toLowerCase())),
  isHome: () => !!state.home && ['cx', 'cy', 'scale'].every((k) => Math.abs(state.view[k] - state.home[k]) < 1e-6),
  // Screen pixel (CSS) of a world point, so the playtest can aim pointer events.
  toScreen: ([x, y]) => worldToScreen(state.view, state.width, state.height, x, y),
  get drawn() { return { ...state.drawn }; },
  get hover() { return state.hover; },
  ready: false,
};

// What the rest of the page can add to the map.
export const map = {
  night: 0, // 0 = day, 1 = night
  shade: null, // { colors: Map(geoid -> color), key } fills the tracts
  under: [], // drawn over the ground, below streets' names and routes: (ctx, view helpers)
  over: [], // drawn on top
  pickers: [], // (world point, meters per pixel, touch) -> hover item or null
  cards: {}, // kind -> (card element, item) fills the card
  redraw: requestDraw,
  region: false, // only towns and water, for lines that leave the city
  quiet: false, // thinner routes and smaller stops, so moving buses stand out
};

const styleSettings = () => ({ dark: map.night > 0.5 });

export async function init() {
  const res = await fetch('config/area.json');
  if (!res.ok) throw new Error(`Could not load config/area.json (${res.status})`);
  state.area = await res.json();

  const { bbox, bufferMeters } = state.area;
  const outer = bufferedBox(bbox, bufferMeters);
  // Project around the middle of Chelsea so numbers stay small.
  const proj = makeProjection((bbox.west + bbox.east) / 2, (bbox.south + bbox.north) / 2);
  state.project = proj.project;
  state.outline = boxRing(bbox).map(([lon, lat]) => proj.project(lon, lat));
  state.buffered = boxRing(outer).map(([lon, lat]) => proj.project(lon, lat));

  resize();
  resetView();

  // Map data is optional at this point: without it the area box still draws.
  const [streets, buildings, tracts, transit, sources, towns] = await Promise.all([
    loadJson('data/streets.json'), loadJson('data/buildings.json'), loadJson('data/tracts.json'),
    loadJson('data/transit.json'), loadJson('data/sources.json'), loadJson('data/towns.json'),
  ]);
  state.sources = sources?.sources || [];
  renderSources();
  const toWorld = (pts) => pts.map(([lon, lat]) => proj.project(lon, lat));
  state.towns = (towns?.towns || []).map((t) => {
    const outline = t.outline.map(toWorld);
    const path = new Path2D();
    for (const ring of outline) addLine(path, ring, true);
    const main = outline.reduce((a, b) => (b.length > a.length ? b : a));
    const box = bboxOf(main);
    return { name: t.name, path, box: bboxOf(outline.flat()), center: [(box.minX + box.maxX) / 2, (box.minY + box.maxY) / 2], size: Math.min(box.maxX - box.minX, box.maxY - box.minY) };
  });
  state.water = (towns?.water || []).map((rings) => {
    const outline = rings.map(toWorld);
    const path = new Path2D();
    for (const ring of outline) addLine(path, ring, true);
    return { path, box: bboxOf(outline.flat()) };
  });
  state.streets = (streets?.streets || []).map((st) => ({ ...st, line: toWorld(st.line) }));
  state.buildings = (buildings?.buildings || []).map((b) => ({ ...b, outline: toWorld(b.outline) }));
  state.tracts = (tracts?.tracts || []).map((t) => tractToWorld(t, proj));
  state.routes = (transit?.routes || []).map((r) => ({ ...r, shapes: r.shapes.map(toWorld) }));
  state.stops = (transit?.stops || []).map((st) => ({ ...st, position: proj.project(...st.position) }));
  buildPaths();
  renderLegend();
  requestDraw();

  if (!streets || !buildings) throw new Error('map data is missing, run `npm run data`');
  window.ChelseaMap.ready = true;
}

async function loadJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    console.warn(`Could not load ${url} (${res.status})`);
    return null;
  }
  return res.json();
}

// Project a tract to world meters and keep its size, used to rank labels and
// to hide the label of a tract that is too small on screen to hold it.
function tractToWorld(t, proj) {
  const outline = t.outline.map((ring) => ring.map(([lon, lat]) => proj.project(lon, lat)));
  const pts = outline.flat();
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const width = Math.max(...xs) - Math.min(...xs);
  const height = Math.max(...ys) - Math.min(...ys);
  return { ...t, outline, center: proj.project(t.center[0], t.center[1]), size: Math.min(width, height) };
}

// Add a polyline (or a closed ring) to a Path2D.
function addLine(path, line, close = false) {
  line.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  if (close) path.closePath();
}

// For each grid cell, one Path2D per key (road style or building type).
function cellPaths(items, boxOf, keyOf, add) {
  return buildGrid(items, boxOf, CELL_METERS).map((cell) => {
    const paths = new Map();
    for (const item of cell.items) {
      const key = keyOf(item);
      if (key == null) continue;
      if (!paths.has(key)) paths.set(key, new Path2D());
      add(paths.get(key), item);
    }
    return { box: cell.box, count: cell.items.length, paths };
  });
}

// Build the Path2D shapes and the label anchors once after loading.
function buildPaths() {
  buildTransitPaths();
  state.tractShapes = state.tracts.map((tract) => {
    const path = new Path2D();
    for (const ring of tract.outline) addLine(path, ring, true);
    return { tract, box: bboxOf(tract.outline.flat()), path };
  });
  // Label priority: Chelsea tracts first, then bigger tracts.
  state.tracts.sort((a, b) => (b.inArea - a.inArea) || (b.size - a.size));

  const styleOf = new Map();
  for (const style of STREET_STYLES) for (const cls of style.classes) styleOf.set(cls, style);
  state.streetCells = cellPaths(state.streets, (st) => bboxOf(st.line), (st) => styleOf.get(st.class),
    (path, st) => addLine(path, st.line));
  for (const st of state.streets) {
    if (st.name && LABEL_MIN_SCALE[st.class]) state.labels.push(labelAnchor(st));
  }
  // Bigger roads get first pick of label spots, then longer segments.
  const rank = Object.keys(LABEL_MIN_SCALE);
  state.labels.sort((a, b) => rank.indexOf(a.cls) - rank.indexOf(b.cls) || b.len - a.len);

  state.buildingCells = cellPaths(state.buildings, (b) => bboxOf(b.outline), (b) => b.type || 'other',
    (path, b) => addLine(path, b.outline, true));
}

// Each route's shapes are cut into short pieces with their own box, so only
// the pieces on screen are stroked. Routes are sorted so buses draw first
// and rail last; plain yellow buses go under colored lines like the Silver Line.
function buildTransitPaths() {
  const rank = (r) => {
    const t = TRANSIT_STYLE.order.indexOf(r.type);
    return (t < 0 ? TRANSIT_STYLE.order.length : t) * 2 + (r.color === TRANSIT_STYLE.plainBus ? 0 : 1);
  };
  state.routes.sort((a, b) => rank(a) - rank(b) || (a.id < b.id ? -1 : 1));
  state.routeById = new Map(state.routes.map((r) => [r.id, r]));
  state.routePaths = state.routes.map((route) => {
    const pieces = route.shapes.flatMap((line) => chunkLine(line)).map((piece) => {
      const path = new Path2D();
      addLine(path, piece);
      return { box: bboxOf(piece), path };
    });
    return { route, pieces };
  });
  // Each stop dot takes the color of the top-most route it serves.
  const order = new Map(state.routes.map((r, i) => [r.id, i]));
  for (const st of state.stops) {
    const top = Math.max(...st.routes.map((id) => order.get(id) ?? -1));
    st.color = state.routes[top]?.color || '#ffffff';
  }
}

// A label sits on the middle of the street piece's longest segment.
function labelAnchor(st) {
  let best = 0;
  let len = 0;
  for (let i = 0; i + 1 < st.line.length; i++) {
    const d = Math.hypot(st.line[i + 1][0] - st.line[i][0], st.line[i + 1][1] - st.line[i][1]);
    if (d > len) { len = d; best = i; }
  }
  const [a, b] = [st.line[best], st.line[best + 1]];
  return {
    name: st.name,
    cls: st.class,
    len,
    x: (a[0] + b[0]) / 2,
    y: (a[1] + b[1]) / 2,
    angle: Math.atan2(b[1] - a[1], b[0] - a[0]),
  };
}

// Fits a world box into the part of the screen the panel leaves free.
export function viewFor(box, padding = 24) {
  const { left, right, top, bottom } = state.insets;
  const w = Math.max(120, state.width - left - right);
  const h = Math.max(120, state.height - top - bottom);
  const v = fitView(box, w, h, padding);
  return { cx: v.cx - (left - right) / 2 / v.scale, cy: v.cy + (top - bottom) / 2 / v.scale, scale: v.scale };
}

function homeView() {
  return viewFor(bboxOf(state.outline), 10);
}

export function setInsets(insets) {
  const wasHome = window.ChelseaMap.isHome();
  Object.assign(state.insets, insets);
  if (!state.area) return;
  if (wasHome) resetView(); else { state.home = homeView(); requestDraw(); }
}

export function resetView() {
  stopFlying();
  state.home = homeView();
  state.view = { ...state.home };
  requestDraw();
}

// Glides to a view; jumps straight there when the device asks for less motion.
let flight = 0;
const stopFlying = () => { cancelAnimationFrame(flight); flight = 0; };
export function flyTo(view, ms = 600) {
  stopFlying();
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { state.view = view; requestDraw(); return; }
  const from = { ...state.view };
  const start = performance.now();
  const step = (now) => {
    const f = Math.min(1, (now - start) / ms);
    const e = 1 - (1 - f) ** 3;
    const scale = Math.exp(Math.log(from.scale) + (Math.log(view.scale) - Math.log(from.scale)) * e);
    state.view = { cx: from.cx + (view.cx - from.cx) * e, cy: from.cy + (view.cy - from.cy) * e, scale };
    requestDraw();
    flight = f < 1 ? requestAnimationFrame(step) : 0;
  };
  flight = requestAnimationFrame(step);
}

// ---- Drawing ----
let drawQueued = false;
export function requestDraw() {
  if (drawQueued) return;
  drawQueued = true;
  requestAnimationFrame(() => { drawQueued = false; draw(); });
}

// Two cached pictures: the ground (water, land, buildings, streets) and the
// lettering (routes, stops, names). They are repainted only when the view, a
// layer or the lighting changes, so people and buses can move at full speed.
const ground = { canvas: document.createElement('canvas'), key: '' };
const lettering = { canvas: document.createElement('canvas'), key: '' };

function repaint(layer, key, paint) {
  if (layer.key === key) return;
  layer.key = key;
  layer.canvas.width = canvas.width;
  layer.canvas.height = canvas.height;
  ctx = layer.canvas.getContext('2d');
  ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
  paint();
  ctx = screenCtx;
}

const NIGHT = [58, 80, 122]; // the ground is multiplied by this after dark

function draw() {
  const { width: w, height: h, view, dpr } = state;
  if (!state.area || !w) return;
  const bounds = viewBounds(view, w, h, 24);
  const where = [view.cx, view.cy, view.scale, canvas.width, canvas.height, JSON.stringify(state.layers), state.streets.length].join();
  const dark = styleSettings().dark;
  repaint(ground, `${where}|${map.region}|${map.shade?.key || ''}|${state.towns.length}`, () => {
    Object.assign(state.drawn, { streets: 0, buildings: 0, tracts: 0 });
    drawLand(bounds);
    if (!map.region) drawMapData(bounds);
  });
  repaint(lettering, `${where}|${dark}|${map.quiet}|${map.region}|${map.shade?.key || ''}|${state.stops.length}`, () => {
    Object.assign(state.drawn, { routes: 0, stops: 0 });
    window.ChelseaMap.shownTractLabels = [];
    const taken = drawTownLabels();
    if (map.region) return;
    if (state.layers.tracts) drawTracts(bounds);
    drawTransit(bounds);
    const tractLabels = state.layers.tracts ? drawTractLabels() : [];
    if (state.layers.streets) drawStreetLabels([...taken, ...tractLabels]);
  });
  const paste = (layer) => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(layer.canvas, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  paste(ground);
  if (map.night > 0) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgb(${NIGHT.map((c) => Math.round(255 + (c - 255) * map.night)).join()})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }
  for (const f of map.under) f(ctx, bounds);
  paste(lettering);
  drawHighlight();
  for (const f of map.over) f(ctx, bounds);
  drawScaleBar();
  positionCard();
}

// Land by town, tract shading, then the harbor, the Mystic and Chelsea Creek.
function drawLand(bounds) {
  ctx.fillStyle = GROUND.water;
  ctx.fillRect(0, 0, state.width, state.height);
  ctx.save();
  useWorldTransform();
  const towns = state.towns.filter((t) => intersects(t.box, bounds));
  for (const t of towns) { ctx.fillStyle = t.name !== 'Chelsea' ? GROUND.land : map.region ? GROUND.focus : GROUND.here; ctx.fill(t.path); }
  if (map.shade) {
    for (const { tract, path } of state.tractShapes) {
      const color = map.shade.colors.get(tract.geoid);
      if (color) { ctx.fillStyle = color; ctx.fill(path); }
    }
  }
  ctx.strokeStyle = GROUND.border;
  ctx.lineWidth = 1 / state.view.scale;
  for (const t of towns) ctx.stroke(t.path);
  ctx.fillStyle = GROUND.water;
  for (const x of state.water) if (intersects(x.box, bounds)) ctx.fill(x.path, 'evenodd');
  ctx.restore();
}

// Town names, once the map is zoomed out past Chelsea's own streets.
function drawTownLabels() {
  const { view, width: w, height: h } = state;
  if (view.scale > 0.11) return [];
  ctx.save();
  ctx.font = `600 13px ${FONT}`;
  const items = [];
  for (const t of [...state.towns].sort((a, b) => (b.name === 'Chelsea') - (a.name === 'Chelsea') || b.size - a.size)) {
    const textW = ctx.measureText(t.name).width;
    if (t.name !== 'Chelsea' && t.size * view.scale < 22) continue;
    const [x, y] = worldToScreen(view, w, h, ...t.center);
    // Leave room for the scale bar.
    if (x - textW / 2 < state.insets.left + 170 && Math.abs(y - (h - state.insets.bottom - 20)) < 26) continue;
    items.push({ x, y, w: textW + 6, h: 16, text: t.name });
  }
  const placed = placeLabels(items, w, h, 3);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fillStyle = '#3c4d52';
  for (const lb of placed) { ctx.strokeText(lb.text, lb.x, lb.y); ctx.fillText(lb.text, lb.x, lb.y); }
  ctx.restore();
  return placed;
}

// Set the canvas transform so world meters map straight to device pixels
// (same as worldToScreen, times the device pixel ratio; world y points up).
export function useWorldTransform() {
  const { view, width: w, height: h, dpr } = state;
  const s = view.scale;
  ctx.setTransform(dpr * s, 0, 0, -dpr * s, dpr * (w / 2 - view.cx * s), dpr * (h / 2 + view.cy * s));
}

// Buildings first, then streets on top, only for the grid cells on screen.
function drawMapData(bounds) {
  const s = state.view.scale;
  ctx.save();
  useWorldTransform();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (state.layers.buildings) {
    const cells = state.buildingCells.filter((c) => intersects(c.box, bounds));
    state.drawn.buildings = cells.reduce((n, c) => n + c.count, 0);
    for (const cell of cells) {
      for (const [type, path] of cell.paths) {
        ctx.fillStyle = map.shade ? GROUND.shadedBuilding : BUILDING_COLORS[type] || BUILDING_COLORS.other;
        ctx.fill(path);
      }
    }
    if (s > 1.5) { // outlines only once buildings are big enough to see them
      ctx.strokeStyle = 'rgba(90, 80, 70, 0.35)';
      ctx.lineWidth = 0.6 / s;
      for (const cell of cells) for (const path of cell.paths.values()) ctx.stroke(path);
    }
  }

  if (state.layers.streets) {
    const cells = state.streetCells.filter((c) => intersects(c.box, bounds));
    state.drawn.streets = cells.reduce((n, c) => n + c.count, 0);
    // Each road class, smallest first: a darker casing, then the fill on top.
    for (const style of STREET_STYLES) {
      const paths = cells.map((c) => c.paths.get(style)).filter(Boolean);
      if (!paths.length) continue;
      const width = Math.max(style.meters, style.minPx / s);
      ctx.strokeStyle = style.casing;
      ctx.lineWidth = width + 1.2 / s;
      for (const path of paths) ctx.stroke(path);
      ctx.strokeStyle = style.color;
      ctx.lineWidth = width;
      for (const path of paths) ctx.stroke(path);
    }
  }
  ctx.restore();
}

// Tract outlines on top of streets and buildings, in screen-pixel widths.
function drawTracts(bounds) {
  const s = state.view.scale;
  const shapes = state.tractShapes.filter((t) => intersects(t.box, bounds));
  state.drawn.tracts = shapes.length;
  ctx.save();
  useWorldTransform();
  ctx.lineJoin = 'round';
  // Neighbors first, then Chelsea's tracts on top.
  for (const key of ['other', 'core']) {
    const style = TRACT_STYLE[key];
    ctx.strokeStyle = style.color;
    ctx.lineWidth = style.width / s;
    ctx.setLineDash(style.dash.map((d) => d / s));
    for (const { tract, path } of shapes) if (!!tract.inArea === (key === 'core')) ctx.stroke(path);
  }
  ctx.restore();
}

// Stop dots grow a little as you zoom in, from 2.5 to 6 px.
function stopRadius() {
  return Math.min(6, Math.max(2.5, 3 + Math.log2(state.view.scale / 0.3))) * (map.quiet ? 0.7 : 1);
}

function stopsShown() {
  return state.layers.stops && state.view.scale >= TRANSIT_STYLE.stopMinScale;
}

// Transit lines in MBTA colors (with a white casing so they read over the
// streets), then stop dots on top. Widths stay the same on screen at any zoom.
function drawTransit(bounds) {
  const { view, width: w, height: h } = state;
  const s = view.scale;
  if (state.layers.routes) {
    ctx.save();
    useWorldTransform();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const { route, pieces } of state.routePaths) {
      const shown = pieces.filter((p) => intersects(p.box, bounds));
      if (!shown.length) continue;
      state.drawn.routes++;
      const width = (TRANSIT_STYLE.width[route.type] || TRANSIT_STYLE.width.other) * (map.quiet ? 0.65 : 1);
      ctx.strokeStyle = TRANSIT_STYLE.casing;
      ctx.lineWidth = (width + 2) / s;
      for (const p of shown) ctx.stroke(p.path);
      ctx.strokeStyle = route.color;
      ctx.lineWidth = width / s;
      for (const p of shown) ctx.stroke(p.path);
    }
    ctx.restore();
  }

  if (!stopsShown()) return;
  const r = stopRadius();
  ctx.save();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = TRANSIT_STYLE.stopStroke;
  for (const st of state.stops) {
    const [sx, sy] = worldToScreen(view, w, h, st.position[0], st.position[1]);
    if (sx < -r || sy < -r || sx > w + r || sy > h + r) continue; // off screen
    state.drawn.stops++;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fillStyle = map.quiet ? '#ffffff' : st.color;
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

// Outline the hovered route or stop so it is clear what the card describes.
function drawHighlight() {
  const hv = state.hover;
  if (!hv) return;
  const s = state.view.scale;
  ctx.save();
  if (hv.kind === 'route') {
    const entry = state.routePaths.find((rp) => rp.route === hv.item);
    useWorldTransform();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const width = TRANSIT_STYLE.width[hv.item.type] || TRANSIT_STYLE.width.other;
    for (const [color, extra] of [[INK[styleSettings().dark ? 'night' : 'day'].street, 5], [hv.item.color, 1]]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = (width + extra) / s;
      for (const p of entry?.pieces || []) ctx.stroke(p.path);
    }
  } else if (hv.outline) {
    useWorldTransform();
    ctx.beginPath();
    for (const ring of hv.outline) ring.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.lineWidth = 2.5 / s;
    ctx.strokeStyle = INK[styleSettings().dark ? 'night' : 'day'].street;
    ctx.stroke();
  } else if (hv.item.position) {
    const [sx, sy] = worldToScreen(state.view, state.width, state.height, ...hv.item.position);
    ctx.beginPath();
    ctx.arc(sx, sy, stopRadius() + 4, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = INK[styleSettings().dark ? 'night' : 'day'].street;
    ctx.stroke();
  }
  ctx.restore();
}

// Tract numbers at each tract's internal point. Labels that would overlap a
// higher-priority one are skipped, and so are tracts too small on screen to
// hold their label, so zooming out never piles labels on top of each other.
// Returns the placed labels so street names can stay clear of them.
function drawTractLabels() {
  const { view, width: w, height: h } = state;
  if (!state.tracts.length) return [];
  const long = view.scale >= TRACT_STYLE.longLabelScale;
  ctx.save();
  ctx.font = `700 12px ${FONT}`;
  const items = [];
  for (const t of state.tracts) {
    const text = long ? `Tract ${t.label}` : t.label;
    const textW = ctx.measureText(text).width;
    if (t.size * view.scale < textW + 8) continue; // tract smaller than its label
    const [x, y] = worldToScreen(view, w, h, t.center[0], t.center[1]);
    items.push({ x, y, w: textW + 6, h: 16, text, tract: t });
  }
  const placed = placeLabels(items, w, h, 6);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3.5;
  const ink = INK[styleSettings().dark ? 'night' : 'day'];
  ctx.strokeStyle = ink.halo;
  ctx.fillStyle = ink.tract;
  for (const lb of placed) {
    ctx.strokeText(lb.text, lb.x, lb.y);
    ctx.fillText(lb.text, lb.x, lb.y);
  }
  ctx.restore();
  window.ChelseaMap.shownTractLabels = placed.map(({ x, y, w: lw, h: lh, text }) => ({ x, y, w: lw, h: lh, text }));
  return placed;
}

// Street names, biggest roads first, skipping any that would crowd another
// (or a tract label).
function drawStreetLabels(avoid = []) {
  const { view, width: w, height: h } = state;
  // { x, y, r, name } in screen pixels; tract labels are placed first.
  const placed = avoid.map((lb) => ({ x: lb.x, y: lb.y, r: lb.w / 2 + 4, name: '' }));
  ctx.save();
  ctx.font = `600 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  const ink = INK[styleSettings().dark ? 'night' : 'day'];
  ctx.strokeStyle = ink.halo;
  ctx.fillStyle = ink.street;
  for (const lb of state.labels) {
    if (view.scale < LABEL_MIN_SCALE[lb.cls]) continue;
    const [sx, sy] = worldToScreen(view, w, h, lb.x, lb.y);
    if (sx < 0 || sy < 0 || sx > w || sy > h) continue;
    const textW = ctx.measureText(lb.name).width;
    if (lb.len * view.scale < textW * 0.8) continue; // segment too short on screen
    const r = textW / 2 + 6;
    // Skip if close to another label, or to the same name within 220 px.
    if (placed.some((p) => Math.hypot(p.x - sx, p.y - sy) < (p.name === lb.name ? 220 : p.r + r * 0.5))) continue;
    placed.push({ x: sx, y: sy, r, name: lb.name });
    // Screen y points down, so flip the angle, then keep the text upright.
    let a = -lb.angle;
    if (a > Math.PI / 2) a -= Math.PI;
    if (a < -Math.PI / 2) a += Math.PI;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a);
    ctx.strokeText(lb.name, 0, 0);
    ctx.fillText(lb.name, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

// A small scale bar in the bottom-left corner with a round distance.
function drawScaleBar() {
  const target = 120 / state.view.scale; // meters in about 120 px
  const steps = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];
  const meters = steps.find((s) => s >= target * 0.6) || steps[steps.length - 1];
  const px = meters * state.view.scale;
  const x = state.insets.left + 14;
  const y = state.height - state.insets.bottom - 14;
  const bar = INK[styleSettings().dark ? 'night' : 'day'].street;
  ctx.strokeStyle = bar;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 5); ctx.lineTo(x, y); ctx.lineTo(x + px, y); ctx.lineTo(x + px, y - 5);
  ctx.stroke();
  ctx.fillStyle = bar;
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK[styleSettings().dark ? 'night' : 'day'].halo;
  ctx.font = `12px ${FONT}`;
  const label = meters >= 1000 ? `${meters / 1000} km` : `${meters} m`;
  ctx.strokeText(label, x + 4, y - 8);
  ctx.fillText(label, x + 4, y - 8);
}

// ---- Sizing ----
function resize() {
  const dpr = window.devicePixelRatio || 1;
  state.dpr = dpr;
  state.width = canvas.clientWidth;
  state.height = canvas.clientHeight;
  canvas.width = Math.round(state.width * dpr);
  canvas.height = Math.round(state.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  requestDraw();
}
window.addEventListener('resize', () => {
  const wasHome = window.ChelseaMap.isHome();
  resize();
  if (wasHome && state.area) resetView(); // keep the whole area in view
});

// ---- Input: pointer events cover mouse, pen and touch ----
const pointers = new Map(); // pointerId -> {x, y}
let pinchDist = 0;

function localPoint(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

function pinchInfo() {
  const [a, b] = [...pointers.values()];
  return { dist: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
}

// A press that might turn out to be a tap: where and which pointer.
let press = null; // { id, x, y, moved }

canvas.addEventListener('pointerdown', (e) => {
  stopFlying();
  try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
  const p = localPoint(e);
  pointers.set(e.pointerId, p);
  if (pointers.size === 2) pinchDist = pinchInfo().dist;
  // Only a single-finger (or single-button) press can be a tap.
  press = pointers.size === 1 ? { id: e.pointerId, x: p.x, y: p.y, moved: false } : null;
  canvas.classList.add('dragging');
});

canvas.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId)) {
    // A mouse moving with no button down: hover cards.
    if (e.pointerType === 'mouse') {
      const p = localPoint(e);
      setHover(pickAt(p.x, p.y, HIT_PX.mouse));
    }
    return;
  }
  const prev = pointers.get(e.pointerId);
  const p = localPoint(e);
  if (press && !press.moved && Math.hypot(p.x - press.x, p.y - press.y) <= TAP_SLOP_PX) {
    return; // small jitter during a tap: don't pan yet
  }
  if (press) press.moved = true;
  if (pointers.size === 1) {
    state.view = panBy(state.view, p.x - prev.x, p.y - prev.y);
    pointers.set(e.pointerId, p);
  } else if (pointers.size === 2) {
    // Pan by the midpoint's movement, then zoom by the change in finger distance.
    const before = pinchInfo();
    pointers.set(e.pointerId, p);
    const after = pinchInfo();
    state.view = panBy(state.view, after.mid.x - before.mid.x, after.mid.y - before.mid.y);
    if (pinchDist > 0 && after.dist > 0) {
      state.view = zoomAt(state.view, state.width, state.height, after.mid.x, after.mid.y, after.dist / pinchDist);
    }
    pinchDist = after.dist;
  }
  requestDraw();
});

function endPointer(e) {
  const wasTap = e.type === 'pointerup' && press && press.id === e.pointerId && !press.moved;
  if (press && press.id === e.pointerId) press = null;
  pointers.delete(e.pointerId);
  if (pointers.size === 2) pinchDist = pinchInfo().dist;
  if (pointers.size === 0) canvas.classList.remove('dragging');
  if (wasTap) {
    // A tap (or click) opens the card for what is under it, or closes it.
    const p = localPoint(e);
    setHover(pickAt(p.x, p.y, e.pointerType === 'mouse' ? HIT_PX.mouse : HIT_PX.touch));
  }
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('pointerleave', (e) => {
  if (e.pointerType === 'mouse' && !pointers.size) setHover(null);
});

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  stopFlying();
  const p = localPoint(e);
  // Trackpads send small deltas, mouse wheels large ones; exp() handles both smoothly.
  const factor = Math.exp(-e.deltaY * 0.0015);
  state.view = zoomAt(state.view, state.width, state.height, p.x, p.y, factor);
  requestDraw();
}, { passive: false });

resetBtn.addEventListener('click', resetView);

// ---- Hover / tap cards ----

// What is under a screen point: a stop if one is close, else a route.
function pickAt(sx, sy, tolPx) {
  if (!state.area) return null;
  const s = state.view.scale;
  const p = screenToWorld(state.view, state.width, state.height, sx, sy);
  for (const pick of map.pickers) { const hit = pick(p, 1 / s, tolPx > HIT_PX.mouse); if (hit) return hit; }
  if (stopsShown()) {
    const st = nearestStop(state.stops, p, (stopRadius() + tolPx) / s);
    if (st) return { kind: 'stop', item: st, world: st.position };
  }
  if (state.layers.routes) {
    const route = nearestRoute(state.routes, p, tolPx / s);
    if (route) return { kind: 'route', item: route, world: p };
  }
  return null;
}

export function setHover(hit) {
  const same = hit && state.hover && hit.item === state.hover.item;
  if (!hit && !state.hover) return;
  state.hover = hit;
  if (hit && !same) fillCard(hit);
  canvas.classList.toggle('pointing', !!hit);
  requestDraw(); // redraws the highlight and moves the card
}

// A colored chip with a route's short name.
function routeChip(route) {
  const chip = document.createElement('span');
  chip.className = 'chip';
  chip.textContent = route.name;
  chip.style.background = route.color;
  chip.style.color = route.textColor || '#ffffff';
  return chip;
}

function el(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function fillCard({ kind, item }) {
  cardEl.replaceChildren();
  cardEl.dataset.kind = kind;
  if (map.cards[kind]) { map.cards[kind](cardEl, item); return; }
  if (kind === 'stop') {
    cardEl.append(el('h2', item.name));
    if (item.platform) cardEl.append(el('p', `Platform: ${item.platform}`));
    const routes = item.routes.map((id) => state.routeById.get(id)).filter(Boolean);
    cardEl.append(el('p', routes.length === 1 ? 'Served by 1 route:' : `Served by ${routes.length} routes:`));
    const chips = document.createElement('p');
    for (const r of routes) chips.append(routeChip(r));
    cardEl.append(chips);
  } else {
    const title = el('h2', '');
    title.append(routeChip(item));
    if (item.longName && item.longName !== item.name) title.append(item.longName);
    cardEl.append(title);
    const type = item.type ? item.type[0].toUpperCase() + item.type.slice(1) : 'Transit';
    cardEl.append(el('p', `Type: ${type}`));
    const inArea = item.areaStops != null ? ` (${item.areaStops} on this map)` : '';
    cardEl.append(el('p', `${item.stopCount} stops${inArea}`));
  }
}

// Keep the card next to its stop or route point as the map moves.
function positionCard() {
  const hv = state.hover;
  if (!hv) { cardEl.hidden = true; return; }
  const [sx, sy] = worldToScreen(state.view, state.width, state.height, hv.world[0], hv.world[1]);
  if (sx < 0 || sy < 0 || sx > state.width || sy > state.height) { cardEl.hidden = true; return; }
  cardEl.hidden = false;
  const cw = cardEl.offsetWidth;
  const ch = cardEl.offsetHeight;
  let x = sx + 14;
  let y = sy + 14;
  if (x + cw > state.width - 4) x = sx - cw - 14; // flip to the left
  if (y + ch > state.height - state.insets.bottom - 4) y = sy - ch - 14; // flip above
  cardEl.style.left = `${Math.max(state.insets.left + 4, x)}px`;
  cardEl.style.top = `${Math.max(4, y)}px`;
}

// ---- Layer panel ----
for (const box of document.querySelectorAll('input[data-layer]')) {
  box.addEventListener('change', () => {
    state.layers[box.dataset.layer] = box.checked;
    // Drop the card if its layer just went away.
    const hv = state.hover;
    if (hv && ((hv.kind === 'stop' && !state.layers.stops) || (hv.kind === 'route' && !state.layers.routes))) {
      setHover(null);
    }
    requestDraw();
  });
}

// ---- Sources and legend, on the About tab ----
function renderSources() {
  const list = document.getElementById('source-list');
  list.replaceChildren();
  if (!state.sources.length) {
    list.textContent = 'Source list missing, run `npm run data`.';
    return;
  }
  state.sources.forEach((src) => {
    const item = document.createElement('li');
    item.className = 'source';
    item.dataset.sourceId = src.id;
    const link = el('a', src.name);
    link.href = src.url;
    link.target = '_blank';
    link.rel = 'noopener';
    const date = el('time', formatDate(src.date));
    date.dateTime = src.date;
    item.append(link, `: ${src.detail}. ${src.attribution}. ${src.license}. Downloaded `, date, '.');
    list.append(item);
  });
}

function legendItem(label, swatchClass, style) {
  const item = document.createElement('span');
  item.className = 'legend-item';
  const sw = document.createElement('span');
  sw.className = `swatch ${swatchClass}`;
  Object.assign(sw.style, style);
  item.append(sw, label);
  return item;
}

// Colors come from map-style.js and the loaded routes, so they always match the map.
function renderLegend() {
  const box = document.getElementById('legend-items');
  const items = [];
  const road = (cls) => STREET_STYLES.find((s) => s.classes.includes(cls));
  for (const [cls, label] of [['motorway', 'Highway'], ['primary', 'Major road'], ['secondary', 'Secondary road'],
    ['residential', 'Local street']]) {
    const st = road(cls);
    items.push(legendItem(label, 'line', { background: st.color, outline: `1px solid ${st.casing}` }));
  }
  for (const [type, color] of Object.entries(BUILDING_COLORS)) {
    items.push(legendItem(`${type[0].toUpperCase()}${type.slice(1)} building`, '', { background: color }));
  }
  items.push(legendItem('Chelsea tract', 'line', { background: TRACT_STYLE.core.color }));
  items.push(legendItem('Neighboring tract', 'dash', { borderColor: TRACT_STYLE.other.color }));
  // One entry per route color: all plain buses share one.
  const byColor = new Map();
  for (const r of state.routes) {
    if (!byColor.has(r.color)) byColor.set(r.color, []);
    byColor.get(r.color).push(r.name);
  }
  for (const [color, names] of byColor) {
    const label = color === TRANSIT_STYLE.plainBus ? 'Bus routes' : names.join(', ');
    items.push(legendItem(label, 'line', { background: color }));
  }
  if (state.stops.length) items.push(legendItem('Stop', 'dot', { background: '#ffffff' }));
  box.replaceChildren(...items);
}
