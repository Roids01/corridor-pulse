// Spatial helpers shared by the browser and the Node tests (no DOM here):
// bounding boxes, a coarse grid so a frame only draws what is on screen,
// and hit tests for hovering stops and routes. All coordinates are world
// meters, as produced by makeProjection() in geo.js.

// Bounding box { minX, minY, maxX, maxY } of a list of [x, y] points.
export function bboxOf(points) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of points) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { minX, minY, maxX, maxY };
}

export function intersects(a, b) {
  return a.minX <= b.maxX && b.minX <= a.maxX && a.minY <= b.maxY && b.minY <= a.maxY;
}

// The world box that is on screen for a view, grown by `marginPx` pixels so
// thick lines and dots at the edges are not clipped.
export function viewBounds(view, w, h, marginPx = 0) {
  const hw = (w / 2 + marginPx) / view.scale;
  const hh = (h / 2 + marginPx) / view.scale;
  return { minX: view.cx - hw, minY: view.cy - hh, maxX: view.cx + hw, maxY: view.cy + hh };
}

// Group items into square grid cells of `cellSize` meters by the center of
// each item's box. A cell's box is the union of its items' boxes, so an item
// that sticks out of its cell is still drawn when only the part outside is
// on screen. Returns cells sorted by key so the order is stable.
export function buildGrid(items, boxOf, cellSize) {
  const cells = new Map();
  for (const item of items) {
    const b = boxOf(item);
    if (!Number.isFinite(b.minX)) continue; // no points
    const key = `${Math.floor((b.minX + b.maxX) / 2 / cellSize)},${Math.floor((b.minY + b.maxY) / 2 / cellSize)}`;
    let cell = cells.get(key);
    if (!cell) {
      cell = { key, box: { ...b }, items: [] };
      cells.set(key, cell);
    }
    cell.items.push(item);
    cell.box.minX = Math.min(cell.box.minX, b.minX);
    cell.box.minY = Math.min(cell.box.minY, b.minY);
    cell.box.maxX = Math.max(cell.box.maxX, b.maxX);
    cell.box.maxY = Math.max(cell.box.maxY, b.maxY);
  }
  return [...cells.values()].sort((a, b) => (a.key < b.key ? -1 : 1));
}

// Split a long polyline into pieces of at most `n` segments. Neighboring
// pieces share an end point so the line stays continuous when drawn.
export function chunkLine(line, n = 16) {
  if (line.length <= n + 1) return [line];
  const pieces = [];
  for (let i = 0; i < line.length - 1; i += n) pieces.push(line.slice(i, i + n + 1));
  return pieces;
}

// Distance from point p to the segment a-b.
export function distToSegment(p, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  let t = len2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

// The stop closest to p within `maxDist`, or null.
export function nearestStop(stops, p, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const st of stops) {
    const d = Math.hypot(st.position[0] - p[0], st.position[1] - p[1]);
    if (d <= bestD) { best = st; bestD = d; }
  }
  return best;
}

// The route whose line passes closest to p within `maxDist`, or null.
// Routes later in the list are drawn on top, so they win ties.
export function nearestRoute(routes, p, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const route of routes) {
    for (const line of route.shapes) {
      for (let i = 0; i + 1 < line.length; i++) {
        const d = distToSegment(p, line[i], line[i + 1]);
        if (d <= bestD) { best = route; bestD = d; }
      }
    }
  }
  return best;
}
