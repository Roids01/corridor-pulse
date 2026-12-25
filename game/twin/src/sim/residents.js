// Made-up residents for each census tract. Every count comes from a census
// table and is dealt out like cards from a deck, so the totals match exactly;
// only who ends up living with whom is invented. No real people are in here.
import { makeRng, shuffle, portion, expand } from './rng.js';

export const OWN = 0;
export const RENT = 1;
export const SCHOOL = { none: 0, nursery: 1, k: 2, g1: 3, g5: 4, g9: 5, college: 6 };
const BURDEN_EDGES = [0.1, 0.2, 0.25, 0.3, 0.35, 0.4, 0.5, 0.9];
const BURDEN_INCOME_TOPS = [10, 20, 35, 50, 75, 100, Infinity]; // thousand dollars, B25074

const WORK_BY_AGE = (a) => (a < 16 ? 0 : a < 18 ? 0.15 : a < 20 ? 0.45 : a < 25 ? 0.8 : a < 55 ? 1 : a < 62 ? 0.8 : a < 67 ? 0.5 : a < 75 ? 0.15 : 0.04);

export function makeResidents({ census, homes, tracts, model, seed = 1 }) {
  const households = [];
  const people = [];
  const mismatch = []; // people the size table can't hold, per tract
  tracts.forEach((geoid, tract) => {
    const t = census.tracts[geoid];
    const rand = makeRng(seed * 1009 + tract * 31 + 7);
    const own = makeHouseholds(t, OWN, tract, rand);
    const rent = makeHouseholds(t, RENT, tract, rand);
    const hh = [...own.list, ...rent.list];
    // Two census tables can disagree by a few people. Trim the open-ended
    // "7 or more" homes first; fillAges covers the handful that may be left.
    let inHomes = hh.reduce((n, h) => n + h.size, 0);
    for (const h of hh) while (inHomes > t.people - t.groupQuarters && h.size > 7) { h.size--; inHomes--; }
    mismatch.push(t.people - t.groupQuarters - inHomes);
    const start = people.length;
    fillAges(t, hh, inHomes, rand, people, tract, households.length);
    const mine = people.slice(start);
    pickWorkers(t, hh, mine, rand, households.length);
    dealIncomes(t, own.list, rent.list, rand, census.incomeTops);
    dealCars(t, own.list, rent.list, rand);
    dealRents(t, rent.list, rand, model);
    pickStudents(t, mine, rand);
    settle(hh, homes, tract, rand);
    households.push(...hh);
  });
  return { households, people, mismatch };
}

function makeHouseholds(t, tenure, tract, rand) {
  const key = tenure === OWN ? 'own' : 'rent';
  const list = expand(t.size[key]).map((g) => ({
    tract, tenure, size: g + 1, income: 0, cars: 0, workers: 0, kids: 0, rent: 0, burden: 0, assisted: false, home: -1, members: [],
  }));
  // "7 or more" hides the real sizes; the people-per-tenure table gives them back.
  let extra = t.peopleIn[key] - list.reduce((n, h) => n + h.size, 0);
  const big = shuffle(list.filter((h) => h.size === 7), rand);
  for (let i = 0; extra > 0 && big.length && i < big.length * 6; i++, extra--) big[i % big.length].size++;
  return { list };
}

// Expands the 5-year age groups into single years.
function agePool(t, rand) {
  const tops = [4, 9, 14, 17, 19, 20, 21, 24, 29, 34, 39, 44, 49, 54, 59, 61, 64, 66, 69, 74, 79, 84, 95];
  const out = [];
  t.ages.forEach((n, g) => {
    const lo = g ? tops[g - 1] + 1 : 0;
    for (let i = 0; i < n; i++) out.push(lo + Math.floor(rand() * (tops[g] - lo + 1)));
  });
  return shuffle(out, rand);
}

// Takes the best of a few random candidates out of the pool.
function takeBest(pool, score, rand, tries = 6) {
  let best = -1;
  let bestScore = -Infinity;
  for (let k = 0; k < tries && k < pool.length; k++) {
    const i = Math.floor(rand() * pool.length);
    const s = score(pool[i]);
    if (s > bestScore) { bestScore = s; best = i; }
  }
  const v = pool[best];
  pool[best] = pool[pool.length - 1];
  pool.pop();
  return v;
}

