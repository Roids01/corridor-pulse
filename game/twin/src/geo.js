// Pure map math shared by the browser and the Node tests. No DOM here.

const EARTH_RADIUS = 6371008.8; // meters (mean radius)
const DEG = Math.PI / 180;

// Grow a lon/lat box by a distance in meters on every side.
export function bufferedBox(bbox, meters) {
  const midLat = (bbox.south + bbox.north) / 2;
  const dLat = (meters / EARTH_RADIUS) / DEG;
  const dLon = dLat / Math.cos(midLat * DEG);
  return {
    west: round5(bbox.west - dLon),
    south: round5(bbox.south - dLat),
    east: round5(bbox.east + dLon),
    north: round5(bbox.north + dLat),
  };
}

export function round5(n) {
  return Math.round(n * 1e5) / 1e5;
}

// A simple local projection (equirectangular around an origin). Good to well
// under a meter of error across a few kilometers, which is all we need.
// Output is meters east (x) and north (y) of the origin.
export function makeProjection(originLon, originLat) {
  const kx = EARTH_RADIUS * DEG * Math.cos(originLat * DEG);
  const ky = EARTH_RADIUS * DEG;
  return {
    project: (lon, lat) => [(lon - originLon) * kx, (lat - originLat) * ky],
    unproject: (x, y) => [originLon + x / kx, originLat + y / ky],
  };
}

// Box corners as a closed ring of [lon, lat] points.
export function boxRing(b) {
  return [
    [b.west, b.south], [b.east, b.south], [b.east, b.north], [b.west, b.north], [b.west, b.south],
  ];
}

// ---- View: which part of the world is on screen ----
// A view is { cx, cy, scale }: the world point (meters) at the screen center
// and the zoom in pixels per meter. Screen y grows down, world y grows up.

export const MIN_SCALE = 0.02; // whole region, about 50 km across
export const MAX_SCALE = 20; // street level, 1 px = 5 cm

export function clampScale(s) {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));
}

export function worldToScreen(view, w, h, x, y) {
  return [w / 2 + (x - view.cx) * view.scale, h / 2 - (y - view.cy) * view.scale];
}

export function screenToWorld(view, w, h, sx, sy) {
  return [view.cx + (sx - w / 2) / view.scale, view.cy - (sy - h / 2) / view.scale];
}

// Fit a world rectangle {minX, minY, maxX, maxY} into a w x h screen.
export function fitView(rect, w, h, padding = 24) {
  const rw = Math.max(1, rect.maxX - rect.minX);
  const rh = Math.max(1, rect.maxY - rect.minY);
  const aw = Math.max(1, w - 2 * padding);
  const ah = Math.max(1, h - 2 * padding);
  return {
    cx: (rect.minX + rect.maxX) / 2,
    cy: (rect.minY + rect.maxY) / 2,
    scale: clampScale(Math.min(aw / rw, ah / rh)),
  };
}

// Move the map by a drag of (dx, dy) screen pixels.
export function panBy(view, dx, dy) {
  return { cx: view.cx - dx / view.scale, cy: view.cy + dy / view.scale, scale: view.scale };
}

// Zoom by a factor while keeping the world point under (sx, sy) in place.
export function zoomAt(view, w, h, sx, sy, factor) {
  const [wx, wy] = screenToWorld(view, w, h, sx, sy);
  const scale = clampScale(view.scale * factor);
  return {
    cx: wx - (sx - w / 2) / scale,
    cy: wy + (sy - h / 2) / scale,
    scale,
  };
}
