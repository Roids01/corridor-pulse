// Repeatable random numbers. The same seed always gives the same Chelsea.
export function makeRng(seed) {
  let a = (seed * 0x9e3779b1) >>> 0;
  let b = 0x243f6a88;
  let c = 0xb7e15162;
  let d = 1;
  const next = () => {
    const t = (a + b + d) >>> 0;
    d = (d + 1) >>> 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) >>> 0;
    c = ((c << 21) | (c >>> 11)) >>> 0;
    c = (c + t) >>> 0;
    return t / 4294967296;
  };
  for (let i = 0; i < 12; i++) next();
  return next;
}

// A fixed draw for one thing (a trip, a household) and one purpose. A what-if
// run reuses it, so differences come from the change and not from new dice.
export function draw(seed, id, purpose) {
  let h = Math.imul(seed ^ 0x5bd1e995, 0x9e3779b1) ^ Math.imul(id + 1, 0x85ebca6b) ^ Math.imul(purpose + 1, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12; h = Math.imul(h, 0x297a2d39);
  h ^= h >>> 15;
  return ((h >>> 0) + 0.5) / 4294967296;
}

export const gumbel = (u) => -Math.log(-Math.log(u));

export function shuffle(list, rand) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Whole numbers that add up to `total`, in proportion to `weights`.
export function portion(total, weights) {
  const all = weights.reduce((x, y) => x + y, 0);
  if (!all || !total) return weights.map(() => 0);
  const exact = weights.map((w) => (total * w) / all);
  const out = exact.map(Math.floor);
  let left = total - out.reduce((x, y) => x + y, 0);
  const order = exact.map((x, i) => [x - out[i], i]).sort((p, q) => q[0] - p[0] || p[1] - q[1]);
  for (let k = 0; left > 0; k++, left--) out[order[k % order.length][1]]++;
  return out;
}

// [3, 1, 0] -> [0, 0, 0, 1]: one entry per item, holding its group.
export function expand(counts) {
  const out = [];
  counts.forEach((n, g) => { for (let i = 0; i < n; i++) out.push(g); });
  return out;
}