function fillAges(t, hh, inHomes, rand, people, tract, firstHousehold) {
  const pool = agePool(t, rand);
  // Homes that hold a few more people than the age table: repeat some ages.
  for (let i = 0, n = pool.length; pool.length < inHomes; i++) pool.push(pool[i % n]);
  const kids = pool.filter((a) => a < 18);
  const adults = pool.filter((a) => a >= 18);
  const add = (age, h, index) => {
    if (h) h.members.push(people.length);
    people.push({ tract, household: h ? index : -1, age, works: false, school: 0 });
  };
  // People in group quarters (the Soldiers' Home, shelters, group homes) are
  // counted but not placed in a household. Half are drawn from people 65 and up.
  const outside = Math.max(0, pool.length - inHomes);
  const apart = [];
  for (let i = 0; i < outside && adults.length; i++) apart.push(takeBest(adults, (a) => (i % 2 && a >= 65 ? 2 : 1) + rand() * 0.1, rand, i % 2 ? 40 : 1));

  // One householder each, older for owners and for people living alone.
  const heads = hh.map((h) => takeBest(adults, (a) => {
    const w = h.tenure === OWN ? (a < 30 ? 0.3 : a < 45 ? 1 : 1.5) : (a < 23 ? 0.4 : a < 45 ? 1.3 : 1);
    return w * (h.size === 1 && a >= 65 ? 1.5 : 1) * (h.size > 2 && a >= 25 && a < 55 ? 1.3 : 1) * (0.5 + rand());
  }, rand));

  // Children go to households with room, mostly ones with a parent-aged head.
  const seats = [];
  hh.forEach((h, i) => {
    for (let s = 1; s < h.size; s++) {
      const w = (s === 1 ? 0.3 : 1) * (heads[i] >= 22 && heads[i] < 56 ? 1 : 0.12);
      seats.push([rand() ** (1 / w), i]);
    }
  });
  seats.sort((a, b) => b[0] - a[0]);
  const members = hh.map((_, i) => [heads[i]]);
  seats.forEach(([, i], n) => {
    if (n < kids.length) {
      members[i].push(-1); // a child, picked below
      hh[i].kids++;
    } else members[i].push(-2);
  });
  hh.forEach((h, i) => {
    let partner = true;
    members[i].forEach((v, k) => {
      if (v === -1) members[i][k] = takeBest(kids, (a) => (heads[i] - a >= 17 ? 1 : 0) + rand() * 0.2, rand, 5);
      if (v === -2) {
        members[i][k] = adults.length
          ? takeBest(adults, (a) => (partner ? -Math.abs(a - heads[i]) : rand()), rand, 5) : takeBest(kids, () => rand(), rand, 1);
        partner = false;
      }
    });
    for (const age of members[i]) add(age, h, firstHousehold + i);
  });
  for (const age of [...apart, ...kids, ...adults]) add(age, null, -1);
}

function pickWorkers(t, hh, mine, rand, firstHousehold) {
  const total = Object.values(t.commute).reduce((a, b) => a + b, 0);
  const members = hh.map(() => []);
  for (const p of mine) if (p.household >= 0) members[p.household - firstHousehold].push(p);
  const groups = hh.map((h, i) => {
    const ps = members[i];
    return { h, ps, able: ps.filter((p) => WORK_BY_AGE(p.age) > 0).length, pull: ps.reduce((n, p) => n + WORK_BY_AGE(p.age), 0) };
  });
  // How many workers each household has (table B08202): 3 or more first, since
  // only bigger households can hold them.
  const [, one, two, three] = t.workersPerHome;
  const need = [[3, three], [2, two], [1, one]];
  const left = new Set(groups);
  let placed = 0;
  for (const [n, count] of need) {
    const list = [...left].filter((g) => g.able >= n).map((g) => [g.pull * (0.6 + rand() * 0.8), g]).sort((a, b) => b[0] - a[0]);
    for (const [, g] of list.slice(0, count)) { g.h.workers = n; left.delete(g); placed += n; }
  }
  // "3 or more" hides a few extra workers; hand them to households with room.
  let extra = total - placed;
  const roomy = shuffle(groups.filter((g) => g.h.workers === 3 && g.able > 3), rand);
  while (extra > 0) {
    const g = roomy.find((x) => x.able > x.h.workers);
    if (!g) break;
    g.h.workers++; extra--;
    roomy.push(roomy.splice(roomy.indexOf(g), 1)[0]);
  }
  for (const g of groups) {
    g.ps.map((p) => [WORK_BY_AGE(p.age) ? rand() ** (1 / WORK_BY_AGE(p.age)) : -1, p]).sort((a, b) => b[0] - a[0])
      .slice(0, g.h.workers).forEach(([, p]) => { p.works = true; });
  }
  if (extra > 0) {
    // The rest live in group quarters or are extra workers in smaller homes.
    const spare = mine.filter((p) => !p.works && WORK_BY_AGE(p.age) > 0)
      .map((p) => [rand() ** (1 / WORK_BY_AGE(p.age)), p]).sort((a, b) => b[0] - a[0]);
    for (const [, p] of spare.slice(0, extra)) {
      p.works = true;
      if (p.household >= 0) hh[p.household - firstHousehold].workers++;
    }
  } else if (extra < 0) {
    for (const g of shuffle([...groups], rand)) {
      if (extra === 0) break;
      const p = g.h.workers === 1 ? g.ps.find((x) => x.works) : null;
      if (p) { p.works = false; g.h.workers = 0; extra++; }
    }
  }
}

