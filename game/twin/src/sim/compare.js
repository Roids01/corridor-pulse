// Turns a run into numbers a person can read, and two runs into a comparison:
// how long trips take, who rides, how crowded buses get, and who is affected.
import { KIND, TRANSIT, WAYS } from './travel.js';
import { RENT } from './residents.js';

export const INCOMES = [
  { top: 35000, label: 'Under $35k' }, { top: 75000, label: '$35k to $75k' },
  { top: 150000, label: '$75k to $150k' }, { top: Infinity, label: 'Over $150k' },
];
export const incomeBand = (income) => INCOMES.findIndex((b) => income < b.top);

export function summarize(model, run) {
  const { day, minutes, way, tours } = run;
  const ways = new Array(WAYS.length).fill(0);
  let bus = 0;
  let busMin = 0;
  let all = 0;
  let allMin = 0;
  for (let i = 0; i < tours.n; i++) {
    if (!tours.on[i]) continue;
    ways[way[i]]++;
    for (const m of [minutes.there[i], minutes.back[i]]) {
      if (Number.isNaN(m)) continue;
      all++; allMin += m;
      if (way[i] === TRANSIT) { bus++; busMin += m; }
    }
  }
  return {
    ways,
    transitTrips: bus,
    transitMinutes: busMin / Math.max(1, bus),
    allMinutes: allMin / Math.max(1, all),
    crowdedShare: day.crowdedSeconds / Math.max(1, day.rideSeconds),
    turnedAway: day.turnedAway,
    stranded: day.stranded,
    boardings: Array.from(day.boardings),
    trips: run.timetable.patterns.reduce((list, p) => { list[p.route] += p.trips; return list; }, new Array(run.timetable.routes.length).fill(0)),
  };
}

export function compareRuns(model, base, run) {
  const { tours, residents } = model;
  const { people, households } = residents;
  const make = (labels) => labels.map((label) => ({ label, people: 0, trips: 0, before: 0, after: 0, busBefore: 0, busAfter: 0, slower: 0, faster: 0, households: 0, moved: 0 }));
  const byTract = make(model.world.tracts);
  const byIncome = make(INCOMES.map((b) => b.label));
  const daily = new Float32Array(people.length); // change in minutes a day
  const trips = new Uint8Array(people.length);
  let commutersIn = { trips: 0, before: 0, after: 0, slower: 0, faster: 0 };
  let lostRide = 0;
  for (let i = 0; i < tours.n; i++) {
    if (!tours.on[i]) continue;
    const p = tours.person[i];
    const groups = p < 0 ? null : [byTract[people[p].tract], byIncome[incomeBand(households[people[p].household].income)]];
    if (groups) for (const g of groups) { if (base.way[i] === TRANSIT) g.busBefore++; if (run.way[i] === TRANSIT) g.busAfter++; }
    for (const [x, y] of [[base.minutes.there[i], run.minutes.there[i]], [base.minutes.back[i], run.minutes.back[i]]]) {
      if (Number.isNaN(x)) continue;
      if (Number.isNaN(y)) { lostRide++; continue; }
      if (groups) {
        for (const g of groups) { g.trips++; g.before += x; g.after += y; }
        daily[p] += y - x;
        trips[p]++;
      } else {
        commutersIn.trips++; commutersIn.before += x; commutersIn.after += y;
        if (y - x >= 5) commutersIn.slower++; else if (x - y >= 5) commutersIn.faster++;
      }
    }
  }
  people.forEach((q, p) => {
    if (!trips[p]) return;
    const each = daily[p] / trips[p];
    for (const g of [byTract[q.tract], byIncome[incomeBand(households[q.household].income)]]) {
      g.people++;
      if (each >= 5) g.slower++; else if (each <= -5) g.faster++;
    }
  });
  households.forEach((h, i) => {
    for (const g of [byTract[h.tract], byIncome[incomeBand(h.income)]]) {
      g.households++;
      if (run.rent?.moved[i]) g.moved++;
    }
  });
  // The same renters before and after the increase, whether or not they move.
  const over = (edge) => {
    const count = (of) => households.reduce((n, h, i) => n + (h.tenure === RENT && of(h, i) > edge ? 1 : 0), 0);
    return [count((h) => h.burden), count((_, i) => run.rent.strain[i])];
  };
  return {
    before: summarize(model, base),
    after: summarize(model, run),
    byTract, byIncome, commutersIn, lostRide,
    slower: byTract.reduce((n, g) => n + g.slower, 0),
    faster: byTract.reduce((n, g) => n + g.faster, 0),
    switched: countSwitches(tours, base.way, run.way),
    // Trips by the people in new homes. They have no "before", so they stay
    // out of the comparisons above.
    added: run.added && {
      homes: run.added.built.reduce((n, b) => n + b.homes, 0), people: run.added.people.length,
      ways: Array.from({ length: WAYS.length }, (_, w) => { let n = 0; for (let i = tours.n; i < run.tours.n; i++) if (run.tours.on[i] && run.way[i] === w) n++; return n; }),
    },
    rent: run.rent && {
      raised: run.rent.raised,
      renters: households.filter((h) => h.tenure === RENT).length,
      moved: run.rent.moved.reduce((n, x) => n + x, 0),
      over30: over(0.3),
      over50: over(0.5),
    },
  };
}

function countSwitches(tours, a, b) {
  let toTransit = 0;
  let fromTransit = 0;
  for (let i = 0; i < tours.n; i++) {
    if (!tours.on[i] || a[i] === b[i]) continue;
    if (b[i] === TRANSIT) toTransit++;
    if (a[i] === TRANSIT) fromTransit++;
  }
  return { toTransit, fromTransit };
}

export { KIND };
