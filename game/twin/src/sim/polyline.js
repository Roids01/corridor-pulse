// A point any distance along a line of [x, y] points. No DOM here.
export function measuredLine(points) {
  const d = [0];
  for (let i = 1; i < points.length; i++) d.push(d[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return {
    points,
    length: d[d.length - 1],
    at(m) {
      let lo = 1;
      let hi = d.length - 1;
      while (lo < hi) { const k = (lo + hi) >> 1; if (d[k] < m) lo = k + 1; else hi = k; }
      const f = Math.min(1, Math.max(0, (m - d[lo - 1]) / Math.max(0.01, d[lo] - d[lo - 1])));
      return [points[lo - 1][0] + (points[lo][0] - points[lo - 1][0]) * f, points[lo - 1][1] + (points[lo][1] - points[lo - 1][1]) * f];
    },
    // The closest spot on the line: how far along it is and how far off.
    nearest([x, y]) {
      let best = [0, Infinity];
      for (let i = 1; i < points.length; i++) {
        const [ax, ay] = points[i - 1];
        const dx = points[i][0] - ax;
        const dy = points[i][1] - ay;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
        const off = Math.hypot(x - ax - t * dx, y - ay - t * dy);
        if (off < best[1]) best = [d[i - 1] + t * (d[i] - d[i - 1]), off];
      }
      return best;
    },
  };
}
