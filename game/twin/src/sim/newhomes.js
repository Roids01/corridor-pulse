// New apartments. Each new household is modeled on one that already lives in
// Chelsea and rents: same size, ages and kinds of trips, from a new address.
import { RENT } from './residents.js';
import { draw } from './rng.js';

export const NEW_HOME = 65535; // stands for "a building that isn't there yet"

// `sites` is [{ x, y, tract, homes, affordable }] in world meters.
export function addHomes(world, residents, tours, sites, model) {
  const byPerson = new Map();
  for (let i = 0; i < tours.n; i++) {
    const p = tours.person[i];
    if (p < 0) continue;
    if (!byPerson.has(p)) byPerson.set(p, []);
    byPerson.get(p).push(i);
  }
  const renters = residents.households.filter((h) => h.tenure === RENT);
  const median = (id) => world.census.tracts[id].medianRent;
  const households = [];
  const people = [];
  const rows = [];
  const built = [];
  sites.forEach((site, si) => {
    const homes = Math.max(0, Math.round(site.homes));
    if (!homes) return;
    const affordable = Math.min(homes, Math.round(site.affordable || 0));
    // New market-rate units rent above the going rate, and the household has
    // to be able to pay; affordable ones go to moderate incomes.
    const rent = median(world.tracts[site.tract]) * model.scenario.newRentOver;
    const market = renters.filter((h) => h.income * 0.35 >= rent * 12 && h.size <= 5);
    const modest = renters.filter((h) => h.income >= 30000 && h.income <= 85000 && h.size <= 6);
    const node = world.cornerAt(site.x, site.y);
    let count = 0;
    for (let k = 0; k < homes; k++) {
      const low = k < affordable;
      const pool = low ? modest : market;
      const like = pool[Math.floor(draw(model.seed, si * 5000 + k, 80) * pool.length)];
      const first = residents.people.length + people.length;
      const pay = low ? (like.income * 0.3) / 12 : rent;
      households.push({ ...like, tract: site.tract, rent: pay, burden: (pay * 12) / like.income, assisted: low, home: NEW_HOME, members: like.members.map((_, j) => first + j) });
      like.members.forEach((m, j) => {
        people.push({ ...residents.people[m], tract: site.tract, household: residents.households.length + households.length - 1 });
        for (const i of byPerson.get(m) || []) rows.push([i, first + j, site.tract, node]);
      });
      count += like.members.length;
    }
    built.push({ ...site, homes, affordable, people: count });
  });
  const pick = (Type, from, set) => Type.from(rows, (r) => (set ? set(r) : from[r[0]]));
  return {
    households, people, built,
    tours: {
      n: rows.length, person: pick(Int32Array, null, (r) => r[1]), kind: pick(Uint8Array, tours.kind), tract: pick(Uint8Array, null, (r) => r[2]),
      a: pick(Uint16Array, null, (r) => r[3]), anchor: pick(Int16Array, tours.anchor), place: pick(Int16Array, tours.place),
      out: pick(Int32Array, tours.out), stay: pick(Int32Array, tours.stay), on: pick(Uint8Array, tours.on),
    },
  };
}

// Glues two sets of flat arrays (tours or travel times) end to end.
export function join(a, b) {
  const out = {};
  for (const [k, v] of Object.entries(a)) {
    if (!ArrayBuffer.isView(v)) { out[k] = v + b[k]; continue; }
    out[k] = new v.constructor(v.length + b[k].length);
    out[k].set(v);
    out[k].set(b[k], v.length);
  }
  return out;
}
