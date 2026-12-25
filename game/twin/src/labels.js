// Label placement shared by the browser and the tests. No DOM here.

// Greedy placement: `items` come in priority order, each with a screen center
// (x, y) and a size (w, h) in pixels. A label is kept only if it is fully on
// screen and its box, grown by `pad` pixels, does not touch one already kept.
// Returns the kept items in the same order.
export function placeLabels(items, screenW, screenH, pad = 4) {
  const kept = [];
  for (const it of items) {
    const box = {
      x0: it.x - it.w / 2 - pad, x1: it.x + it.w / 2 + pad,
      y0: it.y - it.h / 2 - pad, y1: it.y + it.h / 2 + pad,
    };
    if (box.x0 < 0 || box.y0 < 0 || box.x1 > screenW || box.y1 > screenH) continue;
    if (kept.some(({ box: k }) => box.x0 < k.x1 && box.x1 > k.x0 && box.y0 < k.y1 && box.y1 > k.y0)) continue;
    kept.push({ item: it, box });
  }
  return kept.map((k) => k.item);
}