// Sorts households by a noisy score and deals the groups out from low to high.
function deal(list, counts, score, set) {
  const deck = expand(portion(list.length, counts));
  const order = list.map((h) => [score(h), h]).sort((a, b) => a[0] - b[0]);
  order.forEach(([, h], i) => set(h, deck[i]));
}

function dealIncomes(t, own, rent, rand, tops) {
  for (const [list, counts] of [[own, t.income.own], [rent, t.income.rent]]) {
    deal(list, counts, (h) => h.workers * 0.9 + Math.min(h.size, 4) * 0.12 + rand() * 2.2, (h, g) => {
      const lo = g ? tops[g - 1] : 1;
      const top = g >= tops.length - 1 || !tops[g];
      h.income = Math.round((top || g === 10 ? 150 - Math.log(1 - rand() * 0.98) * 45 : lo + rand() * (tops[g] - lo)) * 1000);
      h.incomeGroup = g;
    });
  }
}

function dealCars(t, own, rent, rand) {
  for (const [list, counts] of [[own, t.cars.own], [rent, t.cars.rent]]) {
    deal(list, counts, (h) => Math.log(h.income / 1000 + 3) * 0.55 + (h.size - h.kids) * 0.55 + rand() * 1.5, (h, g) => { h.cars = g; });
  }
}

function dealRents(t, renters, rand, model) {
  BURDEN_INCOME_TOPS.forEach((top, g) => {
    const lo = g ? BURDEN_INCOME_TOPS[g - 1] : 0;
    const list = shuffle(renters.filter((h) => h.income >= lo * 1000 && h.income < top * 1000), rand);
    const counts = t.burden[g].some(Boolean) ? t.burden[g] : [1, 1, 1, 1, 1, 1, 1];
    const deck = shuffle(expand(portion(list.length, counts)), rand);
    list.forEach((h, i) => {
      const b = deck[i];
      const share = BURDEN_EDGES[b] + rand() * (BURDEN_EDGES[b + 1] - BURDEN_EDGES[b]);
      h.rent = Math.round(Math.min(t.medianRent * 2, Math.max(150, (h.income * share) / 12)));
      h.burden = (h.rent * 12) / h.income;
      // A low income with a rent far under the going rate almost always means
      // public or income-restricted housing.
      h.assisted = h.income < 60000 && h.rent < t.medianRent * model.scenario.assistedRentBelow;
    });
  });
}

function pickStudents(t, mine, rand) {
  for (const p of mine) {
    if (p.age >= 5 && p.age <= 17) p.school = p.age === 5 ? SCHOOL.k : p.age < 10 ? SCHOOL.g1 : p.age < 14 ? SCHOOL.g5 : SCHOOL.g9;
  }
  const pick = (count, list, kind) => shuffle(list, rand).slice(0, count).forEach((p) => { p.school = kind; });
  pick(t.school.nursery, mine.filter((p) => p.age === 3 || p.age === 4), SCHOOL.nursery);
  const college = mine.filter((p) => p.age >= 18 && p.age < 40 && p.household >= 0)
    .map((p) => [rand() * (p.age < 25 ? 1 : 0.3) * (p.works ? 0.7 : 1), p]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  college.slice(0, t.school.college).forEach((p) => { p.school = SCHOOL.college; });
}

// Moves households into the tract's buildings, owners into smaller ones first.
function settle(hh, homes, tract, rand) {
  const units = [];
  homes.forEach(([, tr, n], i) => { if (tr === tract) for (let k = 0; k < n; k++) units.push([n, i]); });
  if (!units.length) return;
  units.sort((a, b) => a[0] * (0.4 + rand()) - b[0] * (0.4 + rand()));
  const order = hh.map((h) => [(h.tenure === OWN ? 0 : 0.35) + rand(), h]).sort((a, b) => a[0] - b[0]);
  // Vacant homes are spread evenly instead of all landing in big buildings.
  const step = units.length / order.length;
  order.forEach(([, h], i) => { h.home = units[Math.min(units.length - 1, Math.floor(i * step))][1]; });
}
